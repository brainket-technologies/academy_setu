import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { resolveStudentFromRequest } from '@/lib/student-homework'

async function ensureStudentTransportFeeTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS student_transport_fees (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id VARCHAR(255) NOT NULL,
      student_id VARCHAR(255) NOT NULL,
      session VARCHAR(30) NOT NULL DEFAULT '2026-27',
      month VARCHAR(10) NOT NULL,
      month_label VARCHAR(30) NOT NULL,
      due_date VARCHAR(30) NOT NULL,
      amount NUMERIC(12,2) NOT NULL DEFAULT 1000,
      status VARCHAR(20) NOT NULL DEFAULT 'DUE', -- 'PAID' | 'DUE'
      transaction_id VARCHAR(100) DEFAULT '',
      payment_mode VARCHAR(50) DEFAULT '',
      paid_at VARCHAR(100) DEFAULT '',
      sort_order INT DEFAULT 0,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_stf_student_session ON student_transport_fees(institution_id, student_id, session);
  `)
}

async function seedDefaultTransportFees(institutionId: string, studentId: string, session: string) {
  const existing = await pool.query(
    `SELECT COUNT(*)::int AS cnt FROM student_transport_fees WHERE institution_id = $1 AND student_id = $2 AND session = $3`,
    [institutionId, studentId, session]
  )
  if ((existing.rows[0]?.cnt ?? 0) > 0) return

  const rows = [
    ['2026-06', 'Jun 2026', '30-Jun-2026', 1000, 'PAID', '123456789', 'Offline', '02 Jun, 2026 11:00 AM', 1],
    ['2026-05', 'May 2026', '31-May-2026', 1000, 'DUE', '', '', '', 2],
    ['2026-07', 'Jul 2026', '31-Jul-2026', 1000, 'DUE', '', '', '', 3],
    ['2026-08', 'Aug 2026', '31-Aug-2026', 1000, 'DUE', '', '', '', 4],
    ['2026-09', 'Sep 2026', '30-Sep-2026', 1000, 'DUE', '', '', '', 5],
    ['2026-10', 'Oct 2026', '31-Oct-2026', 1000, 'DUE', '', '', '', 6],
    ['2026-11', 'Nov 2026', '30-Nov-2026', 1000, 'DUE', '', '', '', 7],
  ] as const

  for (const [month, monthLabel, dueDate, amount, status, txnId, mode, paidAt, order] of rows) {
    await pool.query(
      `INSERT INTO student_transport_fees (
         institution_id, student_id, session, month, month_label, due_date,
         amount, status, transaction_id, payment_mode, paid_at, sort_order
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [institutionId, studentId, session, month, monthLabel, dueDate, amount, status, txnId, mode, paidAt, order]
    )
  }
}

async function buildTransportFeePayload(
  student: NonNullable<Awaited<ReturnType<typeof resolveStudentFromRequest>>['student']>,
  session: string,
  monthFilter?: string
) {
  let routeName = 'Bus Transport Service'
  let regNo = student.admission_no || ''
  try {
    const stRes = await pool.query(
      `SELECT COALESCE(s.registration_no, s.admission_no, '') AS reg_no,
              COALESCE(r.route_name, '') AS route_name,
              COALESCE(r.start_location, '') AS start_location,
              COALESCE(r.end_location, '') AS end_location
       FROM institute_students s
       LEFT JOIN institute_transport_routes r ON r.id::text = s.transport_route_id
       WHERE s.id::text = $1
       LIMIT 1`,
      [student.id]
    )
    if (stRes.rows.length > 0) {
      regNo = stRes.rows[0].reg_no || regNo
      if (stRes.rows[0].route_name) {
        routeName = stRes.rows[0].route_name
      } else if (stRes.rows[0].start_location && stRes.rows[0].end_location) {
        routeName = `${stRes.rows[0].start_location} - ${stRes.rows[0].end_location}`
      }
    }
  } catch {
    // ignore if route table unavailable
  }

  const res = await pool.query(
    `SELECT *
     FROM student_transport_fees
     WHERE institution_id = $1 AND student_id = $2 AND session = $3
     ORDER BY sort_order ASC, month ASC`,
    [student.institution_id, student.id, session]
  )

  const allPaidFees = res.rows
    .filter((r) => r.status === 'PAID')
    .map((r) => ({
      id: r.id,
      month: r.month,
      monthLabel: r.month_label,
      title: `${r.month_label} Transport Fee`,
      status: 'PAID',
      amountPaid: Number(r.amount ?? 0),
      studentName: student.name,
      regNo,
      transactionId: r.transaction_id || '',
      paymentMode: r.payment_mode || 'Online',
      paidAt: r.paid_at || '',
    }))

  const allDueFees = res.rows
    .filter((r) => r.status !== 'PAID')
    .map((r) => ({
      id: r.id,
      month: r.month,
      monthLabel: r.month_label,
      title: `${r.month_label} Transportation Fee`,
      dueDate: r.due_date,
      amount: Number(r.amount ?? 0),
      status: 'DUE',
    }))

  const normMonth = (monthFilter || '').trim().toLowerCase()
  const matchMonth = (item: { month: string; monthLabel: string }) =>
    !normMonth ||
    normMonth === 'all' ||
    item.month.toLowerCase() === normMonth ||
    item.monthLabel.toLowerCase() === normMonth

  const paidFees = allPaidFees.filter(matchMonth)
  const dueFees = allDueFees.filter(matchMonth)
  const availableMonths = res.rows.map((r) => ({
    month: r.month,
    label: r.month_label,
    status: r.status === 'PAID' ? 'PAID' : 'DUE',
  }))

  return {
    success: true,
    session,
    selectedMonth: monthFilter && normMonth !== 'all' ? monthFilter : 'all',
    availableMonths,
    student: {
      id: student.id,
      studentId: student.id,
      name: student.name,
      regNo,
      classId: student.class_id,
      sectionId: student.section_id,
      institutionId: student.institution_id,
    },
    service: {
      serviceName: 'Bus Transport Service',
      routeName,
      paidMonths: allPaidFees.length,
      dueMonths: allDueFees.length,
      pendingCount: allDueFees.length,
    },
    paidFees,
    dueFees,
  }
}

