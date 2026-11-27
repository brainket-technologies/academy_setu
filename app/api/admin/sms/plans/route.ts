import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'

export async function ensureSmsPlansTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS sms_plans (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name VARCHAR(255) NOT NULL,
      min_quantity INTEGER NOT NULL DEFAULT 100,
      max_quantity INTEGER NOT NULL DEFAULT 5000,
      sms_quantity INTEGER NOT NULL DEFAULT 1000,
      rate_per_sms NUMERIC(10,4) NOT NULL DEFAULT 0.20,
      tax_percent NUMERIC(5,2) NOT NULL DEFAULT 10,
      amount NUMERIC(10,2) NOT NULL DEFAULT 200,
      tax_amount NUMERIC(10,2) NOT NULL DEFAULT 20,
      total_amount NUMERIC(10,2) NOT NULL DEFAULT 220,
      validity_days INTEGER DEFAULT 365,
      description TEXT DEFAULT '',
      status VARCHAR(50) DEFAULT 'Active',
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );
  `)

  await pool.query(`ALTER TABLE sms_plans ADD COLUMN IF NOT EXISTS min_quantity INTEGER DEFAULT 100`)
  await pool.query(`ALTER TABLE sms_plans ADD COLUMN IF NOT EXISTS max_quantity INTEGER DEFAULT 5000`)
  await pool.query(`ALTER TABLE sms_plans ADD COLUMN IF NOT EXISTS sms_quantity INTEGER DEFAULT 1000`)
  await pool.query(`ALTER TABLE sms_plans ADD COLUMN IF NOT EXISTS rate_per_sms NUMERIC(10,4) DEFAULT 0.20`)
  await pool.query(`ALTER TABLE sms_plans ADD COLUMN IF NOT EXISTS tax_percent NUMERIC(5,2) DEFAULT 10`)
  await pool.query(`ALTER TABLE sms_plans ADD COLUMN IF NOT EXISTS amount NUMERIC(10,2) DEFAULT 200`)
  await pool.query(`ALTER TABLE sms_plans ADD COLUMN IF NOT EXISTS tax_amount NUMERIC(10,2) DEFAULT 20`)
  await pool.query(`ALTER TABLE sms_plans ADD COLUMN IF NOT EXISTS total_amount NUMERIC(10,2) DEFAULT 220`)
  await pool.query(`ALTER TABLE sms_plans ADD COLUMN IF NOT EXISTS validity_days INTEGER DEFAULT 365`)
  await pool.query(`ALTER TABLE sms_plans ADD COLUMN IF NOT EXISTS description TEXT DEFAULT ''`)
  await pool.query(`ALTER TABLE sms_plans ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'Active'`)

  // Check if empty and seed initial bundle plans matching user specifications
  const countRes = await pool.query('SELECT COUNT(*)::int FROM sms_plans')
  if (countRes.rows[0].count === 0) {
    await pool.query(`
      INSERT INTO sms_plans (name, min_quantity, max_quantity, sms_quantity, rate_per_sms, tax_percent, amount, tax_amount, total_amount, validity_days, description, status) VALUES 
      ('Starter SMS Pack', 100, 500, 500, 0.20, 10, 100.00, 10.00, 110.00, 365, 'Instant transactional & OTP notifications with DLT approved header', 'Active'),
      ('School Growth Bundle', 500, 2000, 1000, 0.20, 10, 200.00, 20.00, 220.00, 365, 'Ideal for mid-sized institutes for fee reminders & exam alerts', 'Active'),
      ('Institutional Mega Bundle', 1000, 5000, 5000, 0.20, 10, 1000.00, 100.00, 1100.00, 365, 'Maximum volume pack for campus-wide emergency announcements & bulk updates', 'Active')
    `)
  }
}

export async function GET(request: NextRequest) {
  try {
    await ensureSmsPlansTable()
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const status = searchParams.get('status') || ''

    let query = 'SELECT * FROM sms_plans WHERE 1=1'
    const params: any[] = []

    if (status && status !== 'All') {
      params.push(status)
      query += ` AND status = $${params.length}`
    }

    if (search && search.trim()) {
      params.push(`%${search.trim()}%`)
      query += ` AND (name ILIKE $${params.length} OR COALESCE(description, '') ILIKE $${params.length})`
    }

    query += ' ORDER BY sms_quantity ASC, created_at DESC'

    const result = await pool.query(query, params)
    return NextResponse.json({ success: true, data: result.rows })
  } catch (error: any) {
    console.error('Fetch SMS plans error:', error)
    return NextResponse.json({ success: false, error: error?.message || String(error) }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    await ensureSmsPlansTable()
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
      `INSERT INTO sms_plans (
        name, min_quantity, max_quantity, sms_quantity, 
        rate_per_sms, tax_percent, amount, tax_amount, total_amount, 
        validity_days, description, status, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW(), NOW())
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
        status || 'Active'
      ]
    )

    return NextResponse.json({ success: true, data: result.rows[0] })
  } catch (error: any) {
    console.error('Create SMS plan error:', error)
    return NextResponse.json({ success: false, error: error?.message || String(error) }, { status: 500 })
  }
}
