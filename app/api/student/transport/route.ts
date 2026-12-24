import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { resolveStudentFromRequest } from '@/lib/student-homework'

async function ensureTransportStudentColumns() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS institute_transport_routes (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id VARCHAR(255) NOT NULL,
      route_code VARCHAR(100) NOT NULL,
      route_name VARCHAR(255) NOT NULL,
      vehicle_name VARCHAR(255) DEFAULT '',
      vehicle_no VARCHAR(100) DEFAULT '',
      vehicle_type VARCHAR(100) DEFAULT 'Bus',
      driver_name VARCHAR(255) DEFAULT '',
      driver_contact VARCHAR(50) DEFAULT '',
      start_location VARCHAR(255) DEFAULT '',
      start_time VARCHAR(50) DEFAULT '',
      end_location VARCHAR(255) DEFAULT '',
      end_time VARCHAR(50) DEFAULT '',
      stoppages JSONB DEFAULT '[]'::jsonb,
      student_count INT DEFAULT 0,
      status VARCHAR(50) DEFAULT 'Active',
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );

    ALTER TABLE institute_transport_routes ADD COLUMN IF NOT EXISTS driver_id VARCHAR(100) DEFAULT '';
    ALTER TABLE institute_transport_routes ADD COLUMN IF NOT EXISTS driver_photo TEXT DEFAULT '';
    ALTER TABLE institute_transport_routes ADD COLUMN IF NOT EXISTS helper_name VARCHAR(255) DEFAULT '';
    ALTER TABLE institute_transport_routes ADD COLUMN IF NOT EXISTS helper_contact VARCHAR(50) DEFAULT '';
    ALTER TABLE institute_transport_routes ADD COLUMN IF NOT EXISTS current_location VARCHAR(255) DEFAULT '';
    ALTER TABLE institute_transport_routes ADD COLUMN IF NOT EXISTS current_lat DOUBLE PRECISION;
    ALTER TABLE institute_transport_routes ADD COLUMN IF NOT EXISTS current_lng DOUBLE PRECISION;
    ALTER TABLE institute_transport_routes ADD COLUMN IF NOT EXISTS trip_status VARCHAR(50) DEFAULT 'On The Way';

    ALTER TABLE institute_students ADD COLUMN IF NOT EXISTS transport_route_id VARCHAR(255) DEFAULT '';
    ALTER TABLE institute_students ADD COLUMN IF NOT EXISTS pickup_stop VARCHAR(255) DEFAULT '';
    ALTER TABLE institute_students ADD COLUMN IF NOT EXISTS drop_stop VARCHAR(255) DEFAULT '';
  `)
}

function mapRouteRow(row: any, studentPickupStop?: string, studentDropStop?: string) {
  const stoppages = Array.isArray(row.stoppages) ? row.stoppages : []
  return {
    id: row.id,
    routeCode: row.route_code,
    routeName: row.route_name,
    vehicle: {
      vehicleNo: row.vehicle_no || '',
      vehicleName: row.vehicle_name || '',
      vehicleType: row.vehicle_type || 'School Van',
      tripStatus: row.trip_status || row.status || 'On The Way',
      currentLocation: row.current_location || row.start_location || '',
      latitude: row.current_lat ?? null,
      longitude: row.current_lng ?? null,
    },
    driver: {
      name: row.driver_name || '',
      driverId: row.driver_id || '',
      contact: row.driver_contact || '',
      photo: row.driver_photo || null,
    },
    helper: {
      name: row.helper_name || '',
      contact: row.helper_contact || '',
    },
    tripSchedule: {
      startLocation: row.start_location || '',
      startTime: row.start_time || '',
      dropLocation: studentDropStop || row.end_location || '',
      endTime: row.end_time || '',
      studentPickupStop: studentPickupStop || '',
      studentDropStop: studentDropStop || row.end_location || '',
      stoppages,
    },
    status: row.status || 'Active',
  }
}

/**
 * GET /api/student/transport
 * Student School Van & Route Details (Vehicle, Live Location, Driver, Helper, Trip Schedule & Stoppages)
 * Query params:
 *   - studentId (optional if Bearer token or student_session cookie is present)
 *   - institutionId (optional)
 *   - routeId (optional, overrides student's assigned transport_route_id)
 */
export async function GET(req: NextRequest) {
  try {
    await ensureTransportStudentColumns()

    const resolved = await resolveStudentFromRequest(req)
    if (!resolved.student) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    const { searchParams } = new URL(req.url)
    const routeIdParam = searchParams.get('routeId')?.trim() || ''

    const stTransRes = await pool.query(
      `SELECT COALESCE(transport_route_id, '') AS transport_route_id,
              COALESCE(pickup_stop, '') AS pickup_stop,
              COALESCE(drop_stop, '') AS drop_stop
       FROM institute_students
       WHERE id::text = $1
       LIMIT 1`,
      [student.id]
    )
    const assignedRouteId = routeIdParam || stTransRes.rows[0]?.transport_route_id || ''
    const studentPickupStop = stTransRes.rows[0]?.pickup_stop || ''
    const studentDropStop = stTransRes.rows[0]?.drop_stop || ''

    const routesRes = await pool.query(
      `SELECT id::text AS id, route_code, route_name, vehicle_name, vehicle_no, vehicle_type,
              driver_name, driver_contact, driver_id, driver_photo,
              helper_name, helper_contact,
              current_location, current_lat, current_lng, trip_status,
              start_location, start_time, end_location, end_time, stoppages, status
       FROM institute_transport_routes
       WHERE institution_id::text = $1
       ORDER BY created_at DESC`,
      [student.institution_id]
    )

    const allRoutes = routesRes.rows.map((r) => mapRouteRow(r, studentPickupStop, studentDropStop))
    const assignedRoute = assignedRouteId
      ? allRoutes.find((r) => r.id === assignedRouteId || r.routeCode === assignedRouteId) || allRoutes[0] || null
      : allRoutes[0] || null

    return NextResponse.json({
      success: true,
      student: {
        id: student.id,
        studentId: student.id,
        name: student.name,
        classId: student.class_id,
        sectionId: student.section_id,
        institutionId: student.institution_id,
        assignedRouteId: assignedRoute?.id || null,
      },
      vanDetails: assignedRoute,
      totalRoutes: allRoutes.length,
      routes: allRoutes,
    })
  } catch (err: any) {
    console.error('GET /api/student/transport error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to load student transport details' }, { status: 500 })
  }
}
