import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const institutionId = String(body.institutionId || '').trim()
    const studentId = String(body.studentId || '').trim()
    const amount = Number(body.amount || 0)
    const paymentMode = body.paymentMode === 'offline_cash' ? 'offline_cash' : 'online_manual'

    if (!institutionId || !studentId || amount <= 0) {
      return NextResponse.json(
        { success: false, error: 'institutionId, studentId, and positive amount are required' },
        { status: 400 }
      )
    }

    const stuRes = await pool.query(
      `SELECT id, COALESCE(NULLIF(name, ''), TRIM(CONCAT(COALESCE(first_name, ''), ' ', COALESCE(last_name, '')))) as name
       FROM institute_students
       WHERE id = $1 AND institution_id = $2
       LIMIT 1`,
      [studentId, institutionId]
    )

    if (stuRes.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Student not found for this institution' },
        { status: 404 }
      )
    }

    const studentName = stuRes.rows[0].name
    const receiptNo = `REC-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`
    const feeType = Array.isArray(body.selectedHeads) && body.selectedHeads.length > 0
      ? body.selectedHeads.join(', ')
      : String(body.feeType || 'Class Tuition Fee')

    const bankName = paymentMode === 'offline_cash' ? 'Cash In Hand' : String(body.bankName || 'Online Manual')
    const bankAccountNo = paymentMode === 'offline_cash' ? 'N/A' : String(body.bankAccountNo || 'UPI')
    const notes = [
      paymentMode === 'offline_cash' ? 'Offline Cash' : 'Online Manual (UPI)',
      body.utrNo ? `UTR: ${body.utrNo}` : '',
      body.notes || '',
    ]
      .filter(Boolean)
      .join(' | ')

    const res = await pool.query(
      `INSERT INTO institute_cash_verification_queue (
        institution_id, student_name, receipt_no, fee_type, amount,
        bank_name, bank_account_no, notes, proof_attachments, status
      ) VALUES (
        $1, $2, $3, $4, $5,
        $6, $7, $8, $9::jsonb, 'Pending'
      )
      RETURNING
        id,
        institution_id as "institutionId",
        student_name as "studentName",
        receipt_no as "receiptNo",
        fee_type as "feeType",
        amount,
        bank_name as "bankName",
        status,
        created_at as "createdAt"`,
      [
        institutionId,
        studentName,
        receiptNo,
        feeType,
        amount,
        bankName,
        bankAccountNo,
        notes,
        JSON.stringify(Array.isArray(body.proofAttachments) ? body.proofAttachments : []),
      ]
    )

    return NextResponse.json(
      {
        success: true,
        message: 'Fee payment submitted for verification',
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
