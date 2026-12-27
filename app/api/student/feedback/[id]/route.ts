import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { ensureFeedbackTable } from '@/lib/feedback-db'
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
    await ensureFeedbackTable()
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
        feedback_code as "feedbackCode",
        feedback_about as "feedbackAbout",
        employee_role as "employeeRole",
        staff_id as "staffId",
        staff_name as "staffName",
        department_area as "departmentArea",
        subject,
        details,
        rating,
        attachment_name as "attachmentName",
        attachment_url as "attachmentUrl",
        status,
        resolution_notes as "resolutionNotes",
        submitted_by as "submittedBy",
        TO_CHAR(created_at, 'YYYY-MM-DD') as "createdDate",
        created_at as "createdAt",
        updated_at as "updatedAt"
       FROM institute_feedbacks
       WHERE id::text = $1 AND institution_id = $2
       LIMIT 1`,
      [id, resolved.student.institution_id]
    )

    if (res.rows.length === 0) {
      return NextResponse.json({ success: false, error: 'Feedback not found' }, { status: 404 })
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
    await ensureFeedbackTable()
    const { id } = await context.params
    const body = await req.json().catch(() => ({}))
    const resolved = await resolveStudentForBody(req, body)
    if (!resolved.student) {
      return NextResponse.json({ success: false, error: resolved.error }, { status: resolved.status || 401 })
    }

    const res = await pool.query(
      `UPDATE institute_feedbacks
       SET subject = COALESCE(NULLIF($1, ''), subject),
           details = COALESCE(NULLIF($2, ''), details),
           rating = COALESCE($3, rating),
           status = COALESCE(NULLIF($4, ''), status),
           updated_at = NOW()
       WHERE id::text = $5 AND institution_id = $6
       RETURNING id, feedback_code as "feedbackCode", subject, details, rating, status, updated_at as "updatedAt"`,
      [
        String(body.subject || ''),
        String(body.details || ''),
        body.rating !== undefined ? Math.min(5, Math.max(1, Number(body.rating))) : null,
        String(body.status || ''),
        id,
        resolved.student.institution_id,
      ]
    )

    if (res.rows.length === 0) {
      return NextResponse.json({ success: false, error: 'Feedback not found' }, { status: 404 })
    }

    return NextResponse.json({ success: true, message: 'Feedback updated', data: res.rows[0] })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureFeedbackTable()
    const { id } = await context.params
    const resolved = await resolveStudentFromRequest(req)
    if (!resolved.student) {
      return NextResponse.json({ success: false, error: resolved.error }, { status: resolved.status || 401 })
    }

    const res = await pool.query(
      `DELETE FROM institute_feedbacks WHERE id::text = $1 AND institution_id = $2 RETURNING id`,
      [id, resolved.student.institution_id]
    )

    if (res.rows.length === 0) {
      return NextResponse.json({ success: false, error: 'Feedback not found' }, { status: 404 })
    }

    return NextResponse.json({ success: true, message: 'Feedback deleted' })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Internal server error' }, { status: 500 })
  }
}
