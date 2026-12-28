import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { resolveStudentFromRequest } from '@/lib/student-homework'
import { ensureStudentPayFeeTables, getInstituteManualBankAccounts } from '@/lib/student-pay-fee'

interface PaymentEntryInput {
  amount: number
  screenshotUrl: string
  fileName: string
  utrNo: string
  notes: string
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const studentReq = !req.nextUrl.searchParams.get('studentId') && body.studentId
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
    const paymentChannel = String(body.paymentChannel || body.paymentMethod || 'UPI').trim().toUpperCase()
    const selectedItemIds: string[] = Array.isArray(body.selectedItemIds)
      ? body.selectedItemIds.map((id: unknown) => String(id).trim()).filter(Boolean)
      : []

    // Support either `payments: [{ amount, screenshotUrl, ... }]` or single-entry `{ amount, screenshotUrl }`
    const rawPayments: any[] = Array.isArray(body.payments) && body.payments.length > 0
      ? body.payments
      : (body.amount !== undefined
          ? [
              {
                amount: body.amount,
                screenshotUrl: body.screenshotUrl || body.fileUrl || body.dataUrl || '',
                fileName: body.fileName || '',
                utrNo: body.utrNo || body.transactionId || '',
                notes: body.notes || '',
              },
            ]
          : [])

    if (rawPayments.length === 0) {
      return NextResponse.json(
        { success: false, error: 'At least one payment entry (payments[]) with amount and screenshotUrl is required' },
        { status: 400 }
      )
    }

    const normalizedPayments: PaymentEntryInput[] = []
    for (let i = 0; i < rawPayments.length; i++) {
      const p = rawPayments[i]
      const amt = Number(p.amount || 0)
      const screenshotUrl = String(p.screenshotUrl || p.fileUrl || p.dataUrl || '').trim()
      if (!Number.isFinite(amt) || amt <= 0) {
        return NextResponse.json(
          { success: false, error: `Payment entry #${i + 1} must have a positive amount` },
          { status: 400 }
        )
      }
      if (!screenshotUrl) {
        return NextResponse.json(
          { success: false, error: `Payment entry #${i + 1} requires screenshotUrl (upload via /api/student/file/upload first)` },
          { status: 400 }
        )
      }
      normalizedPayments.push({
        amount: amt,
        screenshotUrl,
        fileName: String(p.fileName || `Payment_Proof_${i + 1}`).trim(),
        utrNo: String(p.utrNo || p.transactionId || '').trim(),
        notes: String(p.notes || '').trim(),
      })
    }

    const paidAmount = normalizedPayments.reduce((sum, p) => sum + p.amount, 0)

    // Compute totalDueAmount from selectedItemIds if provided, or body.totalDueAmount, or all due items
    let totalDueAmount = Number(body.totalDueAmount || 0)
    let feeSummary = String(body.feeSummary || body.feeType || '').trim()

    if (selectedItemIds.length > 0) {
      const itemRes = await pool.query(
        `SELECT title, month, due_balance::float AS "dueBalance"
         FROM student_fee_structure_items
         WHERE institution_id = $1 AND student_id = $2 AND id::text = ANY($3::text[])`,
        [student.institution_id, student.id, selectedItemIds]
      )
      if (itemRes.rows.length > 0) {
        if (totalDueAmount <= 0) {
          totalDueAmount = itemRes.rows.reduce((s, r) => s + Number(r.dueBalance || 0), 0)
        }
        if (!feeSummary) {
          feeSummary = itemRes.rows
            .map(r => (r.month ? `${r.title} (${r.month})` : r.title))
            .slice(0, 5)
            .join(', ')
        }
      }
    }

    if (totalDueAmount <= 0) {
      const dueRes = await pool.query(
        `SELECT COALESCE(SUM(due_balance), 0)::float AS total
         FROM student_fee_structure_items
         WHERE institution_id = $1 AND student_id = $2 AND session = $3 AND UPPER(COALESCE(status, 'DUE')) <> 'PAID'`,
        [student.institution_id, student.id, session]
      )
      totalDueAmount = Number(dueRes.rows[0]?.total || paidAmount)
    }

    if (!feeSummary) {
      feeSummary = 'Student Fee (Online Manual)'
    }

    const remainingDue = Math.max(0, totalDueAmount - paidAmount)

    const bankAccounts = await getInstituteManualBankAccounts(student.institution_id)
    const matchedBank =
      (body.bankAccountId ? bankAccounts.find(b => b.id === String(body.bankAccountId)) : null) ||
      bankAccounts[0]

    const bankName = String(body.bankName || matchedBank.bankName || 'State Bank of India').trim()
    const bankAccountNo = String(body.bankAccountNo || matchedBank.accountNo || 'UPI').trim()
    const upiId = String(body.upiId || matchedBank.upiId || '').trim()
    const receiptNo = `MAN-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`

