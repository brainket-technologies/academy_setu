import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { resolveClassAndSection } from '@/lib/class-section-resolver'

export async function GET(req: NextRequest) {
  try {
    const institutionId = (req.nextUrl.searchParams.get('institutionId') || '').trim()
    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId query param is required' },
        { status: 400 }
      )
    }

    const resolvedCS = await resolveClassAndSection(institutionId, {
      classId: req.nextUrl.searchParams.get('classId'),
      sectionId: req.nextUrl.searchParams.get('sectionId'),
      className: req.nextUrl.searchParams.get('className'),
      sectionName: req.nextUrl.searchParams.get('sectionName'),
    })
    const className = resolvedCS.className

    const params: any[] = [institutionId]
    const classFilter = className && className.toLowerCase() !== 'all classes'
      ? `AND LOWER(h.class_name) = LOWER($2)`
      : ''
    if (classFilter) params.push(className)

    const hwRes = await pool.query(
      `SELECT
        c.id::text as "classId",
        sec.id::text as "sectionId",
        h.class_name as "className",
        h.section_name as "sectionName",
        COUNT(DISTINCT h.id)::int as "totalAssigned",
        COUNT(r.id)::int as "totalRemarks",
        COUNT(CASE WHEN LOWER(r.status) = 'completed' THEN 1 END)::int as "completedCount"
       FROM institute_homeworks h
       LEFT JOIN institute_classes c
         ON c.institution_id = h.institution_id
        AND LOWER(TRIM(c.name)) = LOWER(TRIM(h.class_name))
       LEFT JOIN institute_sections sec
         ON sec.institution_id = h.institution_id
        AND sec.class_id = c.id
        AND LOWER(TRIM(sec.name)) = LOWER(TRIM(COALESCE(NULLIF(h.section_name, ''), 'A')))
       LEFT JOIN institute_homework_remarks r ON r.homework_id = h.id
       WHERE h.institution_id = $1 ${classFilter}
       GROUP BY c.id, sec.id, h.class_name, h.section_name
       ORDER BY h.class_name ASC, h.section_name ASC`,
      params
    )

    const totalAssigned = hwRes.rows.reduce((s, r) => s + r.totalAssigned, 0)
    const totalRemarks = hwRes.rows.reduce((s, r) => s + r.totalRemarks, 0)
    const completedCount = hwRes.rows.reduce((s, r) => s + r.completedCount, 0)

    return NextResponse.json({
      success: true,
      summary: {
        totalAssigned,
        totalRemarks,
        completedCount,
        completionRate: totalRemarks > 0 ? Math.round((completedCount / totalRemarks) * 100) : 0,
      },
      data: hwRes.rows,
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
