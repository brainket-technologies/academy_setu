import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { ensureComplaintsTable } from '@/lib/complaints-db'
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

export async function GET(req: NextRequest) {
  try {
    await ensureComplaintsTable()
    const resolved = await resolveStudentFromRequest(req)
    if (!resolved.student) {
      return NextResponse.json({ success: false, error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    const origin = new URL(req.url).origin
    const status = (req.nextUrl.searchParams.get('status') || '').trim().toLowerCase()
    const complaintAbout = (req.nextUrl.searchParams.get('complaintAbout') || '').trim().toLowerCase()
    const singleDate = (req.nextUrl.searchParams.get('date') || '').trim()
    const fromDate = (req.nextUrl.searchParams.get('fromDate') || req.nextUrl.searchParams.get('startDate') || singleDate).trim()
    const toDate = (req.nextUrl.searchParams.get('toDate') || req.nextUrl.searchParams.get('endDate') || singleDate).trim()
    const search = (req.nextUrl.searchParams.get('search') || '').trim()

    const params: any[] = [student.institution_id, student.id, student.name]
    const conditions: string[] = [
      'institution_id = $1',
      '(student_id = $2 OR LOWER(COALESCE(reported_by, \'\')) = LOWER($3))',
    ]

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
        `(complaint_code ILIKE $${idx} OR subject ILIKE $${idx} OR details ILIKE $${idx} OR involved_person ILIKE $${idx} OR department_role ILIKE $${idx})`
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
        TO_CHAR(created_at, 'YYYY-MM-DD') as "createdDate",
        created_at as "createdAt",
        updated_at as "updatedAt"
       FROM institute_complaints
       WHERE ${conditions.join(' AND ')}
       ORDER BY created_at DESC`,
      params
    )

    const allRows = res.rows.map((r) => ({
      ...r,
      date: r.createdDate,
      attachmentUrl: r.attachmentUrl ? buildFullAttachmentUrl(r.attachmentUrl, origin) : '',
    }))
    const filteredRows =
      status && status !== 'all'
        ? allRows.filter((r) => (r.status || '').toLowerCase() === status)
        : allRows

    return NextResponse.json({
      success: true,
      appliedFilters: {
        status: status || 'all',
        complaintAbout: complaintAbout || 'all',
        fromDate: fromDate || null,
        toDate: toDate || null,
        search,
      },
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
        openCount: allRows.filter((r) => (r.status || '').toLowerCase() === 'open').length,
        inProgressCount: allRows.filter((r) => (r.status || '').toLowerCase() === 'in progress').length,
        closedCount: allRows.filter((r) => (r.status || '').toLowerCase() === 'closed').length,
      },
      count: filteredRows.length,
      data: filteredRows,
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
    const body = await req.json().catch(() => ({}))
    const resolved = await resolveStudentForBody(req, body)
    if (!resolved.student) {
      return NextResponse.json({ success: false, error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    const complaintAbout = String(body.complaintAbout || 'Staff / Facility').trim()
    const subject = String(body.subject || '').trim()
    const details = String(body.details || '').trim()

    if (!subject || !details) {
      return NextResponse.json(
        { success: false, error: 'subject and details are required' },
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
        TO_CHAR(created_at, 'YYYY-MM-DD') as "createdDate",
        created_at as "createdAt"`,
      [
        student.institution_id,
        complaintCode,
        complaintAbout,
        student.class_name || '',
        student.section_name || '',
        student.id,
        student.name,
        student.roll_no || '',
        String(body.departmentRole || ''),
        String(body.involvedPerson || ''),
        subject,
        details,
        String(body.attachmentName || ''),
        String(body.attachmentUrl || ''),
        student.name,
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
