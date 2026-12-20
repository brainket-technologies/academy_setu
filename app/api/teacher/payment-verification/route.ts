import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'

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

  if (teacherId && !institutionId) {
    const tRes = await pool.query(
      `SELECT institution_id, name FROM institute_teachers WHERE id = $1 LIMIT 1`,
      [teacherId]
    )
    if (tRes.rows.length > 0) {
      institutionId = tRes.rows[0].institution_id
      teacherName = tRes.rows[0].name || teacherName
    }
  }

  return { teacherId, institutionId, teacherName }
}

export async function GET(req: NextRequest) {
  try {
    const { teacherId, institutionId } = await resolveTeacher(req)
    if (!teacherId || !institutionId) {
      return NextResponse.json(
        { success: false, error: 'Teacher Bearer token (or teacherId & institutionId) is required' },
        { status: 400 }
      )
    }

    const [cashRecRes, verifierRes] = await Promise.all([
      pool.query(
        `SELECT id, name, role, fee_type as "feeType", status
         FROM institute_cash_receivers
         WHERE institution_id = $1 AND (employee_id = $2::text OR id::text = $2::text) AND status = 'Active'
         LIMIT 1`,
        [institutionId, teacherId]
      ).catch(() => ({ rows: [] as any[] })),
      pool.query(
        `SELECT id, name, role, assigned_bank_name as "assignedBankName", assigned_account_no as "assignedAccountNo", status
         FROM institute_verifiers
         WHERE institution_id = $1 AND (employee_id = $2::text OR id::text = $2::text) AND status = 'Active'
         LIMIT 1`,
        [institutionId, teacherId]
      ).catch(() => ({ rows: [] as any[] })),
    ])

    const isCashReceiver = cashRecRes.rows.length > 0
    const isBankVerifier = verifierRes.rows.length > 0
    const assignedBankName = verifierRes.rows[0]?.assignedBankName || ''

    const queueRes = await pool.query(
      `SELECT
        id,
        student_name as "studentName",
        receipt_no as "receiptNo",
        fee_type as "feeType",
        amount::float as amount,
        bank_name as "bankName",
        bank_account_no as "bankAccountNo",
        notes,
        proof_attachments as "proofAttachments",
        status,
        deposit_ref as "depositRef",
        verified_by as "verifiedBy",
        verified_at as "verifiedAt",
        created_at as "createdAt"
       FROM institute_cash_verification_queue
       WHERE institution_id = $1
       ORDER BY created_at DESC`,
      [institutionId]
    )

    const cashQueue = queueRes.rows.filter(
      r => String(r.bankName || '').toLowerCase() === 'cash in hand'
    )
    const onlineManualQueue = queueRes.rows.filter(r => {
      const isCash = String(r.bankName || '').toLowerCase() === 'cash in hand'
      if (isCash) return false
      if (!assignedBankName) return true
      return String(r.bankName || '').toLowerCase() === assignedBankName.toLowerCase()
    })

    const pendingAmount = queueRes.rows
      .filter(r => r.status === 'Pending')
      .reduce((s, r) => s + Number(r.amount || 0), 0)
    const verifiedAmount = queueRes.rows
      .filter(r => r.status === 'Verified & Deposited')
      .reduce((s, r) => s + Number(r.amount || 0), 0)

    return NextResponse.json({
      success: true,
      permissions: {
        isCashReceiver,
        isBankVerifier,
        assignedBankName: assignedBankName || null,
      },
      summary: {
        availableAmount: pendingAmount,
        verifiedAmount,
        totalAmount: pendingAmount + verifiedAmount,
      },
      onlineManualQueue,
      cashQueue,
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
    const body = await req.json()
    const { teacherId, institutionId, teacherName } = await resolveTeacher(
      req,
      body.teacherId,
      body.institutionId
    )
    const queueId = String(body.id || body.queueId || '').trim()

    if (!institutionId || !queueId) {
      return NextResponse.json(
        { success: false, error: 'institutionId and queueId (id) are required' },
        { status: 400 }
      )
    }

    const res = await pool.query(
      `UPDATE institute_cash_verification_queue
       SET
         status = 'Verified & Deposited',
         deposit_ref = COALESCE($1, deposit_ref),
         verified_by = COALESCE($2, verified_by),
         verified_amount = COALESCE($3, amount),
         notes = CASE WHEN COALESCE($4, '') <> '' THEN $4 ELSE notes END,
         verified_at = NOW()
       WHERE id = $5 AND institution_id = $6
       RETURNING
         id,
         student_name as "studentName",
         receipt_no as "receiptNo",
         amount::float as amount,
         status,
         deposit_ref as "depositRef",
         verified_by as "verifiedBy",
         verified_at as "verifiedAt"`,
      [
        body.utrOrSlipNo || body.depositRef || null,
        body.verifiedBy || teacherName || teacherId || 'Teacher Verifier',
        body.verifiedAmount ? Number(body.verifiedAmount) : null,
        body.notes || null,
        queueId,
        institutionId,
      ]
    )

    if (res.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Verification record not found for this institution' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Payment verified successfully',
      data: res.rows[0],
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
