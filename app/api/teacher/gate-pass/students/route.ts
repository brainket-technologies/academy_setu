import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'

export async function GET(req: NextRequest) {
  try {
    const institutionId = String(req.nextUrl.searchParams.get('institutionId') || '').trim()
    const className = String(req.nextUrl.searchParams.get('className') || '').trim()
    const sectionName = String(req.nextUrl.searchParams.get('sectionName') || '').trim()

    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId query param is required' },
        { status: 400 }
      )
    }

    const params: any[] = [institutionId]
    const conditions: string[] = ['institution_id = $1']

    if (className) {
      params.push(className)
      conditions.push(`LOWER(COALESCE(class_name, '')) = LOWER($${params.length})`)
    }
    if (sectionName) {
      params.push(sectionName)
      conditions.push(`LOWER(COALESCE(section_name, '')) = LOWER($${params.length})`)
    }

    const res = await pool.query(
      `SELECT
        id,
        COALESCE(NULLIF(name, ''), TRIM(CONCAT(COALESCE(first_name, ''), ' ', COALESCE(last_name, '')))) as name,
        roll_no as "rollNo",
        class_name as "className",
        section_name as "sectionName",
        contact as "parentsMobile"
       FROM institute_students
       WHERE ${conditions.join(' AND ')}
       ORDER BY roll_no ASC, name ASC`,
      params
    )

    return NextResponse.json({
      success: true,
      data: res.rows,
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
