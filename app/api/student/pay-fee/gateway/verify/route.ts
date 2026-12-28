import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { resolveStudentFromRequest } from '@/lib/student-homework'
import { ensureStudentPayFeeTables } from '@/lib/student-pay-fee'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const studentReq =
      !req.nextUrl.searchParams.get('studentId') && body.studentId
        ? new NextRequest(
            `${req.nextUrl.origin}${req.nextUrl.pathname}?studentId=${encodeURIComponent(String(body.studentId))}`,
            { headers: req.headers }
          )
        : req

    const resolved = await resolveStudentFromRequest(studentReq)
    if (!resolved.student) {
      return NextResponse.json({ success: false, error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    await ensureStudentPayFeeTables()

    const orderId = String(body.orderId || '').trim()
    if (!orderId) {
      return NextResponse.json(
        { success: false, error: 'orderId is required' },
        { status: 400 }
      )
    }

    const orderRes = await pool.query(
      `SELECT * FROM student_gateway_orders WHERE order_id = $1 AND institution_id = $2 AND student_id = $3 LIMIT 1`,
      [orderId, student.institution_id, student.id]
    )

    if (orderRes.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Gateway order not found for this student' },
        { status: 404 }
      )
    }

    const order = orderRes.rows[0]
    const reqStatus = String(body.status || 'SUCCESS').trim().toUpperCase()

    if (reqStatus === 'FAILED') {
      await pool.query(
        `UPDATE student_gateway_orders SET status = 'FAILED' WHERE id = $1`,
        [order.id]
      )
      return NextResponse.json(
        {
          success: false,
          message: 'Payment failed in test gateway',
          data: { orderId, status: 'FAILED' },
        },
        { status: 400 }
      )
    }

    if (order.status === 'PAID') {
      return NextResponse.json({
        success: true,
        message: 'Payment already verified',
        data: {
          orderId: order.order_id,
          paymentId: order.payment_id,
          transactionId: order.transaction_id,
          receiptNo: order.receipt_no,
          amount: Number(order.amount),
          status: 'Paid',
          paidAt: order.paid_at,
        },
      })
    }

    const paymentId = String(body.paymentId || `PAY-TEST-${Date.now()}`).trim()
    const transactionId = `TXN-${Math.floor(1000000 + Math.random() * 9000000)}`
    const receiptNo = `REC-GW-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`

    const updRes = await pool.query(
      `UPDATE student_gateway_orders
       SET status = 'PAID', payment_id = $1, transaction_id = $2, receipt_no = $3, paid_at = NOW()
       WHERE id = $4
       RETURNING
         order_id AS "orderId",
         payment_id AS "paymentId",
         transaction_id AS "transactionId",
         receipt_no AS "receiptNo",
         amount::float AS amount,
         fee_summary AS "feeSummary",
         selected_item_ids AS "selectedItemIds",
         status,
         test_mode AS "testMode",
         paid_at AS "paidAt"`,
      [paymentId, transactionId, receiptNo, order.id]
    )

    // Mark selected fee items as PAID in student_fee_structure_items
    const itemIds: string[] = Array.isArray(order.selected_item_ids) ? order.selected_item_ids : []
    if (itemIds.length > 0) {
      await pool.query(
        `UPDATE student_fee_structure_items
         SET
           paid_amount = net_payable,
           due_balance = 0,
           status = 'PAID',
           receipt_no = $1,
           payment_info = $2
         WHERE institution_id = $3 AND student_id = $4 AND id::text = ANY($5::text[])`,
        [
          receiptNo,
          `Paid via Payment Gateway (Test) | ${transactionId}`,
          student.institution_id,
          student.id,
          itemIds,
        ]
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Payment verified successfully (Test Gateway)',
      data: {
        ...updRes.rows[0],
        status: 'Paid',
        paymentType: 'Payment Gateway',
      },
    })
  } catch (err: any) {
    console.error('POST /api/student/pay-fee/gateway/verify error:', err)
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to verify gateway payment' },
      { status: 500 }
    )
  }
}
