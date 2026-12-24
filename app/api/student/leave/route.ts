import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { resolveStudentFromRequest } from '@/lib/student-homework'

async function ensureStudentLeaveTable() {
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
      leave_abbr VARCHAR(20) DEFAULT 'CL',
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

function getLeaveAbbr(leaveType: string): string {
  const t = leaveType.toLowerCase()
  if (t.includes('medical') || t.includes('sick')) return 'ML'
  if (t.includes('half')) return 'HD'
  return 'CL'
}

function mapLeaveRow(row: any) {
  return {
    id: row.id,
    leaveType: row.leave_type,
    leaveAbbr: row.leave_abbr || getLeaveAbbr(row.leave_type),
    applyDate: row.apply_date || '',
    fromDate: row.from_date || '',
    toDate: row.to_date || '',
    duration: Number(row.duration ?? 1),
    approvedDays: row.approved_days != null ? Number(row.approved_days) : null,
    reason: row.reason || '',
    status: row.status || 'Pending',
    attachmentName: row.attachment_name || '',
    attachmentUrl: row.attachment_url || '',
    approvedBy: row.approved_by || '',
    actionDate: row.action_date || '',
    actionNotes: row.action_notes || '',
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : null,
  }
}

/**
 * GET /api/student/leave
 * Step 1: My Leave (Leave Quota, Summary Counts, Leave History filtered by status)
 */
export async function GET(req: NextRequest) {
  try {
    await ensureStudentLeaveTable()

    const resolved = await resolveStudentFromRequest(req)
    if (!resolved.student) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    const { searchParams } = new URL(req.url)
    const statusParam = searchParams.get('status')?.trim() || 'All'

    const res = await pool.query(
      `SELECT
         id::text AS id,
         leave_type,
         leave_abbr,
         TO_CHAR(apply_date, 'YYYY-MM-DD') AS apply_date,
         TO_CHAR(from_date, 'YYYY-MM-DD') AS from_date,
         TO_CHAR(to_date, 'YYYY-MM-DD') AS to_date,
         duration,
         approved_days,
         reason,
         status,
         COALESCE(attachment_name, '') AS attachment_name,
         COALESCE(attachment_url, '') AS attachment_url,
         COALESCE(approved_by, '') AS approved_by,
         TO_CHAR(action_date, 'YYYY-MM-DD') AS action_date,
         COALESCE(action_notes, '') AS action_notes,
         created_at
       FROM institute_leave_requests
       WHERE institution_id::text = $1
         AND LOWER(COALESCE(user_type, 'Student')) = 'student'
         AND (
           staff_id::text = $2
           OR ($3 <> '' AND admission_no = $3)
           OR LOWER(TRIM(staff_name)) = LOWER(TRIM($4))
         )
       ORDER BY created_at DESC`,
      [student.institution_id, student.id, student.admission_no || '', student.name]
    )

    const allLeaves = res.rows.map(mapLeaveRow)

    // Compute Leave Quota (12 each by default, total 36; tracks approved usage)
    const defaultTotal = 12
    const approvedLeaves = allLeaves.filter((l) => l.status.toLowerCase() === 'approved')
    const sumUsed = (keyword: string) =>
      approvedLeaves
        .filter((l) => l.leaveType.toLowerCase().includes(keyword))
        .reduce((acc, l) => acc + (l.approvedDays ?? l.duration), 0)

    const casualUsed = sumUsed('casual')
    const medicalUsed = sumUsed('medical') + sumUsed('sick')
    const halfDayUsed = sumUsed('half')
    const totalAvailable = Math.max(
      0,
      defaultTotal * 3 - (casualUsed + medicalUsed + halfDayUsed)
    )

    const summary = {
      all: allLeaves.length,
      pending: allLeaves.filter((l) => l.status.toLowerCase() === 'pending').length,
      approved: approvedLeaves.length,
      rejected: allLeaves.filter((l) => l.status.toLowerCase() === 'rejected').length,
    }

    const filtered =
      !statusParam || statusParam.toLowerCase() === 'all'
        ? allLeaves
        : allLeaves.filter((l) => l.status.toLowerCase() === statusParam.toLowerCase())

    return NextResponse.json({
      success: true,
      student: {
        id: student.id,
        studentId: student.id,
        name: student.name,
        classId: student.class_id,
        sectionId: student.section_id,
        rollNo: student.roll_no,
        admissionNo: student.admission_no,
        institutionId: student.institution_id,
      },
      quota: {
        totalAvailable,
        casual: { used: casualUsed, total: defaultTotal },
        medical: { used: medicalUsed, total: defaultTotal },
        halfDay: { used: halfDayUsed, total: defaultTotal },
      },
      statusFilter: statusParam,
      summary,
      leaves: filtered,
    })
  } catch (err: any) {
    console.error('GET /api/student/leave error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to load student leaves' }, { status: 500 })
  }
}