/**
 * GET /api/student/transport-fee
 * Returns student's transport service overview, paid transport fee receipts, and due transport fee months.
 */
export async function GET(req: NextRequest) {
  try {
    await ensureStudentTransportFeeTable()

    const resolved = await resolveStudentFromRequest(req)
    if (!resolved.student) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    const { searchParams } = new URL(req.url)
    const nowYear = new Date().getFullYear()
    const defaultSession = `${nowYear}-${String((nowYear + 1) % 100).padStart(2, '0')}`
    const session = searchParams.get('session')?.trim() || defaultSession
    const month = searchParams.get('month')?.trim() || ''

    await seedDefaultTransportFees(student.institution_id, student.id, session)
    const payload = await buildTransportFeePayload(student, session, month)

    return NextResponse.json(payload)
  } catch (err: any) {
    console.error('GET /api/student/transport-fee error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to load transport fees' }, { status: 500 })
  }
}

/**
 * POST /api/student/transport-fee
 * Proceed To Pay: marks selected due transport fee IDs as PAID.
 */
export async function POST(req: NextRequest) {
  try {
    await ensureStudentTransportFeeTable()

    const body = await req.json().catch(() => ({}))
    const reqUrl = new URL(req.url)
    if (body.studentId && !reqUrl.searchParams.get('studentId')) {
      reqUrl.searchParams.set('studentId', String(body.studentId))
    }
    const syntheticReq = new NextRequest(reqUrl.toString(), { headers: req.headers })
    const resolved = await resolveStudentFromRequest(syntheticReq)
    if (!resolved.student) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    const nowYear = new Date().getFullYear()
    const defaultSession = `${nowYear}-${String((nowYear + 1) % 100).padStart(2, '0')}`
    const session = String(body.session || defaultSession).trim()
    const feeIds: string[] = Array.isArray(body.feeIds)
      ? body.feeIds.map((x: any) => String(x).trim()).filter(Boolean)
      : []

    if (feeIds.length === 0) {
      return NextResponse.json({ success: false, error: 'feeIds array is required' }, { status: 400 })
    }

    const paymentMode = String(body.paymentMode || 'Online').trim()
    const transactionId = String(body.transactionId || `TXN-${Date.now()}`).trim()
    const paidAt = new Date().toLocaleString('en-US', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })

    await pool.query(
      `UPDATE student_transport_fees
       SET status = 'PAID',
           transaction_id = $1,
           payment_mode = $2,
           paid_at = $3
       WHERE institution_id = $4
         AND student_id = $5
         AND session = $6
         AND id::text = ANY($7::text[])`,
      [transactionId, paymentMode, paidAt, student.institution_id, student.id, session, feeIds]
    )

    const payload = await buildTransportFeePayload(student, session)
    return NextResponse.json({
      ...payload,
      message: 'Transport fee payment recorded successfully',
      transactionId,
    })
  } catch (err: any) {
    console.error('POST /api/student/transport-fee error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to pay transport fee' }, { status: 500 })
  }
}
