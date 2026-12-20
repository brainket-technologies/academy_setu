import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'

async function ensureTransportRoutesTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS institute_transport_routes (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id VARCHAR(255) NOT NULL,
      route_code VARCHAR(50),
      route_name VARCHAR(255) NOT NULL,
      vehicle_name VARCHAR(255),
      vehicle_no VARCHAR(100),
      vehicle_type VARCHAR(50) DEFAULT 'Bus',
      driver_name VARCHAR(255),
      driver_contact VARCHAR(50),
      start_location VARCHAR(255),
      start_time VARCHAR(50),
      end_location VARCHAR(255),
      end_time VARCHAR(50),
      stoppages JSONB DEFAULT '[]'::jsonb,
      student_count INT DEFAULT 0,
      status VARCHAR(30) DEFAULT 'Active',
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_transport_routes_inst ON institute_transport_routes(institution_id);
  `)
}

async function resolveInstitutionId(req: NextRequest, bodyInstId?: string): Promise<string> {
  if (bodyInstId) return bodyInstId
  const qInst = req.nextUrl.searchParams.get('institutionId')
  if (qInst) return qInst

  const authHeader = req.headers.get('authorization') || ''
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  const token = bearer || req.cookies.get('teacher_session')?.value || ''
  if (token) {
    const payload = await decrypt(token)
    if (payload?.userId) {
      const tRes = await pool.query(
        `SELECT institution_id FROM institute_teachers WHERE id = $1 LIMIT 1`,
        [payload.userId]
      )
      if (tRes.rows.length > 0) return tRes.rows[0].institution_id
    }
  }
  return ''
}

export async function GET(req: NextRequest) {
  try {
    await ensureTransportRoutesTable()
    const institutionId = await resolveInstitutionId(req)

    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId is required (or pass Teacher Bearer token)' },
        { status: 400 }
      )
    }

    const search = (req.nextUrl.searchParams.get('search') || '').trim()
    const params: any[] = [institutionId]
    const conditions: string[] = ['institution_id = $1']

    if (search) {
      params.push(`%${search}%`)
      const idx = params.length
      conditions.push(
        `(route_name ILIKE $${idx} OR COALESCE(route_code, '') ILIKE $${idx} OR COALESCE(vehicle_no, '') ILIKE $${idx} OR COALESCE(driver_name, '') ILIKE $${idx} OR COALESCE(start_location, '') ILIKE $${idx} OR COALESCE(end_location, '') ILIKE $${idx})`
      )
    }

    const res = await pool.query(
      `SELECT
        id,
        institution_id as "institutionId",
        route_code as "routeCode",
        route_name as "routeName",
        vehicle_name as "vehicleName",
        vehicle_no as "vehicleNo",
        vehicle_type as "vehicleType",
        driver_name as "driverName",
        driver_contact as "driverContact",
        start_location as "startLocation",
        start_time as "startTime",
        end_location as "endLocation",
        end_time as "endTime",
        stoppages,
        student_count as "studentCount",
        status,
        created_at as "createdAt"
       FROM institute_transport_routes
       WHERE ${conditions.join(' AND ')}
       ORDER BY created_at DESC`,
      params
    )

    return NextResponse.json({
      success: true,
      count: res.rows.length,
      data: res.rows,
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
    await ensureTransportRoutesTable()
    const body = await req.json()
    const institutionId = await resolveInstitutionId(req, body.institutionId)

    if (!institutionId || !body.routeName) {
      return NextResponse.json(
        { success: false, error: 'institutionId and routeName are required' },
        { status: 400 }
      )
    }

    const routeCode = body.routeCode || `RT-${Math.floor(10 + Math.random() * 90)}`

    const res = await pool.query(
      `INSERT INTO institute_transport_routes (
        institution_id, route_code, route_name, vehicle_name, vehicle_no,
        vehicle_type, driver_name, driver_contact, start_location, start_time,
        end_location, end_time, stoppages, student_count, status
      ) VALUES (
        $1, $2, $3, $4, $5,
        $6, $7, $8, $9, $10,
        $11, $12, $13::jsonb, $14, 'Active'
      )
      RETURNING
        id,
        institution_id as "institutionId",
        route_code as "routeCode",
        route_name as "routeName",
        vehicle_name as "vehicleName",
        vehicle_no as "vehicleNo",
        vehicle_type as "vehicleType",
        driver_name as "driverName",
        driver_contact as "driverContact",
        start_location as "startLocation",
        start_time as "startTime",
        end_location as "endLocation",
        end_time as "endTime",
        stoppages,
        student_count as "studentCount",
        status`,
      [
        institutionId,
        routeCode,
        String(body.routeName).trim(),
        body.vehicleName || null,
        body.vehicleNo || null,
        body.vehicleType || 'Bus',
        body.driverName || null,
        body.driverContact || null,
        body.startLocation || null,
        body.startTime || null,
        body.endLocation || null,
        body.endTime || null,
        JSON.stringify(Array.isArray(body.stoppages) ? body.stoppages : []),
        Number(body.studentCount || 0),
      ]
    )

    return NextResponse.json(
      {
        success: true,
        message: 'Transport route created successfully',
        data: res.rows[0],
      },
      { status: 201 }
    )
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
