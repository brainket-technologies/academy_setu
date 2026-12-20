import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'

export async function GET(req: NextRequest) {
  try {
    const institutionId = (req.nextUrl.searchParams.get('institutionId') || '').trim()
    const date = (req.nextUrl.searchParams.get('date') || new Date().toISOString().split('T')[0]).trim()

    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId query param is required' },
        { status: 400 }
      )
    }

    const res = await pool.query(
      `SELECT
        COALESCE(s.class_name, 'Unassigned') as "className",
        COALESCE(s.section_name, 'A') as "sectionName",
        COUNT(s.id)::int as "studentCount"
       FROM institute_students s
       WHERE s.institution_id = $1
         AND NOT EXISTS (
           SELECT 1 FROM institute_homeworks h
           WHERE h.institution_id = $1
             AND h.homework_date = $2::date
             AND LOWER(h.class_name) = LOWER(COALESCE(s.class_name, ''))
             AND LOWER(h.section_name) = LOWER(COALESCE(s.section_name, 'A'))
         )
       GROUP BY COALESCE(s.class_name, 'Unassigned'), COALESCE(s.section_name, 'A')
       ORDER BY "className" ASC, "sectionName" ASC`,
      [institutionId, date]
    )

    return NextResponse.json({
      success: true,
      date,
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
