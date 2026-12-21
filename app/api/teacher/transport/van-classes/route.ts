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

    const vehicleNo = (req.nextUrl.searchParams.get('vehicleNo') || '').trim()
    const className = (req.nextUrl.searchParams.get('className') || '').trim()
    const sectionName = (req.nextUrl.searchParams.get('sectionName') || '').trim()

    const params: any[] = [institutionId]
    const conditions: string[] = ['institution_id = $1']

    if (vehicleNo) {
      params.push(vehicleNo)
      conditions.push(`(COALESCE(details->>'vehicleNo', '') = $${params.length} OR COALESCE(details->>'transportVehicleNo', '') = $${params.length})`)
    }
    if (className && className.toLowerCase() !== 'all classes') {
      params.push(className)
      conditions.push(`LOWER(COALESCE(class_name, '')) = LOWER($${params.length})`)
    }
    if (sectionName && sectionName.toLowerCase() !== 'all sections') {
      params.push(sectionName)
      conditions.push(`LOWER(COALESCE(section_name, '')) = LOWER($${params.length})`)
    }

    const res = await pool.query(
      `SELECT
        COALESCE(class_name, 'Unassigned') as "className",
        COALESCE(section_name, 'A') as "sectionName",
        COUNT(*)::int as "studentCount",
        COUNT(CASE WHEN LOWER(COALESCE(gender, '')) = 'male' THEN 1 END)::int as "boysCount",
        COUNT(CASE WHEN LOWER(COALESCE(gender, '')) = 'female' THEN 1 END)::int as "girlsCount"
       FROM institute_students
       WHERE ${conditions.join(' AND ')}
       GROUP BY COALESCE(class_name, 'Unassigned'), COALESCE(section_name, 'A')
       ORDER BY "className" ASC, "sectionName" ASC`,
      params
    )

    return NextResponse.json({
      success: true,
      vehicleNo: vehicleNo || null,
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