/**
 * POST /api/student/leave
 * Step 2: Apply Leave (Single Day / Multiple Days)
 */
export async function POST(req: NextRequest) {
  try {
    await ensureStudentLeaveTable()

    const body = await req.json().catch(() => ({}))
    const reqUrl = new URL(req.url)
    if (body.studentId && !reqUrl.searchParams.get('studentId')) {
      reqUrl.searchParams.set('studentId', String(body.studentId))
    }
    if (body.institutionId && !reqUrl.searchParams.get('institutionId')) {
      reqUrl.searchParams.set('institutionId', String(body.institutionId))
    }
    const syntheticReq = new NextRequest(reqUrl.toString(), { headers: req.headers })
    const resolved = await resolveStudentFromRequest(syntheticReq)
    if (!resolved.student) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    const leaveType = String(body.leaveType || '').trim()
    const fromDate = String(body.fromDate || '').trim()
    const dayMode = String(body.dayMode || 'single').trim().toLowerCase()
    const toDate = dayMode === 'single' || !body.toDate ? fromDate : String(body.toDate).trim()
    const reason = String(body.reason || '').trim()
    const attachmentName = String(body.attachmentName || '').trim()
    const attachmentUrl = String(body.attachmentUrl || '').trim()

    if (!leaveType || !fromDate || !reason) {
      return NextResponse.json(
        { error: 'leaveType, fromDate, and reason are required' },
        { status: 400 }
      )
    }

    let duration = Number(body.duration ?? 0)
    if (!duration || duration <= 0) {
      if (leaveType.toLowerCase().includes('half')) {
        duration = 0.5
      } else {
        const d1 = new Date(`${fromDate}T00:00:00Z`)
        const d2 = new Date(`${toDate}T00:00:00Z`)
        if (!Number.isNaN(d1.getTime()) && !Number.isNaN(d2.getTime()) && d2 >= d1) {
          duration = Math.round((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24)) + 1
        } else {
          duration = 1
        }
      }
    }

    const abbr = getLeaveAbbr(leaveType)

    const insRes = await pool.query(
      `INSERT INTO institute_leave_requests (
         institution_id, staff_id, staff_name, user_type, role, department,
         leave_type, leave_abbr, from_date, to_date, duration, reason, status,
         class_name, section_name, roll_no, admission_no, attachment_name, attachment_url
       )
       VALUES ($1, $2, $3, 'Student', 'Student', 'Academics', $4, $5, $6::date, $7::date, $8, $9, 'Pending', $10, $11, $12, $13, $14, $15)
       RETURNING
         id::text AS id, leave_type, leave_abbr,
         TO_CHAR(apply_date, 'YYYY-MM-DD') AS apply_date,
         TO_CHAR(from_date, 'YYYY-MM-DD') AS from_date,
         TO_CHAR(to_date, 'YYYY-MM-DD') AS to_date,
         duration, approved_days, reason, status,
         COALESCE(attachment_name, '') AS attachment_name,
         COALESCE(attachment_url, '') AS attachment_url,
         COALESCE(approved_by, '') AS approved_by,
         TO_CHAR(action_date, 'YYYY-MM-DD') AS action_date,
         COALESCE(action_notes, '') AS action_notes,
         created_at`,
      [
        student.institution_id,
        student.id,
        student.name,
        leaveType,
        abbr,
        fromDate,
        toDate,
        duration,
        reason,
        student.class_name,
        student.section_name,
        student.roll_no || '',
        student.admission_no || '',
        attachmentName,
        attachmentUrl,
      ]
    )

    return NextResponse.json(
      {
        success: true,
        message: 'Leave request submitted successfully',
        leave: mapLeaveRow(insRes.rows[0]),
      },
      { status: 201 }
    )
  } catch (err: any) {
    console.error('POST /api/student/leave error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to submit leave request' }, { status: 500 })
  }
}
