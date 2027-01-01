import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'
import { resolveClassAndSection } from '@/lib/class-section-resolver'

async function resolveInstitutionId(req: NextRequest): Promise<string> {
  const qInst = req.nextUrl.searchParams.get('institutionId')
  if (qInst) return qInst.trim()

  const authHeader = req.headers.get('authorization') || ''
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  const token = bearer || req.cookies.get('teacher_session')?.value || ''
  if (token) {
    const payload = await decrypt(token)
    if (payload?.userId) {
      const tRes = await pool.query(
        `SELECT institution_id FROM institute_teachers WHERE id::text = $1 LIMIT 1`,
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

    const sp = req.nextUrl.searchParams
    const date = (sp.get('date') || new Date().toISOString().split('T')[0]).trim()
    const resolvedCS = await resolveClassAndSection(institutionId, {
      classId: sp.get('classId'),
      sectionId: sp.get('sectionId'),
      className: sp.get('className'),
      sectionName: sp.get('sectionName'),
    })

    const params: any[] = [institutionId]
    const conditions: string[] = ['s.institution_id::text = $1', "COALESCE(s.class_name, '') <> ''"]

    if (resolvedCS.className && resolvedCS.className.toLowerCase() !== 'all classes') {
      params.push(resolvedCS.className)
      conditions.push(`LOWER(COALESCE(s.class_name, '')) = LOWER($${params.length})`)
    }
    if (resolvedCS.sectionName && resolvedCS.sectionName.toLowerCase() !== 'all sections') {
      params.push(resolvedCS.sectionName)
      conditions.push(`LOWER(COALESCE(s.section_name, '')) = LOWER($${params.length})`)
    }

    const stuRes = await pool.query(
      `SELECT
        c.id::text AS "classId",
        sec.id::text AS "sectionId",
        COALESCE(s.class_name, '') AS "className",
        COALESCE(s.section_name, 'A') AS "sectionName",
        COUNT(s.id)::int AS "studentCount"
       FROM institute_students s
       LEFT JOIN institute_classes c
         ON c.institution_id = s.institution_id::text
        AND LOWER(TRIM(c.name)) = LOWER(TRIM(s.class_name))
       LEFT JOIN institute_sections sec
         ON sec.institution_id = s.institution_id::text
        AND sec.class_id = c.id
        AND LOWER(TRIM(sec.name)) = LOWER(TRIM(COALESCE(NULLIF(s.section_name, ''), 'A')))
       WHERE ${conditions.join(' AND ')}
       GROUP BY c.id, sec.id, COALESCE(s.class_name, ''), COALESCE(s.section_name, 'A')
       ORDER BY "className" ASC, "sectionName" ASC`,
      params
    )

    const remarkCounts = await pool.query(
      `SELECT
        LOWER(TRIM(h.class_name)) AS cls,
        LOWER(TRIM(COALESCE(h.section_name, 'A'))) AS sec,
        COUNT(CASE WHEN LOWER(r.status) = 'completed' THEN 1 END)::int AS "completedCount",
        COUNT(CASE WHEN LOWER(r.status) IN ('not completed', 'rescheduled') THEN 1 END)::int AS "pendingRemarkCount"
       FROM institute_homeworks h
       LEFT JOIN institute_homework_remarks r ON r.homework_id::text = h.id::text
       WHERE h.institution_id = $1
       GROUP BY LOWER(TRIM(h.class_name)), LOWER(TRIM(COALESCE(h.section_name, 'A')))`,
      [institutionId]
    ).catch(() => ({ rows: [] as any[] }))

    const countMap = new Map<string, { completedCount: number; pendingRemarkCount: number }>()
    for (const r of remarkCounts.rows) {
      countMap.set(`${r.cls}__${r.sec}`, {
        completedCount: r.completedCount,
        pendingRemarkCount: r.pendingRemarkCount,
      })
    }

    const data = stuRes.rows.map(r => {
      const key = `${r.className.trim().toLowerCase()}__${r.sectionName.trim().toLowerCase()}`
      const c = countMap.get(key) || { completedCount: 0, pendingRemarkCount: 0 }
      const completedCount = Math.min(r.studentCount, c.completedCount)
      const pendingCount = Math.max(0, r.studentCount - completedCount)
      return {
        classId: r.classId || null,
        sectionId: r.sectionId || null,
        className: r.className,
        sectionName: r.sectionName,
        studentCount: r.studentCount,
        totalCount: r.studentCount,
        completedCount,
        pendingCount,
      }
    })

    return NextResponse.json({
      success: true,
      date,
      count: data.length,
      data,
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
