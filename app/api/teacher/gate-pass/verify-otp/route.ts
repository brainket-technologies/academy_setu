import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'

async function ensureGatePassOtpTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS gate_pass_otps (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id VARCHAR(255) NOT NULL,
      parents_mobile VARCHAR(30) NOT NULL,
      otp_code VARCHAR(10) NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL,
      verified BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_gp_otps_mobile ON gate_pass_otps(institution_id, parents_mobile);
  `)
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))
    const institutionId = String(body.institutionId || '').trim()
    const rawPhone = String(body.parentsMobile || body.phone || '').trim()
    const digits = rawPhone.replace(/\D/g, '')
    const otp = String(body.otp || body.otpCode || '').trim()

    if (!institutionId || digits.length < 10) {
      return NextResponse.json(
        { success: false, verified: false, error: 'institutionId and valid 10-digit parentsMobile are required' },
        { status: 400 }
      )
    }

    if (!otp) {
      return NextResponse.json(
        { success: false, verified: false, error: 'otp is required' },
        { status: 400 }
      )
    }

    const last10 = digits.slice(-10)
    await ensureGatePassOtpTable()

    const otpRes = await pool.query(
      `SELECT id
       FROM gate_pass_otps
       WHERE institution_id = $1
         AND parents_mobile = $2
         AND otp_code = $3
         AND expires_at > NOW()
       ORDER BY created_at DESC
       LIMIT 1`,
      [institutionId, last10, otp]
    )

    if (otpRes.rows.length === 0) {
      return NextResponse.json(
        { success: false, verified: false, error: 'Invalid or expired OTP' },
        { status: 400 }
      )
    }

    await pool.query(`UPDATE gate_pass_otps SET verified = TRUE WHERE id = $1`, [otpRes.rows[0].id])

    return NextResponse.json({
      success: true,
      verified: true,
      message: 'Parent OTP verified successfully',
      institutionId,
      parentsMobile: last10,
      verifiedAt: new Date().toISOString(),
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, verified: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
