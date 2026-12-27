import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { ensureFeedbackTable } from '@/lib/feedback-db'
import { buildFullAttachmentUrl, resolveStudentFromRequest } from '@/lib/student-homework'
import { ensureUploadedFilesTable } from '@/lib/file-storage'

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
    await ensureFeedbackTable()
    await pool.query(`ALTER TABLE institute_feedbacks ADD COLUMN IF NOT EXISTS submitted_by_id VARCHAR(255) DEFAULT ''`)

    const resolved = await resolveStudentFromRequest(req)
    if (!resolved.student) {
      return NextResponse.json({ success: false, error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    const origin = new URL(req.url).origin
    const status = (req.nextUrl.searchParams.get('status') || '').trim().toLowerCase()
    const feedbackAbout = (req.nextUrl.searchParams.get('feedbackAbout') || '').trim().toLowerCase()
    const singleDate = (req.nextUrl.searchParams.get('date') || '').trim()
    const fromDate = (req.nextUrl.searchParams.get('fromDate') || req.nextUrl.searchParams.get('startDate') || singleDate).trim()
    const toDate = (req.nextUrl.searchParams.get('toDate') || req.nextUrl.searchParams.get('endDate') || singleDate).trim()
    const search = (req.nextUrl.searchParams.get('search') || '').trim()

    const params: any[] = [student.institution_id, student.id, student.name]
    const conditions: string[] = [
      'institution_id = $1',
      '(COALESCE(submitted_by_id, \'\') = $2 OR LOWER(COALESCE(submitted_by, \'\')) = LOWER($3))',
    ]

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
        submitted_by_id as "studentId",
        TO_CHAR(created_at, 'YYYY-MM-DD') as "createdDate",
        created_at as "createdAt",
        updated_at as "updatedAt"
       FROM institute_feedbacks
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
        reviewedCount: allRows.filter((r) => (r.status || '').toLowerCase() === 'reviewed').length,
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
    await ensureFeedbackTable()
    await pool.query(`ALTER TABLE institute_feedbacks ADD COLUMN IF NOT EXISTS submitted_by_id VARCHAR(255) DEFAULT ''`)

    const contentType = req.headers.get('content-type') || ''
    const origin = new URL(req.url).origin
    let body: Record<string, any> = {}
    let uploadedAttachmentName = ''
    let uploadedAttachmentUrl = ''

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData()
      for (const [k, v] of formData.entries()) {
        if (!(v instanceof File)) {
          body[k] = String(v)
        }
      }
      const fileEntry = formData.get('file') || formData.get('attachment') || formData.get('document') || formData.get('image')
      if (fileEntry instanceof File && fileEntry.size > 0) {
        await ensureUploadedFilesTable()
        const safeName = (fileEntry.name || 'feedback_attachment').replace(/[^a-zA-Z0-9._-]/g, '_')
        const buf = Buffer.from(await fileEntry.arrayBuffer())
        const insFile = await pool.query(
          `INSERT INTO uploaded_files (file_name, mime_type, file_size, folder, uploaded_by, data)
           VALUES ($1, $2, $3, 'feedback', $4, $5)
           RETURNING id::text AS id`,
          [safeName, fileEntry.type || 'application/octet-stream', buf.length, String(body.studentId || ''), buf]
        )
        uploadedAttachmentName = safeName
        uploadedAttachmentUrl = `${origin}/api/file/${insFile.rows[0].id}`
      }
    } else {
      body = await req.json().catch(() => ({}))
    }

    const resolved = await resolveStudentForBody(req, body)
    if (!resolved.student) {
      return NextResponse.json({ success: false, error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    const feedbackAbout = body.feedbackAbout === 'Staff Member' ? 'Staff Member' : 'Organization / Facility'
    const subject = String(body.subject || '').trim()
    const details = String(body.details || '').trim()
    const rating = Math.min(5, Math.max(1, Number(body.rating || 5)))

    if (!subject || !details) {
      return NextResponse.json(
        { success: false, error: 'subject and details are required' },
        { status: 400 }
      )
    }

    const feedbackCode = `FB-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`

    const res = await pool.query(
      `INSERT INTO institute_feedbacks (
        institution_id, feedback_code, feedback_about,
        employee_role, staff_id, staff_name, department_area,
        subject, details, rating, attachment_name, attachment_url,
        status, submitted_by, submitted_by_id
      ) VALUES (
        $1, $2, $3,
        $4, $5, $6, $7,
        $8, $9, $10, $11, $12,
        'Open', $13, $14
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
        submitted_by_id as "studentId",
        TO_CHAR(created_at, 'YYYY-MM-DD') as "createdDate",
        created_at as "createdAt"`,
      [
        student.institution_id,
        feedbackCode,
        feedbackAbout,
        String(body.employeeRole || ''),
        String(body.staffId || ''),
        String(body.staffName || ''),
        String(body.departmentArea || ''),
        subject,
        details,
        rating,
        String(body.attachmentName || uploadedAttachmentName || ''),
        String(body.attachmentUrl || uploadedAttachmentUrl || ''),
        student.name,
        student.id,
      ]
    )

    const created = res.rows[0]
    created.attachmentUrl = created.attachmentUrl ? buildFullAttachmentUrl(created.attachmentUrl, origin) : ''

    return NextResponse.json(
      {
        success: true,
        message: 'Feedback submitted successfully',
        data: created,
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
