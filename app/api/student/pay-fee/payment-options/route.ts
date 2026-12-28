import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { resolveStudentFromRequest } from '@/lib/student-homework'
import { ensureStudentPayFeeTables, getStudentPaymentOptions } from '@/lib/student-pay-fee'

async function resolveInstitutionId(req: NextRequest, body?: any): Promise<string> {
  const direct = String(
    body?.institutionId || req.nextUrl.searchParams.get('institutionId') || ''
  ).trim()
  if (direct) return direct

  const studentIdParam = String(
    body?.studentId || req.nextUrl.searchParams.get('studentId') || ''
  ).trim()

  const studentReq =
    !req.nextUrl.searchParams.get('studentId') && studentIdParam
      ? new NextRequest(
          `${req.nextUrl.origin}${req.nextUrl.pathname}?studentId=${encodeURIComponent(studentIdParam)}`,
          { headers: req.headers }
        )
      : req

  const resolved = await resolveStudentFromRequest(studentReq)
  return resolved.student?.institution_id || ''
}

export async function GET(req: NextRequest) {
  try {
    const institutionId = await resolveInstitutionId(req)
    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId or studentId (or Student Bearer token) is required' },
        { status: 400 }
      )
    }

    const paymentOptions = await getStudentPaymentOptions(institutionId)

    return NextResponse.json({
      success: true,
      institutionId,
      paymentOptions,
    })
  } catch (err: any) {
    console.error('GET /api/student/pay-fee/payment-options error:', err)
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to load payment options' },
      { status: 500 }
    )
  }
}

async function handleUpdate(req: NextRequest) {
  try {
    const body = await req.json()
    const institutionId = await resolveInstitutionId(req, body)
    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId or studentId (or Student Bearer token) is required' },
        { status: 400 }
      )
    }

    await ensureStudentPayFeeTables()
    const current = await getStudentPaymentOptions(institutionId)

    const paymentGatewayEnabled =
      typeof body.paymentGatewayEnabled === 'boolean'
        ? body.paymentGatewayEnabled
        : current.paymentGatewayEnabled

    const onlineManualEnabled =
      typeof body.onlineManualEnabled === 'boolean'
        ? body.onlineManualEnabled
        : current.onlineManualEnabled

    const gatewayProvider = String(body.gatewayProvider || current.gatewayProvider || 'TEST_GATEWAY').trim()
    const gatewayTestMode =
      typeof body.gatewayTestMode === 'boolean' ? body.gatewayTestMode : Boolean(current.gatewayTestMode)

    const res = await pool.query(
      `INSERT INTO student_payment_options (
         institution_id, payment_gateway_enabled, online_manual_enabled, gateway_provider, gateway_test_mode, updated_at
       ) VALUES ($1, $2, $3, $4, $5, NOW())
       ON CONFLICT (institution_id) DO UPDATE SET
         payment_gateway_enabled = EXCLUDED.payment_gateway_enabled,
         online_manual_enabled = EXCLUDED.online_manual_enabled,
         gateway_provider = EXCLUDED.gateway_provider,
         gateway_test_mode = EXCLUDED.gateway_test_mode,
         updated_at = NOW()
       RETURNING
         payment_gateway_enabled AS "paymentGatewayEnabled",
         online_manual_enabled AS "onlineManualEnabled",
         gateway_provider AS "gatewayProvider",
         gateway_test_mode AS "gatewayTestMode",
         updated_at AS "updatedAt"`,
      [institutionId, paymentGatewayEnabled, onlineManualEnabled, gatewayProvider, gatewayTestMode]
    )

    return NextResponse.json({
      success: true,
      message: 'Payment options updated successfully',
      institutionId,
      paymentOptions: res.rows[0],
    })
  } catch (err: any) {
    console.error('PATCH /api/student/pay-fee/payment-options error:', err)
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to update payment options' },
      { status: 500 }
    )
  }
}

export async function PATCH(req: NextRequest) {
  return handleUpdate(req)
}

export async function POST(req: NextRequest) {
  return handleUpdate(req)
}
