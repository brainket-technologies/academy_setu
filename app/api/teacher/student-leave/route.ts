import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'
import { resolveClassAndSection } from '@/lib/class-section-resolver'

async function ensureStudentLeaveColumns() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS institute_leave_requests (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id VARCHAR(255) NOT NULL,
      staff_id VARCHAR(255),
      staff_name VARCHAR(255) NOT NULL,
      user_type VARCHAR(50) NOT NULL DEFAULT 'Student',
      role VARCHAR(100) DEFAULT 'Student',
      department VARCHAR(100) DEFAULT 'Academics',
      employee_id VARCHAR(100),
      leave_type VARCHAR(100) NOT NULL,
      leave_abbr VARCHAR(20) DEFAULT 'ML',
      apply_date DATE NOT NULL DEFAULT CURRENT_DATE,
      from_date DATE NOT NULL,
      to_date DATE NOT NULL,
      duration NUMERIC(4,1) NOT NULL DEFAULT 1,
      reason TEXT,
      status VARCHAR(50) NOT NULL DEFAULT 'Pending',
      is_paid BOOLEAN DEFAULT FALSE,
      paid_days NUMERIC(4,1) DEFAULT 0,
      unpaid_days NUMERIC(4,1) DEFAULT 1,
      class_name VARCHAR(100),
      section_name VARCHAR(50),
      roll_no VARCHAR(100),
      admission_no VARCHAR(100),
      approved_by VARCHAR(255),
      action_date DATE,
      action_notes TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );
    ALTER TABLE institute_leave_requests ADD COLUMN IF NOT EXISTS attachment_name VARCHAR(255) DEFAULT '';
    ALTER TABLE institute_leave_requests ADD COLUMN IF NOT EXISTS attachment_url TEXT DEFAULT '';
    ALTER TABLE institute_leave_requests ADD COLUMN IF NOT EXISTS approved_days NUMERIC(4,1);
  `)
}

async function resolveInstitutionId(req: NextRequest): Promise<string> {
  const qInst = req.nextUrl.searchParams.get('institutionId')
  if (qInst) return qInst

  const authHeader = req.headers.get('authorization') || ''
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  const token = bearer || req.cookies.get('teacher_session')?.value || ''
  if (token) {
    const payload = await decrypt(token)
    if (payload?.userId) {
      const tRes = await pool.query(
        `SELECT institution_id FROM institute_teachers WHERE id = $1 LIMIT 1`,
        [payload.userId]
      )
      if (tRes.rows.length > 0) return tRes.rows[0].institution_id
    }
  }
  return ''
}

export async function GET(req: NextRequest) {
  try {
    await ensureStudentLeaveColumns()
    const institutionId = await resolveInstitutionId(req)

    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId is required (or pass Teacher Bearer token)' },
        { status: 400 }
      )
    }

    const resolvedCS = await resolveClassAndSection(institutionId, {
      classId: req.nextUrl.searchParams.get('classId'),
      sectionId: req.nextUrl.searchParams.get('sectionId'),
      className: req.nextUrl.searchParams.get('className'),
      sectionName: req.nextUrl.searchParams.get('sectionName'),
    })
    const className = resolvedCS.className
    const sectionName = resolvedCS.sectionName
    const statusFilter = (req.nextUrl.searchParams.get('status') || '').trim().toLowerCase()
    const search = (req.nextUrl.searchParams.get('search') || '').trim()

    // 1. Get student counts per class & section (with classId & sectionId)
    const stuCountRes = await pool.query(
      `SELECT
        c.id::text as "classId",
        sec.id::text as "sectionId",
        COALESCE(s.class_name, 'Unassigned') as "className",
        COALESCE(s.section_name, 'A') as "sectionName",
        COUNT(*)::int as "totalStudents"
       FROM institute_students s
       LEFT JOIN institute_classes c
         ON c.institution_id = s.institution_id::text
        AND LOWER(TRIM(c.name)) = LOWER(TRIM(s.class_name))
       LEFT JOIN institute_sections sec
         ON sec.institution_id = s.institution_id::text
        AND sec.class_id = c.id
        AND LOWER(TRIM(sec.name)) = LOWER(TRIM(COALESCE(NULLIF(s.section_name, ''), 'A')))
       WHERE s.institution_id = $1
       GROUP BY c.id, sec.id, COALESCE(s.class_name, 'Unassigned'), COALESCE(s.section_name, 'A')
       ORDER BY "className" ASC, "sectionName" ASC`,
      [institutionId]
    ).catch(() => ({ rows: [] as any[] }))

    // 2. Get all student leave requests for this institution
    const leaveRes = await pool.query(
      `SELECT
        l.id,
        l.institution_id as "institutionId",
        l.staff_id as "studentId",
        l.staff_name as "studentName",
        c.id::text as "classId",
        sec.id::text as "sectionId",
        COALESCE(l.class_name, 'Unassigned') as "className",
        COALESCE(l.section_name, 'A') as "sectionName",
        COALESCE(l.roll_no, '') as "rollNo",
        COALESCE(l.admission_no, '') as "admissionNo",
        l.leave_type as "leaveType",
        COALESCE(l.leave_abbr, '') as "leaveAbbr",
        TO_CHAR(l.apply_date, 'YYYY-MM-DD') as "applyDate",
        TO_CHAR(l.from_date, 'YYYY-MM-DD') as "fromDate",
        TO_CHAR(l.to_date, 'YYYY-MM-DD') as "toDate",
        COALESCE(l.duration, 1)::float as duration,
        l.approved_days::float as "approvedDays",
        COALESCE(l.reason, '') as reason,
        COALESCE(l.attachment_name, '') as "attachmentName",
        COALESCE(l.attachment_url, '') as "attachmentUrl",
        COALESCE(l.status, 'Pending') as status,
        COALESCE(l.approved_by, '') as "approvedBy",
        TO_CHAR(l.action_date, 'YYYY-MM-DD') as "actionDate",
        COALESCE(l.action_notes, '') as "actionNotes",
        l.created_at as "createdAt"
       FROM institute_leave_requests l
       LEFT JOIN institute_classes c
         ON c.institution_id = l.institution_id
        AND LOWER(TRIM(c.name)) = LOWER(TRIM(l.class_name))
       LEFT JOIN institute_sections sec
         ON sec.institution_id = l.institution_id
        AND sec.class_id = c.id
        AND LOWER(TRIM(sec.name)) = LOWER(TRIM(COALESCE(NULLIF(l.section_name, ''), 'A')))
       WHERE l.institution_id = $1
         AND LOWER(COALESCE(l.user_type, '')) = 'student'
       ORDER BY l.created_at DESC`,
      [institutionId]
    )

    // Build class-wise summary map (combining student counts + leave counts)
    const classMap = new Map<
      string,
      {
        classId: string | null
        sectionId: string | null
        className: string
        sectionName: string
        totalStudents: number
        pendingCount: number
        approvedCount: number
        rejectedCount: number
        totalApplications: number
        allReviewed: boolean
      }
    >()

    for (const c of stuCountRes.rows) {
      const key = `${String(c.className).toLowerCase()}__${String(c.sectionName).toLowerCase()}`
      classMap.set(key, {
        classId: c.classId || null,
        sectionId: c.sectionId || null,
        className: c.className,
        sectionName: c.sectionName,
        totalStudents: c.totalStudents,
        pendingCount: 0,
        approvedCount: 0,
        rejectedCount: 0,
        totalApplications: 0,
        allReviewed: true,
      })
    }

    for (const l of leaveRes.rows) {
      const key = `${String(l.className).toLowerCase()}__${String(l.sectionName).toLowerCase()}`
      let entry = classMap.get(key)
      if (!entry) {
        entry = {
          classId: l.classId || null,
          sectionId: l.sectionId || null,
          className: l.className,
          sectionName: l.sectionName,
          totalStudents: 0,
          pendingCount: 0,
          approvedCount: 0,
          rejectedCount: 0,
          totalApplications: 0,
          allReviewed: true,
        }
        classMap.set(key, entry)
      }
      entry.totalApplications += 1
      const st = String(l.status || '').toLowerCase()
      if (st === 'pending') {
        entry.pendingCount += 1
        entry.allReviewed = false
      } else if (st === 'approved') {
        entry.approvedCount += 1
      } else if (st === 'rejected') {
        entry.rejectedCount += 1
      }
    }

    // Filter applications for Step 2 (class, section, status, search)
    const filteredApps = leaveRes.rows.filter(l => {
      if (className && className.toLowerCase() !== 'all classes') {
        if (String(l.className).toLowerCase() !== className.toLowerCase()) return false
      }
      if (sectionName && sectionName.toLowerCase() !== 'all sections') {
        if (String(l.sectionName).toLowerCase() !== sectionName.toLowerCase()) return false
      }
      if (statusFilter && statusFilter !== 'all') {
        if (String(l.status).toLowerCase() !== statusFilter) return false
      }
      if (search) {
        const q = search.toLowerCase()
        const match =
          String(l.studentName).toLowerCase().includes(q) ||
          String(l.rollNo).toLowerCase().includes(q) ||
          String(l.admissionNo).toLowerCase().includes(q) ||
          String(l.className).toLowerCase().includes(q) ||
          String(l.leaveType).toLowerCase().includes(q)
        if (!match) return false
      }
      return true
    })

    const classes = Array.from(classMap.values()).filter(c => {
      if (className && className.toLowerCase() !== 'all classes') {
        if (String(c.className).toLowerCase() !== className.toLowerCase()) return false
      }
      if (sectionName && sectionName.toLowerCase() !== 'all sections') {
        if (String(c.sectionName).toLowerCase() !== sectionName.toLowerCase()) return false
      }
      if (search) {
        const q = search.toLowerCase()
        if (!`${c.className} ${c.sectionName}`.toLowerCase().includes(q)) return false
      }
      return true
    })

    const totalRequests = leaveRes.rows.length
    const pendingCount = leaveRes.rows.filter(l => String(l.status).toLowerCase() === 'pending').length
    const approvedCount = leaveRes.rows.filter(l => String(l.status).toLowerCase() === 'approved').length
    const rejectedCount = leaveRes.rows.filter(l => String(l.status).toLowerCase() === 'rejected').length

    return NextResponse.json({
      success: true,
      summary: {
        totalRequests,
        pendingCount,
        approvedCount,
        rejectedCount,
      },
      classes,
      count: filteredApps.length,
      applications: filteredApps,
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
    await ensureStudentLeaveColumns()
    const body = await req.json()
    let institutionId = String(body.institutionId || '').trim()

    if (!institutionId) {
      institutionId = await resolveInstitutionId(req)
    }

    const studentName = String(body.studentName || '').trim()
    const leaveType = String(body.leaveType || 'Medical Leave').trim()
    const fromDate = String(body.fromDate || '').trim()
    const toDate = String(body.toDate || fromDate).trim()

    if (!institutionId || !studentName || !fromDate) {
      return NextResponse.json(
        { success: false, error: 'institutionId, studentName, and fromDate are required' },
        { status: 400 }
      )
    }

    const d1 = new Date(fromDate)
    const d2 = new Date(toDate)
    const diffDays =
      Number.isNaN(d1.getTime()) || Number.isNaN(d2.getTime())
        ? 1
        : Math.max(1, Math.round((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24)) + 1)

    const duration = Number(body.duration || diffDays)
    const leaveAbbr =
      body.leaveAbbr ||
      leaveType
        .split(/\s+/)
        .map(w => w[0]?.toUpperCase() || '')
        .join('')
        .slice(0, 3) || 'SL'

    const res = await pool.query(
      `INSERT INTO institute_leave_requests (
        institution_id, staff_id, staff_name, user_type, role, department,
        leave_type, leave_abbr, apply_date, from_date, to_date, duration,
        reason, status, is_paid, paid_days, unpaid_days,
        class_name, section_name, roll_no, admission_no,
        attachment_name, attachment_url
      ) VALUES (
        $1, $2, $3, 'Student', 'Student', 'Academics',
        $4, $5, CURRENT_DATE, $6::date, $7::date, $8,
        $9, 'Pending', FALSE, 0, $8,
        $10, $11, $12, $13,
        $14, $15
      )
      RETURNING
        id,
        institution_id as "institutionId",
        staff_id as "studentId",
        staff_name as "studentName",
        class_name as "className",
        section_name as "sectionName",
        roll_no as "rollNo",
        admission_no as "admissionNo",
        leave_type as "leaveType",
        leave_abbr as "leaveAbbr",
        TO_CHAR(from_date, 'YYYY-MM-DD') as "fromDate",
        TO_CHAR(to_date, 'YYYY-MM-DD') as "toDate",
        duration::float as duration,
        reason,
        status`,
      [
        institutionId,
        body.studentId || null,
        studentName,
        leaveType,
        leaveAbbr,
        fromDate,
        toDate,
        duration,
        String(body.reason || ''),
        String(body.className || ''),
        String(body.sectionName || 'A'),
        String(body.rollNo || ''),
        String(body.admissionNo || ''),
        String(body.attachmentName || ''),
        String(body.attachmentUrl || ''),
      ]
    )

    return NextResponse.json(
      {
        success: true,
        message: 'Student leave application submitted',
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
