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
    const body = await req.json()
    const institutionId = String(body.institutionId || '').trim()
    const rawPhone = String(body.parentsMobile || body.phone || '').trim()
    const digits = rawPhone.replace(/\D/g, '')

    if (!institutionId || digits.length < 10) {
      return NextResponse.json(
        { success: false, error: 'institutionId and valid 10-digit parentsMobile are required' },
        { status: 400 }
      )
    }

    const last10 = digits.slice(-10)
    await ensureGatePassOtpTable()

    const otpCode = String(Math.floor(1000 + Math.random() * 9000))

    await pool.query(
      `INSERT INTO gate_pass_otps (institution_id, parents_mobile, otp_code, expires_at)
       VALUES ($1, $2, $3, NOW() + INTERVAL '10 minutes')`,
      [institutionId, last10, otpCode]
    )

    return NextResponse.json({
      success: true,
      message: 'OTP sent to parent mobile number',
      parentsMobile: last10,
      expiresInMinutes: 10,
      ...(process.env.NODE_ENV !== 'production' ? { otp: otpCode } : {}),
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
