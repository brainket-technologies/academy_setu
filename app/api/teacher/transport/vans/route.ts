import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'

async function resolveInstitutionId(req: NextRequest): Promise<string> {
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
    const institutionId = await resolveInstitutionId(req)
    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId is required (or pass Teacher Bearer token)' },
        { status: 400 }
      )
    }

    const routeId = (req.nextUrl.searchParams.get('routeId') || '').trim()
    const vehicleType = (req.nextUrl.searchParams.get('vehicleType') || '').trim()
    const search = (req.nextUrl.searchParams.get('search') || '').trim()

    const params: any[] = [institutionId]
    const conditions: string[] = ['institution_id = $1']

    if (routeId) {
      params.push(routeId)
      conditions.push(`id::text = $${params.length}`)
    }
    if (vehicleType && vehicleType.toLowerCase() !== 'all') {
      params.push(`%${vehicleType}%`)
      conditions.push(`LOWER(COALESCE(vehicle_type, '')) LIKE LOWER($${params.length})`)
    }
    if (search) {
      params.push(`%${search}%`)
      const idx = params.length
      conditions.push(
        `(COALESCE(vehicle_no, '') ILIKE $${idx} OR COALESCE(driver_name, '') ILIKE $${idx} OR COALESCE(vehicle_type, '') ILIKE $${idx} OR COALESCE(route_name, '') ILIKE $${idx})`
      )
    }

    const res = await pool.query(
      `SELECT
        id as "routeId",
        route_code as "routeCode",
        route_name as "routeName",
        COALESCE(vehicle_no, 'N/A') as "vehicleNo",
        COALESCE(vehicle_name, 'School Van') as "vehicleName",
        COALESCE(vehicle_type, 'Bus') as "vehicleType",
        COALESCE(driver_name, '') as "driverName",
        COALESCE(driver_contact, '') as "driverContact",
        COALESCE(student_count, 0)::int as "assignedStudents",
        40 as capacity,
        COALESCE(start_location, '') as "currentLocation",
        status
       FROM institute_transport_routes
       WHERE ${conditions.join(' AND ')}
       ORDER BY created_at DESC`,
      params
    ).catch(() => ({ rows: [] as any[] }))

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
