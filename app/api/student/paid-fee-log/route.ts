import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { resolveStudentFromRequest } from '@/lib/student-homework'
import { ensureStudentPayFeeTables } from '@/lib/student-pay-fee'

function formatDateAndTime(raw: Date | string | null | undefined) {
  if (!raw) return { date: '', time: '', month: '' }
  const d = new Date(raw)
  if (Number.isNaN(d.getTime())) return { date: '', time: '', month: '' }
  const date = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/ /g, ' ')
  const time = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })
  const month = d.toLocaleDateString('en-US', { month: 'short' })
  return { date, time, month }
}

function inferPaymentType(paymentInfo: string) {
  const lower = (paymentInfo || '').toLowerCase()
  if (lower.includes('gateway')) return 'Payment Gateway'
  if (lower.includes('upi')) return 'Online UPI'
  if (lower.includes('bank') || lower.includes('net banking')) return 'Bank Transfer'
  if (lower.includes('card')) return 'Card'
  if (lower.includes('cash')) return 'Offline Cash'
  return 'Online UPI'
}

export async function GET(req: NextRequest) {
  try {
    const resolved = await resolveStudentFromRequest(req)
    if (!resolved.student) {
      return NextResponse.json({ success: false, error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    await ensureStudentPayFeeTables()

    const sp = req.nextUrl.searchParams
    const session = (sp.get('session') || '2026-27').trim()
    const feeTypeFilter = (sp.get('feeType') || '').trim().toLowerCase()
    const monthFilter = (sp.get('month') || '').trim().toLowerCase()

    // Ensure default fee structure items exist if empty
    const cntRes = await pool.query(
      `SELECT COUNT(*)::int AS cnt FROM student_fee_structure_items WHERE institution_id = $1 AND student_id = $2 AND session = $3`,
      [student.institution_id, student.id, session]
    )
    if ((cntRes.rows[0]?.cnt ?? 0) === 0) {
      await fetch(
        `${req.nextUrl.origin}/api/student/fee-structure?studentId=${encodeURIComponent(student.id)}&session=${encodeURIComponent(session)}`,
        { headers: req.headers.get('authorization') ? { authorization: req.headers.get('authorization')! } : {} }
      ).catch(() => {})
    }

    const [summaryRes, paidItemsRes, manualRes, gatewayRes] = await Promise.all([
      pool.query(
        `SELECT
           COALESCE(SUM(base_fee), 0)::float AS "totalFee",
           COALESCE(SUM(discount), 0)::float AS discount,
           COALESCE(SUM(paid_amount), 0)::float AS "totalPaid",
           COALESCE(SUM(due_balance), 0)::float AS "totalDue"
         FROM student_fee_structure_items
         WHERE institution_id = $1 AND student_id = $2 AND session = $3`,
        [student.institution_id, student.id, session]
      ),
      pool.query(
        `SELECT
           id::text AS id,
           title,
           category,
           month,
           due_date AS "dueDate",
           paid_amount::float AS amount,
           receipt_no AS "receiptNo",
           payment_info AS "paymentInfo",
           created_at AS "createdAt"
         FROM student_fee_structure_items
         WHERE institution_id = $1 AND student_id = $2 AND session = $3 AND UPPER(status) = 'PAID' AND paid_amount > 0
         ORDER BY month DESC, sort_order ASC`,
        [student.institution_id, student.id, session]
      ),
      pool.query(
        `SELECT
           p.id::text AS id,
           p.receipt_no AS "receiptNo",
           p.payment_channel AS "paymentChannel",
           p.fee_summary AS "feeSummary",
           p.paid_amount::float AS amount,
           COALESCE(NULLIF(q.status, ''), p.status) AS "rawStatus",
           p.created_at AS "createdAt"
         FROM student_manual_fee_payments p
         LEFT JOIN institute_cash_verification_queue q ON q.id::text = p.verification_queue_id
         WHERE p.institution_id = $1 AND p.student_id = $2 AND p.session = $3
         ORDER BY p.created_at DESC`,
        [student.institution_id, student.id, session]
      ),
      pool.query(
        `SELECT
           id::text AS id,
           order_id AS "orderId",
           transaction_id AS "transactionId",
           receipt_no AS "receiptNo",
           fee_summary AS "feeSummary",
           amount::float AS amount,
           paid_at AS "paidAt",
           created_at AS "createdAt"
         FROM student_gateway_orders
         WHERE institution_id = $1 AND student_id = $2 AND session = $3 AND status = 'PAID'
         ORDER BY paid_at DESC NULLS LAST`,
        [student.institution_id, student.id, session]
      ),
    ])

    const transactions: Array<{
      id: string
      title: string
      feeType: string
      amount: number
      status: string
      transactionId: string
      paymentType: string
      date: string
      time: string
      month: string
      receiptNo: string
    }> = []

    // 1. Gateway instant payments
    for (const g of gatewayRes.rows) {
      const dt = formatDateAndTime(g.paidAt || g.createdAt)
      transactions.push({
        id: g.id,
        title: g.feeSummary || 'Class Fee',
        feeType: g.feeSummary || 'Class Fee',
        amount: Number(g.amount || 0),
        status: 'Paid',
        transactionId: g.transactionId || g.orderId,
        paymentType: 'Payment Gateway',
        date: dt.date,
        time: dt.time,
        month: dt.month,
        receiptNo: g.receiptNo || '',
      })
    }

    // 2. Manual online submissions (Pending -> Under Verification, Verified & Deposited -> Paid)
    for (const m of manualRes.rows) {
      const dt = formatDateAndTime(m.createdAt)
      const lowerStatus = String(m.rawStatus || '').toLowerCase()
      const displayStatus = lowerStatus.includes('verified')
        ? 'Paid'
        : lowerStatus.includes('rejected')
          ? 'Rejected'
          : 'Under Verification'

      const paymentType =
        m.paymentChannel === 'BANK_ACCOUNT'
          ? 'Bank Transfer'
          : m.paymentChannel === 'QR'
            ? 'QR Code'
            : 'Online UPI'

      transactions.push({
        id: m.id,
        title: m.feeSummary || 'Fee Payment',
        feeType: m.feeSummary || 'Fee Payment',
        amount: Number(m.amount || 0),
        status: displayStatus,
        transactionId: m.receiptNo,
        paymentType,
        date: dt.date,
        time: dt.time,
        month: dt.month,
        receiptNo: m.receiptNo,
      })
    }

    // 3. Existing paid fee structure items (excluding duplicates already represented by gateway receiptNo)
    const gatewayReceipts = new Set(gatewayRes.rows.map(g => g.receiptNo).filter(Boolean))
    for (const item of paidItemsRes.rows) {
      if (item.receiptNo && gatewayReceipts.has(item.receiptNo)) continue
      const dt = formatDateAndTime(item.createdAt)
      const monthName = item.month && /^\d{4}-\d{2}$/.test(item.month)
        ? new Date(Date.UTC(Number(item.month.slice(0, 4)), Number(item.month.slice(5, 7)) - 1, 1)).toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })
        : dt.month

      transactions.push({
        id: item.id,
        title: item.title,
        feeType: item.title,
        amount: Number(item.amount || 0),
        status: 'Paid',
        transactionId: item.receiptNo || `TXN-${item.id.slice(0, 7).toUpperCase()}`,
        paymentType: inferPaymentType(item.paymentInfo),
        date: item.dueDate || dt.date,
        time: dt.time || '10:30 AM',
        month: monthName,
        receiptNo: item.receiptNo || '',
      })
    }

    const availableFeeTypes = Array.from(new Set(transactions.map(t => t.feeType).filter(Boolean)))
    const availableMonths = Array.from(new Set(transactions.map(t => t.month).filter(Boolean)))

    const filtered = transactions.filter(t => {
      if (feeTypeFilter && feeTypeFilter !== 'all' && !t.feeType.toLowerCase().includes(feeTypeFilter)) {
        return false
      }
      if (monthFilter && monthFilter !== 'all' && t.month.toLowerCase() !== monthFilter) {
        return false
      }
      return true
    })

    const s = summaryRes.rows[0] || { totalFee: 0, discount: 0, totalPaid: 0, totalDue: 0 }

    return NextResponse.json({
      success: true,
      session,
      sessions: ['2025-26', '2026-27'],
      student: {
        id: student.id,
        studentId: student.id,
        name: student.name,
      },
      summary: {
        totalFee: Number(s.totalFee || 0),
        discount: Number(s.discount || 0),
        totalPaid: Number(s.totalPaid || 0),
        totalDue: Number(s.totalDue || 0),
      },
      filters: {
        feeTypes: availableFeeTypes,
        months: availableMonths,
      },
      count: filtered.length,
      data: filtered,
    })
  } catch (err: any) {
    console.error('GET /api/student/paid-fee-log error:', err)
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to load paid fee log' },
      { status: 500 }
    )
  }
}
