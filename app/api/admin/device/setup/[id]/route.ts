import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'

async function ensureDeviceSetupTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS device_setup (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      device_type VARCHAR(255) DEFAULT '',
      brand_name VARCHAR(255) DEFAULT '',
      name VARCHAR(255) NOT NULL,
      model VARCHAR(255) NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );
  `)
  await pool.query(`ALTER TABLE device_setup ADD COLUMN IF NOT EXISTS device_type VARCHAR(255) DEFAULT ''`)
  await pool.query(`ALTER TABLE device_setup ADD COLUMN IF NOT EXISTS brand_name VARCHAR(255) DEFAULT ''`)
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDeviceSetupTable()
    const { id } = await context.params
    const body = await request.json()
    const { device_type = '', brand_name = '', brand = '', name, model } = body
    const finalBrand = (brand_name || brand || '').trim()

    if (!device_type || !device_type.trim()) {
      return NextResponse.json({ success: false, error: 'Device Type is required' }, { status: 400 })
    }

    if (!name || !name.trim()) {
      return NextResponse.json({ success: false, error: 'Device Name is required' }, { status: 400 })
    }

    if (!model || !model.trim()) {
      return NextResponse.json({ success: false, error: 'Device Model is required' }, { status: 400 })
    }

    const result = await pool.query(
      `UPDATE device_setup 
       SET device_type = $1, brand_name = $2, name = $3, model = $4, updated_at = NOW() 
       WHERE id = $5 
       RETURNING *`,
      [device_type.trim(), finalBrand, name.trim(), model.trim(), id]
    )

    if (result.rows.length === 0) {
      return NextResponse.json({ success: false, error: 'Device not found' }, { status: 404 })
    }

    // Save brand to device_brands if provided
    if (finalBrand) {
      try {
        await pool.query(
          `INSERT INTO device_brands (name) VALUES ($1) ON CONFLICT (name) DO NOTHING`,
          [finalBrand]
        )
      } catch (e) {
        // Ignore duplicate brand error
      }
    }

    return NextResponse.json({ success: true, data: result.rows[0] })
  } catch (error: any) {
    console.error('Update device setup error:', error)
    return NextResponse.json({ success: false, error: error?.message || String(error) }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDeviceSetupTable()
    const { id } = await context.params

    const result = await pool.query(
      `DELETE FROM device_setup WHERE id = $1 RETURNING *`,
      [id]
    )

    if (result.rows.length === 0) {
      return NextResponse.json({ success: false, error: 'Device not found' }, { status: 404 })
    }

    return NextResponse.json({ success: true, data: result.rows[0] })
  } catch (error: any) {
    console.error('Delete device setup error:', error)
    return NextResponse.json({ success: false, error: error?.message || String(error) }, { status: 500 })
  }
}
