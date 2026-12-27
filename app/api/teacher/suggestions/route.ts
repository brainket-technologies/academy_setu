import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'
import { ensureSuggestionsTable } from '@/lib/suggestions-db'

async function resolveAuth(req: NextRequest, bodyInstId?: string) {
  let institutionId = bodyInstId || req.nextUrl.searchParams.get('institutionId') || ''
  let teacherName = ''

  const authHeader = req.headers.get('authorization') || ''
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  const token = bearer || req.cookies.get('teacher_session')?.value || ''
  if (token) {
    const payload = await decrypt(token)
    if (payload?.userId) {
      teacherName = payload.name || ''
      if (!institutionId) {
        const tRes = await pool.query(
          `SELECT institution_id, name FROM institute_teachers WHERE id = $1 LIMIT 1`,
          [payload.userId]
        )
        if (tRes.rows.length > 0) {
          institutionId = tRes.rows[0].institution_id
          teacherName = tRes.rows[0].name || teacherName
        }
      }
    }
  }

  return { institutionId, teacherName }
}

export async function GET(req: NextRequest) {
  try {
    await ensureSuggestionsTable()
    const { institutionId } = await resolveAuth(req)

    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId is required (or pass Teacher Bearer token)' },
        { status: 400 }
      )
    }

    const status = (req.nextUrl.searchParams.get('status') || '').trim().toLowerCase()
    const category = (req.nextUrl.searchParams.get('category') || '').trim().toLowerCase()
    const singleDate = (req.nextUrl.searchParams.get('date') || '').trim()
    const fromDate = (req.nextUrl.searchParams.get('fromDate') || req.nextUrl.searchParams.get('startDate') || singleDate).trim()
    const toDate = (req.nextUrl.searchParams.get('toDate') || req.nextUrl.searchParams.get('endDate') || singleDate).trim()
    const search = (req.nextUrl.searchParams.get('search') || '').trim()

    const params: any[] = [institutionId]
    const conditions: string[] = ['institution_id = $1']

    if (fromDate) {
      params.push(fromDate)
      conditions.push(`DATE(created_at) >= $${params.length}::date`)
    }
    if (toDate) {
      params.push(toDate)
      conditions.push(`DATE(created_at) <= $${params.length}::date`)
    }
    if (category && category !== 'all') {
      params.push(`%${category}%`)
      conditions.push(`LOWER(category) LIKE $${params.length}`)
    }
    if (search) {
      params.push(`%${search}%`)
      const idx = params.length
      conditions.push(
        `(suggestion_code ILIKE $${idx} OR title ILIKE $${idx} OR details ILIKE $${idx} OR category ILIKE $${idx})`
      )
    }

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
        TO_CHAR(created_at, 'YYYY-MM-DD') as "date",
        TO_CHAR(created_at, 'YYYY-MM-DD') as "createdDate",
        created_at as "createdAt",
        updated_at as "updatedAt"
       FROM institute_suggestions
       WHERE ${conditions.join(' AND ')}
       ORDER BY created_at DESC`,
      params
    )

    const all = res.rows
    const openCount = all.filter(r => String(r.status).toLowerCase() === 'open').length
    const inProgressCount = all.filter(r => String(r.status).toLowerCase() === 'in progress').length
    const closedCount = all.filter(r => String(r.status).toLowerCase() === 'closed').length

    const filtered = all.filter(r => {
      if (!status || status === 'all') return true
      return String(r.status).toLowerCase() === status
    })

    return NextResponse.json({
      success: true,
      summary: {
        total: all.length,
        openCount,
        inProgressCount,
        closedCount,
      },
      count: filtered.length,
      data: filtered,
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    await ensureSuggestionsTable()
    const body = await req.json()
    const { institutionId, teacherName } = await resolveAuth(req, body.institutionId)

    const category = String(body.category || 'Academic & Curriculum').trim()
    const title = String(body.title || '').trim()
    const details = String(body.details || '').trim()

    if (!institutionId || !title || !details) {
      return NextResponse.json(
        { success: false, error: 'institutionId, title, and details are required' },
        { status: 400 }
      )
    }

    const suggestionCode = `SUG-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`

    const res = await pool.query(
      `INSERT INTO institute_suggestions (
        institution_id, suggestion_code, category,
        title, details, attachment_name, attachment_url,
        status, submitted_by
      ) VALUES (
        $1, $2, $3,
        $4, $5, $6, $7,
        'Open', $8
      )
      RETURNING
        id,
        institution_id as "institutionId",
        suggestion_code as "suggestionCode",
        category,
        title,
        details,
        attachment_name as "attachmentName",
        attachment_url as "attachmentUrl",
        status,
        submitted_by as "submittedBy",
        TO_CHAR(created_at, 'YYYY-MM-DD') as "date",
        TO_CHAR(created_at, 'YYYY-MM-DD') as "createdDate",
        created_at as "createdAt"`,
      [
        institutionId,
        suggestionCode,
        category,
        title,
        details,
        String(body.attachmentName || ''),
        String(body.attachmentUrl || ''),
        String(body.submittedBy || teacherName || 'Teacher'),
      ]
    )

    return NextResponse.json(
      {
        success: true,
        message: 'Suggestion submitted successfully',
        data: res.rows[0],
      },
      { status: 201 }
    )
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
