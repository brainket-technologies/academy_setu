import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'

async function ensureLeaveRequestsTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS institute_leave_requests (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id VARCHAR(255) NOT NULL,
      staff_id VARCHAR(255),
      staff_name VARCHAR(255) NOT NULL DEFAULT '',
      user_type VARCHAR(50) NOT NULL DEFAULT 'Teacher',
      role VARCHAR(100) DEFAULT 'Teacher',
      department VARCHAR(100) DEFAULT 'Academics',
      employee_id VARCHAR(100),
      leave_type VARCHAR(100) NOT NULL,
      leave_abbr VARCHAR(20) DEFAULT 'CL',
      apply_date DATE NOT NULL DEFAULT CURRENT_DATE,
      from_date DATE NOT NULL,
      to_date DATE NOT NULL,
      duration NUMERIC(4,1) NOT NULL DEFAULT 1,
      reason TEXT DEFAULT '',
      status VARCHAR(50) NOT NULL DEFAULT 'Pending',
      is_paid BOOLEAN DEFAULT TRUE,
      paid_days NUMERIC(4,1) DEFAULT 1,
      unpaid_days NUMERIC(4,1) DEFAULT 0,
      attachment_name VARCHAR(255) DEFAULT '',
      attachment_url TEXT DEFAULT '',
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );
    ALTER TABLE institute_leave_requests ADD COLUMN IF NOT EXISTS attachment_name VARCHAR(255) DEFAULT '';
    ALTER TABLE institute_leave_requests ADD COLUMN IF NOT EXISTS attachment_url TEXT DEFAULT '';
    CREATE INDEX IF NOT EXISTS idx_leave_req_inst_staff ON institute_leave_requests(institution_id, staff_id);
  `)
}

async function resolveTeacher(req: NextRequest, bodyTeacherId?: string, bodyInstId?: string) {
  let teacherId = bodyTeacherId || req.nextUrl.searchParams.get('teacherId') || ''
  let institutionId = bodyInstId || req.nextUrl.searchParams.get('institutionId') || ''
  let teacherName = ''

  const authHeader = req.headers.get('authorization') || ''
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  const token = bearer || req.cookies.get('teacher_session')?.value || ''
  if (token) {
    const payload = await decrypt(token)
    if (payload?.userId) {
      if (!teacherId) teacherId = payload.userId
      teacherName = payload.name || ''
    }
  }

  if (teacherId) {
    const tRes = await pool.query(
      `SELECT institution_id, COALESCE(name, '') as name FROM institute_teachers WHERE id::text = $1 LIMIT 1`,
      [teacherId]
    ).catch(() => ({ rows: [] as any[] }))
    if (tRes.rows.length > 0) {
      if (!institutionId) institutionId = tRes.rows[0].institution_id
      if (!teacherName) teacherName = tRes.rows[0].name || ''
    }
  }

  return { teacherId, institutionId, teacherName: teacherName || 'Teacher' }
}

const DEFAULT_QUOTAS = [
  { code: 'CL', name: 'Casual Leave', allowed: 12 },
  { code: 'ML', name: 'Medical Leave', allowed: 12 },
  { code: 'HDL', name: 'Half Day Leave', allowed: 12 },
  { code: 'SL', name: 'Sick Leave', allowed: 12 },
  { code: 'EL', name: 'Earned Leave', allowed: 12 },
]

export async function GET(req: NextRequest) {
  try {
    await ensureLeaveRequestsTable()
    const { teacherId, institutionId } = await resolveTeacher(req)
    if (!teacherId || !institutionId) {
      return NextResponse.json(
        { success: false, error: 'Teacher Bearer token (or teacherId & institutionId) is required' },
        { status: 400 }
      )
    }

    const statusFilter = (req.nextUrl.searchParams.get('status') || '').trim().toLowerCase()

    const res = await pool.query(
      `SELECT
        id,
        leave_type as "leaveType",
        TO_CHAR(from_date, 'YYYY-MM-DD') as "fromDate",
        TO_CHAR(to_date, 'YYYY-MM-DD') as "toDate",
        COALESCE(duration, 1)::float as "durationDays",
        CASE WHEN COALESCE(is_paid, TRUE) THEN 'Paid Leave' ELSE 'Unpaid Leave' END as "payNature",
        COALESCE(reason, '') as reason,
        COALESCE(attachment_name, '') as "attachmentName",
        COALESCE(attachment_url, '') as "attachmentUrl",
        COALESCE(status, 'Pending') as status,
        TO_CHAR(created_at, 'YYYY-MM-DD') as "appliedDate"
       FROM institute_leave_requests
       WHERE institution_id::text = $1 AND staff_id::text = $2
       ORDER BY created_at DESC`,
      [institutionId, teacherId]
    )

    const usedByType: Record<string, number> = {}
    for (const r of res.rows) {
      if (String(r.status).toLowerCase() !== 'rejected') {
        const key = String(r.leaveType || '').toLowerCase()
        usedByType[key] = (usedByType[key] || 0) + Number(r.durationDays || 1)
      }
    }

    const quotas = DEFAULT_QUOTAS.map(q => {
      const used =
        usedByType[q.name.toLowerCase()] ||
        usedByType[q.code.toLowerCase()] ||
        0
      return {
        code: q.code,
        name: q.name,
        allowed: q.allowed,
        used,
        remaining: Math.max(0, q.allowed - used),
      }
    })

    const totalAllowed = quotas.reduce((s, q) => s + q.allowed, 0)
    const totalRemaining = quotas.reduce((s, q) => s + q.remaining, 0)

    const history = res.rows.filter(r => {
      if (!statusFilter || statusFilter === 'all') return true
      return String(r.status).toLowerCase() === statusFilter
    })

    return NextResponse.json({
      success: true,
      quotaSummary: {
        totalAllowed,
        totalRemaining,
        quotas,
      },
      count: history.length,
      history,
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
    await ensureLeaveRequestsTable()
    const body = await req.json()
    const { teacherId, institutionId, teacherName } = await resolveTeacher(req, body.teacherId, body.institutionId)

    const leaveType = String(body.leaveType || '').trim()
    const fromDate = String(body.fromDate || '').trim()
    const toDate = String(body.toDate || fromDate).trim()
    const reason = String(body.reason || '').trim()

    if (!teacherId || !institutionId || !leaveType || !fromDate) {
      return NextResponse.json(
        { success: false, error: 'teacherId, institutionId, leaveType, and fromDate are required' },
        { status: 400 }
      )
    }

    const d1 = new Date(fromDate)
    const d2 = new Date(toDate)
    const diffDays = Number.isNaN(d1.getTime()) || Number.isNaN(d2.getTime())
      ? 1
      : Math.max(1, Math.round((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24)) + 1)

    const durationDays = Number(body.durationDays || diffDays)
    const payNature = String(body.payNature || 'Paid Leave').trim()
    const isPaid = !payNature.toLowerCase().includes('unpaid')

    const res = await pool.query(
      `INSERT INTO institute_leave_requests (
        institution_id, staff_id, staff_name, user_type, role, leave_type,
        from_date, to_date, duration, is_paid, paid_days, unpaid_days,
        reason, attachment_name, attachment_url, status
      ) VALUES (
        $1, $2, $3, 'Teacher', 'Teacher', $4,
        $5::date, $6::date, $7, $8, $9, $10,
        $11, $12, $13, 'Pending'
      )
      RETURNING
        id,
        leave_type as "leaveType",
        TO_CHAR(from_date, 'YYYY-MM-DD') as "fromDate",
        TO_CHAR(to_date, 'YYYY-MM-DD') as "toDate",
        COALESCE(duration, 1)::float as "durationDays",
        CASE WHEN COALESCE(is_paid, TRUE) THEN 'Paid Leave' ELSE 'Unpaid Leave' END as "payNature",
        reason,
        attachment_name as "attachmentName",
        attachment_url as "attachmentUrl",
        status`,
      [
        institutionId,
        teacherId,
        teacherName,
        leaveType,
        fromDate,
        toDate,
        durationDays,
        isPaid,
        isPaid ? durationDays : 0,
        isPaid ? 0 : durationDays,
        reason,
        body.attachmentName || body.fileName || '',
        body.attachmentUrl || body.fileUrl || '',
      ]
    )

    return NextResponse.json(
      {
        success: true,
        message: 'Leave application submitted successfully',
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
