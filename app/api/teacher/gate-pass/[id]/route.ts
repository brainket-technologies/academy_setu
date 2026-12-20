import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const body = await req.json()
    const institutionId = String(body.institutionId || req.nextUrl.searchParams.get('institutionId') || '').trim()

    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId is required' },
        { status: 400 }
      )
    }

    const res = await pool.query(
      `UPDATE institute_gate_passes
       SET
         entry_gate = COALESCE($1, entry_gate),
         exit_gate = COALESCE($2, exit_gate),
         status = COALESCE($3, status),
         vehicle_no = COALESCE($4, vehicle_no),
         updated_at = NOW()
       WHERE id = $5 AND institution_id = $6
       RETURNING
         id,
         institution_id as "institutionId",
         pass_code as "passCode",
         entry_gate as "entryGate",
         exit_gate as "exitGate",
         status,
         updated_at as "updatedAt"`,
      [
        body.entryGate ?? null,
        body.exitGate ?? null,
        body.status ?? null,
        body.vehicleNo ?? null,
        id,
        institutionId,
      ]
    )

    if (res.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Gate pass not found for this institution' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Gate pass updated',
      data: res.rows[0],
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const institutionId = String(req.nextUrl.searchParams.get('institutionId') || '').trim()

    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId query param is required' },
        { status: 400 }
      )
    }

    const res = await pool.query(
      `DELETE FROM institute_gate_passes WHERE id = $1 AND institution_id = $2 RETURNING id`,
      [id, institutionId]
    )

    if (res.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Gate pass not found for this institution' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Gate pass deleted',
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
