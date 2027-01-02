import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'
import { ensureFeedbackTable } from '@/lib/feedback-db'

const RATING_LABELS: Record<number, string> = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very Good',
  5: 'Excellent',
}

function formatFeedbackDate(isoDate: string): string {
  const dt = new Date(`${isoDate}T00:00:00Z`)
  if (Number.isNaN(dt.getTime())) return isoDate
  const day = String(dt.getUTCDate()).padStart(2, '0')
  const month = dt.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })
  return `${day} ${month}, ${dt.getUTCFullYear()}`
}

function buildCategoryLabel(r: any): string {
  const about = String(r.feedbackAbout || '')
  if (about.toLowerCase().includes('staff')) {
    return r.staffName ? `Staff Member / ${r.staffName}` : 'Staff Member'
  }
  return r.departmentArea ? `Organization / ${r.departmentArea}` : 'Organization / Facility'
}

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
    await ensureFeedbackTable()
    const { institutionId } = await resolveAuth(req)

    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId is required (or pass Teacher Bearer token)' },
        { status: 400 }
      )
    }

    const status = (req.nextUrl.searchParams.get('status') || '').trim().toLowerCase()
    const feedbackAbout = (req.nextUrl.searchParams.get('feedbackAbout') || '').trim().toLowerCase()
    const staffId = (req.nextUrl.searchParams.get('staffId') || '').trim()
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
    if (feedbackAbout && feedbackAbout !== 'all') {
      params.push(`%${feedbackAbout}%`)
      conditions.push(`LOWER(feedback_about) LIKE $${params.length}`)
    }
    if (staffId) {
      params.push(staffId)
      conditions.push(`staff_id = $${params.length}`)
    }
    if (search) {
      params.push(`%${search}%`)
      const idx = params.length
      conditions.push(
        `(feedback_code ILIKE $${idx} OR subject ILIKE $${idx} OR details ILIKE $${idx} OR staff_name ILIKE $${idx} OR department_area ILIKE $${idx})`
      )
    }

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
        TO_CHAR(created_at, 'YYYY-MM-DD') as "date",
        TO_CHAR(created_at, 'YYYY-MM-DD') as "createdDate",
        created_at as "createdAt",
        updated_at as "updatedAt"
       FROM institute_feedbacks
       WHERE ${conditions.join(' AND ')}
       ORDER BY created_at DESC`,
      params
    )

    const all = res.rows.map(r => ({
      ...r,
      displayDate: formatFeedbackDate(r.date),
      categoryLabel: buildCategoryLabel(r),
      ratingLabel: RATING_LABELS[Number(r.rating)] || 'Very Good',
    }))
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
    await ensureFeedbackTable()
    const body = await req.json()
    const { institutionId, teacherName } = await resolveAuth(req, body.institutionId)

    const rawAbout = String(body.feedbackAbout || '').trim().toLowerCase()
    const feedbackAbout = rawAbout.includes('staff') ? 'Staff Member' : 'Organization / Facility'
    const subject = String(body.subject || body.title || '').trim()
    const details = String(body.details || body.detailedFeedback || body.description || '').trim()
    const rating = Math.min(5, Math.max(1, Number(body.rating || 5)))

    if (!institutionId || !subject || !details) {
      return NextResponse.json(
        { success: false, error: 'institutionId, subject (or title), and details (or detailedFeedback) are required' },
        { status: 400 }
      )
    }

    const staffId = String(body.staffId || '').trim()
    let staffName = String(body.staffName || '').trim()
    let employeeRole = String(body.employeeRole || '').trim()

    if (staffId && !staffName) {
      try {
        const sRes = await pool.query(
          `SELECT COALESCE(name, '') as name FROM institute_teachers WHERE id::text = $1 LIMIT 1`,
          [staffId]
        )
        if (sRes.rows.length > 0) {
          staffName = sRes.rows[0].name || ''
          if (!employeeRole) employeeRole = 'Teacher'
        }
      } catch {
        // ignore
      }
    }

    const attachmentName = String(body.attachmentName || body.fileName || '').trim()
    const attachmentUrl = String(body.attachmentUrl || body.fileUrl || '').trim()
    const feedbackCode = `FB-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`

    const departmentArea = String(body.departmentArea || body.facilityArea || '').trim()

    const res = await pool.query(
      `INSERT INTO institute_feedbacks (
        institution_id, feedback_code, feedback_about,
        employee_role, staff_id, staff_name, department_area,
        subject, details, rating, attachment_name, attachment_url,
        status, submitted_by
      ) VALUES (
        $1, $2, $3,
        $4, $5, $6, $7,
        $8, $9, $10, $11, $12,
        'Open', $13
      )
      RETURNING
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
        submitted_by as "submittedBy",
        TO_CHAR(created_at, 'YYYY-MM-DD') as "date",
        TO_CHAR(created_at, 'YYYY-MM-DD') as "createdDate",
        created_at as "createdAt"`,
      [
        institutionId,
        feedbackCode,
        feedbackAbout,
        employeeRole,
        staffId,
        staffName,
        departmentArea,
        subject,
        details,
        rating,
        attachmentName,
        attachmentUrl,
        String(body.submittedBy || teacherName || 'Teacher'),
      ]
    )

    const row = res.rows[0]
    return NextResponse.json(
      {
        success: true,
        message: 'Feedback submitted successfully',
        data: {
          ...row,
          displayDate: formatFeedbackDate(row.date),
          categoryLabel: buildCategoryLabel(row),
          ratingLabel: RATING_LABELS[rating] || 'Very Good',
        },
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
