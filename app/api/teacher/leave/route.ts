import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'

async function ensureLeaveRequestsTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS institute_leave_requests (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id VARCHAR(255) NOT NULL,
      applicant_id UUID NOT NULL,
      applicant_role VARCHAR(50) NOT NULL DEFAULT 'Teacher',
      leave_type VARCHAR(100) NOT NULL,
      from_date DATE NOT NULL,
      to_date DATE NOT NULL,
      duration_days NUMERIC NOT NULL DEFAULT 1,
      pay_nature VARCHAR(50) DEFAULT 'Paid Leave',
      reason TEXT DEFAULT '',
      attachment_name VARCHAR(255) DEFAULT '',
      attachment_url TEXT DEFAULT '',
      status VARCHAR(30) NOT NULL DEFAULT 'Pending',
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_leave_req_inst_app ON institute_leave_requests(institution_id, applicant_id);
  `)
}

async function resolveTeacher(req: NextRequest, bodyTeacherId?: string, bodyInstId?: string) {
  let teacherId = bodyTeacherId || req.nextUrl.searchParams.get('teacherId') || ''
  let institutionId = bodyInstId || req.nextUrl.searchParams.get('institutionId') || ''

  const authHeader = req.headers.get('authorization') || ''
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  const token = bearer || req.cookies.get('teacher_session')?.value || ''
  if (token) {
    const payload = await decrypt(token)
    if (payload?.userId) {
      if (!teacherId) teacherId = payload.userId
    }
  }

  if (teacherId && !institutionId) {
    const tRes = await pool.query(
      `SELECT institution_id FROM institute_teachers WHERE id = $1 LIMIT 1`,
      [teacherId]
    )
    if (tRes.rows.length > 0) institutionId = tRes.rows[0].institution_id
  }

  return { teacherId, institutionId }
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
        duration_days::float as "durationDays",
        pay_nature as "payNature",
        reason,
        attachment_name as "attachmentName",
        attachment_url as "attachmentUrl",
        status,
        TO_CHAR(created_at, 'YYYY-MM-DD') as "appliedDate"
       FROM institute_leave_requests
       WHERE institution_id = $1 AND applicant_id = $2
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
    const { teacherId, institutionId } = await resolveTeacher(req, body.teacherId, body.institutionId)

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

    const res = await pool.query(
      `INSERT INTO institute_leave_requests (
        institution_id, applicant_id, applicant_role, leave_type,
        from_date, to_date, duration_days, pay_nature,
        reason, attachment_name, attachment_url, status
      ) VALUES (
        $1, $2, 'Teacher', $3,
        $4::date, $5::date, $6, $7,
        $8, $9, $10, 'Pending'
      )
      RETURNING
        id,
        leave_type as "leaveType",
        TO_CHAR(from_date, 'YYYY-MM-DD') as "fromDate",
        TO_CHAR(to_date, 'YYYY-MM-DD') as "toDate",
        duration_days::float as "durationDays",
        reason,
        status`,
      [
        institutionId,
        teacherId,
        leaveType,
        fromDate,
        toDate,
        durationDays,
        body.payNature || 'Paid Leave',
        reason,
        body.attachmentName || '',
        body.attachmentUrl || '',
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
