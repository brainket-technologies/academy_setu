import { NextRequest, NextResponse } from 'next/server'
import { resolveStudentFromRequest } from '@/lib/student-homework'
import { buildUpiPayload, getInstituteManualBankAccounts } from '@/lib/student-pay-fee'

export async function GET(req: NextRequest) {
  try {
    const resolved = await resolveStudentFromRequest(req)
    if (!resolved.student) {
      return NextResponse.json({ success: false, error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    const amount = Number(req.nextUrl.searchParams.get('amount') || 0)
    const bankAccountId = (req.nextUrl.searchParams.get('bankAccountId') || '').trim()

    const bankAccounts = await getInstituteManualBankAccounts(student.institution_id)
    const selectedBank =
      (bankAccountId ? bankAccounts.find(b => b.id === bankAccountId) : null) || bankAccounts[0]

    const { upiUri, qrImageUrl } = buildUpiPayload(
      selectedBank.upiId,
      selectedBank.accountHolderName,
      amount > 0 ? amount : 0,
      `Fee Payment - ${student.name}`
    )

    return NextResponse.json({
      success: true,
      student: {
        id: student.id,
        studentId: student.id,
        name: student.name,
        institutionId: student.institution_id,
      },
      amount: amount > 0 ? amount : 0,
      selectedBank,
      bankAccounts,
      qrCode: {
        upiId: selectedBank.upiId,
        payeeName: selectedBank.accountHolderName,
        upiUri,
        qrImageUrl,
        supportedApps: ['GPay', 'PhonePe', 'Paytm', 'Any UPI App'],
      },
      bankAccount: {
        accountNo: selectedBank.accountNo,
        ifscCode: selectedBank.ifscCode,
        accountHolderName: selectedBank.accountHolderName,
        bankName: selectedBank.bankName,
        branchName: selectedBank.branchName || '',
      },
      upi: {
        upiId: selectedBank.upiId,
        bankingName: selectedBank.accountHolderName,
        verified: true,
        verifiedLabel: 'Verified for Instant Payment Transfer',
      },
    })
  } catch (err: any) {
    console.error('GET /api/student/pay-fee/manual-details error:', err)
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to load manual payment details' },
      { status: 500 }
    )
  }
}