    // Push into institute_cash_verification_queue so institute/teacher verifier sees it immediately
    let verificationQueueId = ''
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS institute_cash_verification_queue (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          institution_id VARCHAR(255) NOT NULL DEFAULT 'default-inst',
          receiver_id VARCHAR(255),
          receiver_name VARCHAR(255) NOT NULL,
          receiver_role VARCHAR(100),
          student_name VARCHAR(255) NOT NULL,
          student_id VARCHAR(100),
          receipt_no VARCHAR(100) NOT NULL,
          fee_type VARCHAR(100) DEFAULT 'Monthly Fee',
          amount NUMERIC NOT NULL,
          bank_name VARCHAR(255) NOT NULL,
          bank_account_no VARCHAR(100),
          collection_date TIMESTAMPTZ DEFAULT NOW(),
          status VARCHAR(50) DEFAULT 'Pending',
          verified_at TIMESTAMPTZ,
          verified_by VARCHAR(255),
          deposit_ref VARCHAR(100),
          notes TEXT,
          verified_amount NUMERIC,
          proof_attachments TEXT,
          created_at TIMESTAMPTZ DEFAULT NOW()
        );
      `)

      const queueNotes = [
        `Student Online Manual (${paymentChannel})`,
        ...normalizedPayments.map(p => p.utrNo).filter(Boolean).map(u => `UTR: ${u}`),
        body.remarks ? String(body.remarks).trim() : '',
      ]
        .filter(Boolean)
        .join(' | ')

      const attachmentsPayload = normalizedPayments.map((p, idx) => ({
        name: p.fileName || `Screenshot #${idx + 1}`,
        amount: p.amount,
        url: p.screenshotUrl,
        utrNo: p.utrNo || undefined,
      }))

      const qRes = await pool.query(
        `INSERT INTO institute_cash_verification_queue (
          institution_id, receiver_id, receiver_name, receiver_role,
          student_name, student_id, receipt_no, fee_type, amount,
          bank_name, bank_account_no, notes, proof_attachments, status
        ) VALUES (
          $1, $2, $3, $4,
          $5, $6, $7, $8, $9,
          $10, $11, $12, $13, 'Pending'
        )
        RETURNING id::text AS id`,
        [
          student.institution_id,
          student.id,
          'Student Online Manual',
          'Student',
          student.name,
          student.id,
          receiptNo,
          feeSummary.slice(0, 100),
          paidAmount,
          bankName,
          bankAccountNo,
          queueNotes,
          JSON.stringify(attachmentsPayload),
        ]
      )
      verificationQueueId = qRes.rows[0]?.id || ''
    } catch (qErr) {
      console.error('Warning: failed inserting into institute_cash_verification_queue:', qErr)
    }

    const insRes = await pool.query(
      `INSERT INTO student_manual_fee_payments (
        institution_id, student_id, session, receipt_no, verification_queue_id,
        payment_channel, bank_account_id, bank_name, bank_account_no, upi_id,
        selected_item_ids, fee_summary, total_due_amount, paid_amount, remaining_due,
        payments, status, remarks
      ) VALUES (
        $1, $2, $3, $4, $5,
        $6, $7, $8, $9, $10,
        $11::jsonb, $12, $13, $14, $15,
        $16::jsonb, 'Pending Verification', $17
      )
      RETURNING
        id::text AS id,
        receipt_no AS "receiptNo",
        verification_queue_id AS "verificationQueueId",
        payment_channel AS "paymentChannel",
        bank_name AS "bankName",
        bank_account_no AS "bankAccountNo",
        upi_id AS "upiId",
        selected_item_ids AS "selectedItemIds",
        fee_summary AS "feeSummary",
        total_due_amount::float AS "totalDueAmount",
        paid_amount::float AS "paidAmount",
        remaining_due::float AS "remainingDue",
        payments,
        status,
        remarks,
        created_at AS "createdAt"`,
      [
        student.institution_id,
        student.id,
        session,
        receiptNo,
        verificationQueueId,
        paymentChannel,
        matchedBank.id || '',
        bankName,
        bankAccountNo,
        upiId,
        JSON.stringify(selectedItemIds),
        feeSummary,
        totalDueAmount,
        paidAmount,
        remainingDue,
        JSON.stringify(normalizedPayments),
        String(body.remarks || '').trim(),
      ]
    )

    return NextResponse.json(
      {
        success: true,
        message: 'Manual payment screenshot(s) submitted for verification',
        data: insRes.rows[0],
      },
      { status: 201 }
    )
  } catch (err: any) {
    console.error('POST /api/student/pay-fee/manual-submit error:', err)
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to submit manual payment' },
      { status: 500 }
    )
  }
}
