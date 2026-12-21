import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ studentId: string }> }
) {
  try {
    const { studentId } = await context.params
    const institutionId = (req.nextUrl.searchParams.get('institutionId') || '').trim()

    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId query param is required' },
        { status: 400 }
      )
    }

    const stuRes = await pool.query(
      `SELECT
        id,
        institution_id as "institutionId",
        admission_no as "admissionNo",
        roll_no as "rollNo",
        COALESCE(NULLIF(name, ''), TRIM(CONCAT(COALESCE(first_name, ''), ' ', COALESCE(last_name, '')))) as name,
        COALESCE(class_name, '') as "className",
        COALESCE(section_name, '') as "sectionName",
        COALESCE(contact, '') as contact,
        COALESCE(fees_status, 'Pending') as "feesStatus",
        COALESCE(fee, 0) as fee,
        avatar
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

    const student = stuRes.rows[0]
    const baseFee = Number(student.fee || 0)
    const totalDue = String(student.feesStatus).toLowerCase() === 'paid' ? 0 : baseFee

    const [banksRes, verifiersRes, receiversRes] = await Promise.all([
      pool.query(
        `SELECT id, bank_name as "bankName", account_no as "accountNo", ifsc_code as "ifscCode", holder_name as "holderName", upi_id as "upiId"
         FROM institute_bank_accounts
         WHERE institution_id::text = $1
         ORDER BY created_at ASC`,
        [institutionId]
      ).catch(() => ({ rows: [] as any[] })),
      pool.query(
        `SELECT id, name as "verifierName", role, assigned_bank_name as "bankName", assigned_account_no as "accountNo", status
         FROM institute_verifiers
         WHERE institution_id::text = $1 AND status = 'Active'
         ORDER BY created_at ASC`,
        [institutionId]
      ).catch(() => ({ rows: [] as any[] })),
      pool.query(
        `SELECT id, name, role, fee_type as "feeType", status
         FROM institute_cash_receivers
         WHERE institution_id::text = $1 AND status = 'Active'
         ORDER BY created_at ASC`,
        [institutionId]
      ).catch(() => ({ rows: [] as any[] })),
    ])

    // Merge bank accounts with assigned verifiers
    const onlineManualBanks = banksRes.rows.map((b: any) => {
      const verifier = verifiersRes.rows.find(
        (v: any) => String(v.bankName || '').toLowerCase() === String(b.bankName || '').toLowerCase()
      )
      return {
        ...b,
        verifierId: verifier?.id || null,
        verifierName: verifier?.verifierName || null,
      }
    })

    // Include any verifier bank not in institute_bank_accounts
    for (const v of verifiersRes.rows) {
      const exists = onlineManualBanks.some(
        (b: any) => String(b.bankName || '').toLowerCase() === String(v.bankName || '').toLowerCase()
      )
      if (!exists && v.bankName) {
        onlineManualBanks.push({
          id: v.id,
          bankName: v.bankName,
          accountNo: v.accountNo || '',
          ifscCode: '',
          holderName: v.verifierName || '',
          upiId: '',
          verifierId: v.id,
          verifierName: v.verifierName,
        })
      }
    }

    const months = [
      {
        month: 'Current Month',
        dueDate: new Date().toISOString().split('T')[0],
        totalDue,
        heads: [
          { name: 'Class Fee', amount: baseFee },
        ],
      },
    ]

    return NextResponse.json({
      success: true,
      student,
      totalDue,
      months,
      onlineManualBanks,
      cashReceivers: receiversRes.rows,
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
