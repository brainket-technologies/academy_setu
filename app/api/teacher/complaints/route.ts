import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'
import { ensureComplaintsTable } from '@/lib/complaints-db'

function formatComplaintDate(isoDate: string): string {
  const dt = new Date(`${isoDate}T00:00:00Z`)
  if (Number.isNaN(dt.getTime())) return isoDate
  const day = String(dt.getUTCDate()).padStart(2, '0')
  const month = dt.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })
  return `${day} ${month}, ${dt.getUTCFullYear()}`
}

function enrichComplaintRow(r: any) {
  const isStudent = String(r.complaintAbout || '').toLowerCase().includes('student')
  const targetLabel = isStudent
    ? [
        r.className ? `${r.className}${r.sectionName ? `-${r.sectionName}` : ''}` : '',
        r.studentName || '',
      ]
        .filter(Boolean)
        .join(' · ')
    : r.departmentRole || r.involvedPerson || 'Staff / Facility'
  const complaintTypeLabel = isStudent ? 'Student Complaint' : 'Staff / Facility Complaint'
  return {
    ...r,
    displayDate: formatComplaintDate(r.date),
    targetLabel,
    complaintTypeLabel,
  }
}

async function ensureComplaintIdColumns() {
  await ensureComplaintsTable()
  await pool.query(`
    ALTER TABLE institute_complaints ADD COLUMN IF NOT EXISTS class_id VARCHAR(255) DEFAULT '';
    ALTER TABLE institute_complaints ADD COLUMN IF NOT EXISTS section_id VARCHAR(255) DEFAULT '';
    ALTER TABLE institute_complaints ADD COLUMN IF NOT EXISTS teacher_id VARCHAR(255) DEFAULT '';
  `)
}

