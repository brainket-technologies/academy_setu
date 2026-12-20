import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'

export async function GET(req: NextRequest) {
  try {
    const institutionId = (req.nextUrl.searchParams.get('institutionId') || '').trim()
    const date = (req.nextUrl.searchParams.get('date') || '').trim()

    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId query param is required' },
        { status: 400 }
      )
    }

    const params: any[] = [institutionId]
    const dateFilter = date ? `AND h.homework_date = $2::date` : ''
    if (date) params.push(date)

    const res = await pool.query(
      `SELECT
        h.id,
        h.class_name as "className",
        h.section_name as "sectionName",
        h.subject,
        h.title,
        TO_CHAR(h.homework_date, 'YYYY-MM-DD') as "homeworkDate",
        COUNT(r.id)::int as "remarkedCount"
       FROM institute_homeworks h
       LEFT JOIN institute_homework_remarks r ON r.homework_id = h.id
       WHERE h.institution_id = $1 ${dateFilter}
       GROUP BY h.id
       HAVING COUNT(r.id) = 0
       ORDER BY h.homework_date DESC, h.created_at DESC`,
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
