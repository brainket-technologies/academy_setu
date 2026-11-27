import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { ensureSmsPlansTable } from '../route'

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureSmsPlansTable()
    const { id } = await context.params
    const body = await request.json()

    const {
      name,
      min_quantity = 100,
      max_quantity = 5000,
      sms_quantity = 1000,
      rate_per_sms = 0.20,
      tax_percent = 10,
      validity_days = 365,
      description = '',
      status = 'Active'
    } = body

    const trimmedName = (name || '').trim()
    if (!trimmedName) {
      return NextResponse.json({ success: false, error: 'Plan Name is required' }, { status: 400 })
    }

    const minQty = Math.max(1, parseInt(String(min_quantity)) || 100)
    const maxQty = Math.max(minQty, parseInt(String(max_quantity)) || 5000)
    const qty = Math.max(minQty, Math.min(maxQty, parseInt(String(sms_quantity)) || minQty))
    const rate = Math.max(0.01, parseFloat(String(rate_per_sms)) || 0.20)
    const tax = Math.max(0, parseFloat(String(tax_percent)) || 10)

    const baseAmount = parseFloat((qty * rate).toFixed(2))
    const taxAmount = parseFloat((baseAmount * (tax / 100)).toFixed(2))
    const totalAmount = parseFloat((baseAmount + taxAmount).toFixed(2))

    const result = await pool.query(
      `UPDATE sms_plans 
       SET name = $1, min_quantity = $2, max_quantity = $3, sms_quantity = $4,
           rate_per_sms = $5, tax_percent = $6, amount = $7, tax_amount = $8, total_amount = $9,
           validity_days = $10, description = $11, status = $12, updated_at = NOW()
       WHERE id = $13
       RETURNING *`,
      [
        trimmedName,
        minQty,
        maxQty,
        qty,
        rate,
        tax,
        baseAmount,
        taxAmount,
        totalAmount,
        parseInt(String(validity_days)) || 365,
        (description || '').trim(),
        status || 'Active',
        id
      ]
    )

    if (result.rows.length === 0) {
      return NextResponse.json({ success: false, error: 'SMS Plan not found' }, { status: 404 })
    }

    return NextResponse.json({ success: true, data: result.rows[0] })
  } catch (error: any) {
    console.error('Update SMS plan error:', error)
    return NextResponse.json({ success: false, error: error?.message || String(error) }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureSmsPlansTable()
    const { id } = await context.params

    const result = await pool.query(
      `DELETE FROM sms_plans WHERE id = $1 RETURNING *`,
      [id]
    )

    if (result.rows.length === 0) {
      return NextResponse.json({ success: false, error: 'SMS Plan not found' }, { status: 404 })
    }

    return NextResponse.json({ success: true, data: result.rows[0] })
  } catch (error: any) {
    console.error('Delete SMS plan error:', error)
    return NextResponse.json({ success: false, error: error?.message || String(error) }, { status: 500 })
  }
}
