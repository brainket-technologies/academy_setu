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

    const session = String(body.session || '2026-27').trim()
    const gateway = String(body.gateway || 'TEST_GATEWAY').trim().toUpperCase()
    const selectedItemIds: string[] = Array.isArray(body.selectedItemIds)
      ? body.selectedItemIds.map((id: unknown) => String(id).trim()).filter(Boolean)
      : []

    let amount = Number(body.amount || 0)
    let feeSummary = String(body.feeSummary || body.feeType || '').trim()

    if (selectedItemIds.length > 0) {
      const itemRes = await pool.query(
        `SELECT title, month, due_balance::float AS "dueBalance"
         FROM student_fee_structure_items
         WHERE institution_id = $1 AND student_id = $2 AND id::text = ANY($3::text[]) AND UPPER(COALESCE(status, 'DUE')) <> 'PAID'`,
        [student.institution_id, student.id, selectedItemIds]
      )
      if (itemRes.rows.length > 0) {
        if (amount <= 0) {
          amount = itemRes.rows.reduce((s, r) => s + Number(r.dueBalance || 0), 0)
        }
        if (!feeSummary) {
          feeSummary = itemRes.rows
            .map(r => (r.month ? `${r.title} (${r.month})` : r.title))
            .slice(0, 5)
            .join(', ')
        }
      }
    }

    if (amount <= 0) {
      return NextResponse.json(
        { success: false, error: 'Positive amount or valid due selectedItemIds is required' },
        { status: 400 }
      )
    }

    if (!feeSummary) feeSummary = 'Student Fee Payment'

    const orderId = `ORD-TEST-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`

    const res = await pool.query(
      `INSERT INTO student_gateway_orders (
         institution_id, student_id, session, order_id, gateway,
         selected_item_ids, fee_summary, amount, currency, status, test_mode
       ) VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, 'INR', 'CREATED', TRUE)
       RETURNING
         id::text AS id,
         order_id AS "orderId",
         gateway,
         amount::float AS amount,
         currency,
         fee_summary AS "feeSummary",
         selected_item_ids AS "selectedItemIds",
         status,
         test_mode AS "testMode",
         created_at AS "createdAt"`,
      [
        student.institution_id,
        student.id,
        session,
        orderId,
        gateway,
        JSON.stringify(selectedItemIds),
        feeSummary,
        amount,
      ]
    )

    const order = res.rows[0]

    return NextResponse.json(
      {
        success: true,
        message: 'Test payment gateway order initiated',
        data: {
          ...order,
          keyId: 'rzp_test_academysetu',
          amountInPaise: Math.round(amount * 100),
          prefill: {
            name: student.name,
            email: student.email || '',
            contact: student.contact || '',
          },
          verifyEndpoint: '/api/student/pay-fee/gateway/verify',
        },
      },
      { status: 201 }
    )
  } catch (err: any) {
    console.error('POST /api/student/pay-fee/gateway/initiate error:', err)
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to initiate gateway order' },
      { status: 500 }
    )
  }
}
