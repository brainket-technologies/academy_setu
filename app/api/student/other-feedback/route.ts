import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { ensureOtherFeedbackTable, mapOtherFeedbackRow } from '@/lib/other-feedback-db'
import { resolveStudentFromRequest } from '@/lib/student-homework'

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

export async function GET(req: NextRequest) {
  try {
    await ensureOtherFeedbackTable()
    const resolved = await resolveStudentFromRequest(req)
    if (!resolved.student) {
      return NextResponse.json({ success: false, error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    const status = (req.nextUrl.searchParams.get('status') || '').trim().toLowerCase()
    const date = (req.nextUrl.searchParams.get('date') || '').trim()
    const fromDate = (req.nextUrl.searchParams.get('fromDate') || req.nextUrl.searchParams.get('startDate') || '').trim()
    const toDate = (req.nextUrl.searchParams.get('toDate') || req.nextUrl.searchParams.get('endDate') || '').trim()
    const search = (req.nextUrl.searchParams.get('search') || '').trim()

    const params: any[] = [student.institution_id, student.id]
    const conditions: string[] = [
      `institution_id = $1`,
      `user_type = 'student'`,
      `user_id = $2`,
    ]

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
      student: {
        id: student.id,
        studentId: student.id,
        name: student.name,
        classId: student.class_id,
        sectionId: student.section_id,
        institutionId: student.institution_id,
      },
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
    const resolved = await resolveStudentForBody(req, body)
    if (!resolved.student) {
      return NextResponse.json({ success: false, error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    const title = String(body.title || body.subject || '').trim()
    const description = String(body.description || body.details || '').trim()

    if (!title) {
      return NextResponse.json(
        { success: false, error: 'title/subject is required' },
        { status: 400 }
      )
    }

    const res = await pool.query(
      `INSERT INTO institute_other_feedbacks (institution_id, user_type, user_id, user_name, title, description, status)
       VALUES ($1, 'student', $2, $3, $4, $5, 'In Review')
       RETURNING *, TO_CHAR(created_at, 'YYYY-MM-DD') AS created_date`,
      [student.institution_id, student.id, student.name, title, description]
    )

    return NextResponse.json(
      { success: true, message: 'Other feedback submitted successfully', data: mapOtherFeedbackRow(res.rows[0]) },
      { status: 201 }
    )
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Internal server error' }, { status: 500 })
  }
}
