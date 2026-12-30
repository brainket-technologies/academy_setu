import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'
import { ensureOtherFeedbackTable, mapOtherFeedbackRow } from '@/lib/other-feedback-db'

async function resolveTeacherAuth(req: NextRequest, body?: any) {
  let institutionId = String(body?.institutionId || req.nextUrl.searchParams.get('institutionId') || '').trim()
  let teacherId = String(body?.teacherId || req.nextUrl.searchParams.get('teacherId') || '').trim()
  let teacherName = String(body?.teacherName || '').trim()

  const authHeader = req.headers.get('authorization') || ''
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  const token = bearer || req.cookies.get('teacher_session')?.value || ''
  if (token) {
    const payload = await decrypt(token)
    if (payload?.userId) {
      teacherId = teacherId || String(payload.userId)
      teacherName = teacherName || String(payload.name || '')
      if (!institutionId) {
        const tRes = await pool.query(
          `SELECT institution_id, name FROM institute_teachers WHERE id::text = $1 LIMIT 1`,
          [payload.userId]
        )
        if (tRes.rows.length > 0) {
          institutionId = tRes.rows[0].institution_id
          teacherName = teacherName || tRes.rows[0].name || ''
        }
      }
    }
  }

  return { institutionId, teacherId, teacherName: teacherName || 'Teacher' }
}

export async function GET(req: NextRequest) {
  try {
    await ensureOtherFeedbackTable()
    const { institutionId, teacherId } = await resolveTeacherAuth(req)
    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId is required (or pass Teacher Bearer token)' },
        { status: 400 }
      )
    }

    const status = (req.nextUrl.searchParams.get('status') || '').trim().toLowerCase()
    const category = (req.nextUrl.searchParams.get('category') || req.nextUrl.searchParams.get('concernCategory') || '').trim().toLowerCase()
    const priority = (req.nextUrl.searchParams.get('priority') || req.nextUrl.searchParams.get('priorityLevel') || '').trim().toLowerCase()
    const date = (req.nextUrl.searchParams.get('date') || '').trim()
    const fromDate = (req.nextUrl.searchParams.get('fromDate') || req.nextUrl.searchParams.get('startDate') || '').trim()
    const toDate = (req.nextUrl.searchParams.get('toDate') || req.nextUrl.searchParams.get('endDate') || '').trim()
    const search = (req.nextUrl.searchParams.get('search') || '').trim()

    const params: any[] = [institutionId]
    const conditions: string[] = [`institution_id = $1`, `user_type = 'teacher'`]

    if (teacherId) {
      params.push(teacherId)
      conditions.push(`(user_id = $${params.length} OR user_id = '')`)
    }
    if (category && category !== 'all') {
      params.push(`%${category}%`)
      conditions.push(`LOWER(COALESCE(category, '')) LIKE $${params.length}`)
    }
    if (priority && priority !== 'all') {
      params.push(`%${priority}%`)
      conditions.push(`LOWER(COALESCE(priority, 'Normal')) LIKE $${params.length}`)
    }
    if (date) {
      params.push(date)
      conditions.push(`DATE(created_at) = $${params.length}::date`)
    }
    if (fromDate) {
      params.push(fromDate)
      conditions.push(`DATE(created_at) >= $${params.length}::date`)
    }
    if (toDate) {
      params.push(toDate)
      conditions.push(`DATE(created_at) <= $${params.length}::date`)
    }
    if (search) {
      params.push(`%${search}%`)
      const idx = params.length
      conditions.push(`(title ILIKE $${idx} OR description ILIKE $${idx})`)
    }

    const res = await pool.query(
      `SELECT *, TO_CHAR(created_at, 'YYYY-MM-DD') AS created_date
       FROM institute_other_feedbacks
       WHERE ${conditions.join(' AND ')}
       ORDER BY created_at DESC`,
      params
    )

    const allRows = res.rows.map(mapOtherFeedbackRow)
    const filtered =
      status && status !== 'all'
        ? allRows.filter((r) => r.status.toLowerCase() === status)
        : allRows

    return NextResponse.json({
      success: true,
      summary: {
        total: allRows.length,
        inReviewCount: allRows.filter((r) => r.status.toLowerCase() === 'in review').length,
        resolvedCount: allRows.filter((r) => r.status.toLowerCase() === 'resolved').length,
      },
      count: filtered.length,
      data: filtered,
    })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Internal server error' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    await ensureOtherFeedbackTable()
    const body = await req.json().catch(() => ({}))
    const { institutionId, teacherId, teacherName } = await resolveTeacherAuth(req, body)

    const title = String(body.title || body.subject || '').trim()
    const description = String(body.description || body.details || '').trim()
    const category = String(body.category || body.concernCategory || 'General').trim()
    const priority = String(body.priority || body.priorityLevel || 'Normal').trim()
    const attachmentName = String(body.attachmentName || body.fileName || '').trim()
    const attachmentUrl = String(body.attachmentUrl || body.fileUrl || '').trim()

    if (!institutionId || !title) {
      return NextResponse.json(
        { success: false, error: 'institutionId and title/subject are required' },
        { status: 400 }
      )
    }

    const res = await pool.query(
      `INSERT INTO institute_other_feedbacks (
         institution_id, user_type, user_id, user_name,
         title, description, category, priority, attachment_name, attachment_url, status
       )
       VALUES ($1, 'teacher', $2, $3, $4, $5, $6, $7, $8, $9, 'In Review')
       RETURNING *, TO_CHAR(created_at, 'YYYY-MM-DD') AS created_date`,
      [institutionId, teacherId, teacherName, title, description, category, priority, attachmentName, attachmentUrl]
    )

    return NextResponse.json(
      { success: true, message: 'Other feedback submitted successfully', data: mapOtherFeedbackRow(res.rows[0]) },
      { status: 201 }
    )
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Internal server error' }, { status: 500 })
  }
}