async function resolveAuth(req: NextRequest, bodyInstId?: string) {
  let institutionId = bodyInstId || req.nextUrl.searchParams.get('institutionId') || ''
  let teacherId = ''
  let teacherName = ''

  const authHeader = req.headers.get('authorization') || ''
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  const token = bearer || req.cookies.get('teacher_session')?.value || ''
  if (token) {
    const payload = await decrypt(token)
    if (payload?.userId) {
      teacherId = payload.userId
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

  return { institutionId, teacherId, teacherName }
}

export async function GET(req: NextRequest) {
  try {
    await ensureComplaintIdColumns()
    const { institutionId } = await resolveAuth(req)

    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId is required (or pass Teacher Bearer token)' },
        { status: 400 }
      )
    }

    const sp = req.nextUrl.searchParams
    const status = (sp.get('status') || '').trim().toLowerCase()
    const complaintAbout = (sp.get('complaintAbout') || '').trim().toLowerCase()
    const classId = (sp.get('classId') || '').trim()
    const sectionId = (sp.get('sectionId') || '').trim()
    const studentId = (sp.get('studentId') || '').trim()
    const singleDate = (sp.get('date') || '').trim()
    const fromDate = (sp.get('fromDate') || sp.get('startDate') || singleDate).trim()
    const toDate = (sp.get('toDate') || sp.get('endDate') || singleDate).trim()
    const search = (sp.get('search') || '').trim()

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
    if (classId) {
      params.push(classId)
      conditions.push(`class_id = $${params.length}`)
    }
    if (sectionId) {
      params.push(sectionId)
      conditions.push(`section_id = $${params.length}`)
    }
    if (studentId) {
      params.push(studentId)
      conditions.push(`student_id = $${params.length}`)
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
        COALESCE(teacher_id, '') as "teacherId",
        complaint_code as "complaintCode",
        complaint_about as "complaintAbout",
        NULLIF(class_id, '') as "classId",
        NULLIF(section_id, '') as "sectionId",
        class_name as "className",
        section_name as "sectionName",
        NULLIF(student_id, '') as "studentId",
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

    const all = res.rows.map(enrichComplaintRow)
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
    await ensureComplaintIdColumns()
    const body = await req.json()
    const { institutionId, teacherId: authTeacherId, teacherName } = await resolveAuth(req, body.institutionId)

    const teacherId = String(body.teacherId || authTeacherId || '').trim()
    const rawAbout = String(body.complaintAbout || '').trim().toLowerCase()
    const complaintAbout = rawAbout.includes('staff') || rawAbout.includes('facility')
      ? 'Staff / Facility'
      : 'Student'

    const subject = String(body.subject || body.title || '').trim()
    const details = String(body.details || body.incidentDetails || body.description || '').trim()

    if (!institutionId || !subject || !details) {
      return NextResponse.json(
        { success: false, error: 'institutionId, subject (or title), and details (or incidentDetails) are required' },
        { status: 400 }
      )
    }

    const classId = String(body.classId || '').trim()
    const sectionId = String(body.sectionId || '').trim()
    const studentId = String(body.studentId || '').trim()

    let className = String(body.className || '').trim()
    let sectionName = String(body.sectionName || body.section || '').trim()
    let studentName = String(body.studentName || '').trim()
    let rollNo = String(body.rollNo || '').trim()

    if (classId && !className) {
      try {
        const cRes = await pool.query(`SELECT name FROM institute_classes WHERE id::text = $1 LIMIT 1`, [classId])
        if (cRes.rows.length > 0) className = cRes.rows[0].name || ''
      } catch {
        // ignore
      }
    }
    if (sectionId && !sectionName) {
      try {
        const sRes = await pool.query(`SELECT name FROM institute_sections WHERE id::text = $1 LIMIT 1`, [sectionId])
        if (sRes.rows.length > 0) sectionName = sRes.rows[0].name || ''
      } catch {
        // ignore
      }
    }
    if (studentId && (!studentName || !rollNo || !className || !sectionName)) {
      try {
        const stRes = await pool.query(
          `SELECT COALESCE(name, '') as name, COALESCE(roll_no::text, '') as "rollNo", COALESCE(class_name, '') as "className", COALESCE(section_name, '') as "sectionName"
           FROM institute_students WHERE id::text = $1 LIMIT 1`,
          [studentId]
        )
        if (stRes.rows.length > 0) {
          if (!studentName) studentName = stRes.rows[0].name || ''
          if (!rollNo) rollNo = stRes.rows[0].rollNo || ''
          if (!className) className = stRes.rows[0].className || ''
          if (!sectionName) sectionName = stRes.rows[0].sectionName || ''
        }
      } catch {
        // ignore
      }
    }

    if (complaintAbout === 'Student' && !studentId && !studentName) {
      return NextResponse.json(
        { success: false, error: 'studentId or studentName is required when complaintAbout is Student' },
        { status: 400 }
      )
    }

    const attachmentName = String(body.attachmentName || body.fileName || '').trim()
    const attachmentUrl = String(body.attachmentUrl || body.fileUrl || '').trim()
    const complaintCode = `CMP-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`

    const res = await pool.query(
      `INSERT INTO institute_complaints (
        institution_id, teacher_id, complaint_code, complaint_about,
        class_id, section_id, class_name, section_name, student_id, student_name, roll_no,
        department_role, involved_person,
        subject, details, attachment_name, attachment_url,
        status, reported_by
      ) VALUES (
        $1, $2, $3, $4,
        $5, $6, $7, $8, $9, $10, $11,
        $12, $13,
        $14, $15, $16, $17,
        'Open', $18
      )
      RETURNING
        id,
        institution_id as "institutionId",
        COALESCE(teacher_id, '') as "teacherId",
        complaint_code as "complaintCode",
        complaint_about as "complaintAbout",
        NULLIF(class_id, '') as "classId",
        NULLIF(section_id, '') as "sectionId",
        class_name as "className",
        section_name as "sectionName",
        NULLIF(student_id, '') as "studentId",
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
        teacherId,
        complaintCode,
        complaintAbout,
        classId,
        sectionId,
        className,
        sectionName,
        studentId,
        studentName,
        rollNo,
        String(body.departmentRole || ''),
        String(body.involvedPerson || ''),
        subject,
        details,
        attachmentName,
        attachmentUrl,
        String(body.reportedBy || teacherName || 'Teacher'),
      ]
    )

    return NextResponse.json(
      {
        success: true,
        message: 'Complaint submitted successfully',
        data: enrichComplaintRow(res.rows[0]),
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
