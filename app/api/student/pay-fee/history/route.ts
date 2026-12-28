import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { resolveStudentFromRequest } from '@/lib/student-homework'
import { ensureStudentPayFeeTables } from '@/lib/student-pay-fee'

export async function GET(req: NextRequest) {
  try {
    const resolved = await resolveStudentFromRequest(req)
    if (!resolved.student) {
      return NextResponse.json({ success: false, error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    await ensureStudentPayFeeTables()

    const statusFilter = (req.nextUrl.searchParams.get('status') || '').trim().toLowerCase()

    const res = await pool.query(
      `SELECT
         p.id::text AS id,
         p.receipt_no AS "receiptNo",
         p.verification_queue_id AS "verificationQueueId",
         p.session,
         p.payment_channel AS "paymentChannel",
         p.bank_name AS "bankName",
         p.bank_account_no AS "bankAccountNo",
         p.upi_id AS "upiId",
         p.selected_item_ids AS "selectedItemIds",
         p.fee_summary AS "feeSummary",
         p.total_due_amount::float AS "totalDueAmount",
         p.paid_amount::float AS "paidAmount",
         p.remaining_due::float AS "remainingDue",
         p.payments,
         COALESCE(NULLIF(q.status, ''), p.status) AS status,
         q.verified_by AS "verifiedBy",
         q.verified_at AS "verifiedAt",
         q.deposit_ref AS "depositRef",
         p.remarks,
         p.created_at AS "createdAt"
       FROM student_manual_fee_payments p
       LEFT JOIN institute_cash_verification_queue q
         ON q.id::text = p.verification_queue_id
       WHERE p.institution_id = $1 AND p.student_id = $2
       ORDER BY p.created_at DESC`,
      [student.institution_id, student.id]
    )

    const allRows = res.rows
    const filtered = statusFilter && statusFilter !== 'all'
      ? allRows.filter(r => String(r.status || '').toLowerCase().includes(statusFilter))
      : allRows

    const pendingCount = allRows.filter(r => String(r.status || '').toLowerCase().includes('pending')).length
    const verifiedCount = allRows.filter(r => String(r.status || '').toLowerCase().includes('verified')).length
    const rejectedCount = allRows.filter(r => String(r.status || '').toLowerCase().includes('rejected')).length
    const totalPaidAmount = allRows.reduce((s, r) => s + Number(r.paidAmount || 0), 0)

    return NextResponse.json({
      success: true,
      student: {
        id: student.id,
        studentId: student.id,
        name: student.name,
      },
      summary: {
        totalSubmitted: allRows.length,
        pendingCount,
        verifiedCount,
        rejectedCount,
        totalPaidAmount,
      },
      count: filtered.length,
      data: filtered,
    })
  } catch (err: any) {
    console.error('GET /api/student/pay-fee/history error:', err)
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to load manual payment history' },
      { status: 500 }
    )
  }
}
