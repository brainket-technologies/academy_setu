import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { ensureSuggestionsTable } from '@/lib/suggestions-db'
import { buildFullAttachmentUrl, resolveStudentFromRequest } from '@/lib/student-homework'

async function resolveStudentForBody(req: NextRequest, body?: any) {
  const reqUrl = new URL(req.url)
  if (body?.studentId && !reqUrl.searchParams.get('studentId')) {
    reqUrl.searchParams.set('studentId', String(body.studentId))
  }
  if (body?.institutionId && !reqUrl.searchParams.get('institutionId')) {
    reqUrl.searchParams.set('institutionId', String(body.institutionId))
  }
  const syntheticReq = new NextRequest(reqUrl.toString(), { headers: req.headers })
  return resolveStudentFromRequest(syntheticReq)
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureSuggestionsTable()
    const { id } = await context.params
    const resolved = await resolveStudentFromRequest(req)
    if (!resolved.student) {
      return NextResponse.json({ success: false, error: resolved.error }, { status: resolved.status || 401 })
    }

    const origin = new URL(req.url).origin
    const res = await pool.query(
      `SELECT
        id,
        institution_id as "institutionId",
        suggestion_code as "suggestionCode",
        category,
        title,
        details,
        attachment_name as "attachmentName",
        attachment_url as "attachmentUrl",
        status,
        resolution_notes as "resolutionNotes",
        submitted_by as "submittedBy",
        TO_CHAR(created_at, 'YYYY-MM-DD') as "createdDate",
        created_at as "createdAt",
        updated_at as "updatedAt"
       FROM institute_suggestions
       WHERE id::text = $1 AND institution_id = $2
       LIMIT 1`,
      [id, resolved.student.institution_id]
    )

    if (res.rows.length === 0) {
      return NextResponse.json({ success: false, error: 'Suggestion not found' }, { status: 404 })
    }

    const row = res.rows[0]
    row.attachmentUrl = row.attachmentUrl ? buildFullAttachmentUrl(row.attachmentUrl, origin) : ''
    return NextResponse.json({ success: true, data: row })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Internal server error' }, { status: 500 })
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureSuggestionsTable()
    const { id } = await context.params
    const body = await req.json().catch(() => ({}))
    const resolved = await resolveStudentForBody(req, body)
    if (!resolved.student) {
      return NextResponse.json({ success: false, error: resolved.error }, { status: resolved.status || 401 })
    }

    const res = await pool.query(
      `UPDATE institute_suggestions
       SET title = COALESCE(NULLIF($1, ''), title),
           details = COALESCE(NULLIF($2, ''), details),
           status = COALESCE(NULLIF($3, ''), status),
           updated_at = NOW()
       WHERE id::text = $4 AND institution_id = $5
       RETURNING id, suggestion_code as "suggestionCode", title, details, status, updated_at as "updatedAt"`,
      [String(body.title || ''), String(body.details || ''), String(body.status || ''), id, resolved.student.institution_id]
    )

    if (res.rows.length === 0) {
      return NextResponse.json({ success: false, error: 'Suggestion not found' }, { status: 404 })
    }

    return NextResponse.json({ success: true, message: 'Suggestion updated', data: res.rows[0] })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureSuggestionsTable()
    const { id } = await context.params
    const resolved = await resolveStudentFromRequest(req)
    if (!resolved.student) {
      return NextResponse.json({ success: false, error: resolved.error }, { status: resolved.status || 401 })
    }

    const res = await pool.query(
      `DELETE FROM institute_suggestions WHERE id::text = $1 AND institution_id = $2 RETURNING id`,
      [id, resolved.student.institution_id]
    )

    if (res.rows.length === 0) {
      return NextResponse.json({ success: false, error: 'Suggestion not found' }, { status: 404 })
    }

    return NextResponse.json({ success: true, message: 'Suggestion deleted' })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Internal server error' }, { status: 500 })
  }
}
