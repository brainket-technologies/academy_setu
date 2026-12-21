import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const institutionId = String(body.institutionId || '').trim()
    const studentId = String(body.studentId || '').trim()
    const paymentMode = body.paymentMode === 'offline_cash' ? 'offline_cash' : 'online_manual'

    const splitEntries = Array.isArray(body.splitEntries) ? body.splitEntries : []
    const splitSum = splitEntries.reduce((s: number, e: any) => s + Number(e.amount || 0), 0)
    const amount = Number(body.amount || splitSum || 0)

    if (!institutionId || !studentId || amount <= 0) {
      return NextResponse.json(
        { success: false, error: 'institutionId, studentId, and positive amount are required' },
        { status: 400 }
      )
    }

    const stuRes = await pool.query(
      `SELECT id, COALESCE(NULLIF(name, ''), TRIM(CONCAT(COALESCE(first_name, ''), ' ', COALESCE(last_name, '')))) as name
       FROM institute_students
       WHERE id::text = $1 AND institution_id::text = $2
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
    const receiverName = String(body.receiverName || '').trim()
    const receiverId = body.receiverId ? String(body.receiverId).trim() : null

    const notes = [
      paymentMode === 'offline_cash'
        ? `Offline Cash${receiverName ? ` (Receiver: ${receiverName})` : ''}`
        : 'Online Manual (UPI)',
      body.utrNo ? `UTR: ${body.utrNo}` : '',
      body.remark || body.notes || '',
    ]
      .filter(Boolean)
      .join(' | ')

    const attachments = splitEntries.length > 0
      ? splitEntries.map((e: any, idx: number) => ({
          name: e.fileName || `Proof #${idx + 1}`,
          amount: Number(e.amount || 0),
          dataUrl: e.dataUrl || e.fileData || '',
        }))
      : (Array.isArray(body.proofAttachments) ? body.proofAttachments : [])

    await pool.query(`
      ALTER TABLE institute_cash_verification_queue ADD COLUMN IF NOT EXISTS collector_id VARCHAR(255);
      ALTER TABLE institute_cash_verification_queue ADD COLUMN IF NOT EXISTS collector_name VARCHAR(255);
      ALTER TABLE institute_cash_verification_queue ADD COLUMN IF NOT EXISTS proof_attachments JSONB DEFAULT '[]'::jsonb;
    `).catch(() => {})

    const res = await pool.query(
      `INSERT INTO institute_cash_verification_queue (
        institution_id, student_name, receipt_no, fee_type, amount,
        bank_name, bank_account_no, collector_id, collector_name,
        notes, proof_attachments, status
      ) VALUES (
        $1, $2, $3, $4, $5,
        $6, $7, $8, $9,
        $10, $11::jsonb, 'Pending'
      )
      RETURNING
        id,
        institution_id as "institutionId",
        student_name as "studentName",
        receipt_no as "receiptNo",
        fee_type as "feeType",
        amount::float as amount,
        bank_name as "bankName",
        bank_account_no as "bankAccountNo",
        collector_id as "receiverId",
        collector_name as "receiverName",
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
        receiverId,
        receiverName || null,
        notes,
        JSON.stringify(attachments),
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
