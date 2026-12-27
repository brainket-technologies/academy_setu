import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'
import { ensureComplaintsTable } from '@/lib/complaints-db'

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
    await ensureComplaintsTable()
    const { institutionId } = await resolveAuth(req)

    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId is required (or pass Teacher Bearer token)' },
        { status: 400 }
      )
    }

    const status = (req.nextUrl.searchParams.get('status') || '').trim().toLowerCase()
    const complaintAbout = (req.nextUrl.searchParams.get('complaintAbout') || '').trim().toLowerCase()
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
    if (complaintAbout && complaintAbout !== 'all') {
      params.push(`%${complaintAbout}%`)
      conditions.push(`LOWER(complaint_about) LIKE $${params.length}`)
    }
    if (search) {
      params.push(`%${search}%`)
      const idx = params.length
      conditions.push(
        `(complaint_code ILIKE $${idx} OR subject ILIKE $${idx} OR details ILIKE $${idx} OR student_name ILIKE $${idx} OR involved_person ILIKE $${idx} OR department_role ILIKE $${idx})`
      )
    }

    const res = await pool.query(
      `SELECT
        id,
        institution_id as "institutionId",
        complaint_code as "complaintCode",
        complaint_about as "complaintAbout",
        class_name as "className",
        section_name as "sectionName",
        student_id as "studentId",
        student_name as "studentName",
        roll_no as "rollNo",
        department_role as "departmentRole",
        involved_person as "involvedPerson",
        subject,
        details,
        attachment_name as "attachmentName",
        attachment_url as "attachmentUrl",
        status,
        resolution_notes as "resolutionNotes",
        reported_by as "reportedBy",
        TO_CHAR(created_at, 'YYYY-MM-DD') as "date",
        TO_CHAR(created_at, 'YYYY-MM-DD') as "createdDate",
        created_at as "createdAt",
        updated_at as "updatedAt"
       FROM institute_complaints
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
    await ensureComplaintsTable()
    const body = await req.json()
    const { institutionId, teacherName } = await resolveAuth(req, body.institutionId)

    const complaintAbout = body.complaintAbout === 'Staff / Facility' ? 'Staff / Facility' : 'Student'
    const subject = String(body.subject || '').trim()
    const details = String(body.details || '').trim()

    if (!institutionId || !subject || !details) {
      return NextResponse.json(
        { success: false, error: 'institutionId, subject, and details are required' },
        { status: 400 }
      )
    }

    const complaintCode = `CMP-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`

    const res = await pool.query(
      `INSERT INTO institute_complaints (
        institution_id, complaint_code, complaint_about,
        class_name, section_name, student_id, student_name, roll_no,
        department_role, involved_person,
        subject, details, attachment_name, attachment_url,
        status, reported_by
      ) VALUES (
        $1, $2, $3,
        $4, $5, $6, $7, $8,
        $9, $10,
        $11, $12, $13, $14,
        'Open', $15
      )
      RETURNING
        id,
        institution_id as "institutionId",
        complaint_code as "complaintCode",
        complaint_about as "complaintAbout",
        class_name as "className",
        section_name as "sectionName",
        student_id as "studentId",
        student_name as "studentName",
        roll_no as "rollNo",
        department_role as "departmentRole",
        involved_person as "involvedPerson",
        subject,
        details,
        attachment_name as "attachmentName",
        attachment_url as "attachmentUrl",
        status,
        reported_by as "reportedBy",
        TO_CHAR(created_at, 'YYYY-MM-DD') as "date",
        TO_CHAR(created_at, 'YYYY-MM-DD') as "createdDate",
        created_at as "createdAt"`,
      [
        institutionId,
        complaintCode,
        complaintAbout,
        String(body.className || ''),
        String(body.sectionName || ''),
        String(body.studentId || ''),
        String(body.studentName || ''),
        String(body.rollNo || ''),
        String(body.departmentRole || ''),
        String(body.involvedPerson || ''),
        subject,
        details,
        String(body.attachmentName || ''),
        String(body.attachmentUrl || ''),
        String(body.reportedBy || teacherName || 'Teacher'),
      ]
    )

    return NextResponse.json(
      {
        success: true,
        message: 'Complaint submitted successfully',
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
