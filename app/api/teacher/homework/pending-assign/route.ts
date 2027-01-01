import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { resolveClassAndSection } from '@/lib/class-section-resolver'

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams
    const institutionId = (sp.get('institutionId') || '').trim()
    const date = (sp.get('date') || new Date().toISOString().split('T')[0]).trim()

    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId query param is required' },
        { status: 400 }
      )
    }

    const resolvedCS = await resolveClassAndSection(institutionId, {
      classId: sp.get('classId'),
      sectionId: sp.get('sectionId'),
      className: sp.get('className'),
      sectionName: sp.get('sectionName'),
    })

    const params: any[] = [institutionId, date]
    const extraConds: string[] = ["COALESCE(s.class_name, '') <> ''"]

    if (resolvedCS.className && resolvedCS.className.toLowerCase() !== 'all classes') {
      params.push(resolvedCS.className)
      extraConds.push(`LOWER(COALESCE(s.class_name, '')) = LOWER($${params.length})`)
    }
    if (resolvedCS.sectionName && resolvedCS.sectionName.toLowerCase() !== 'all sections') {
      params.push(resolvedCS.sectionName)
      extraConds.push(`LOWER(COALESCE(s.section_name, '')) = LOWER($${params.length})`)
    }

    const [res, teacherRes] = await Promise.all([
      pool.query(
        `SELECT
          c.id::text as "classId",
          sec.id::text as "sectionId",
          COALESCE(s.class_name, 'Unassigned') as "className",
          COALESCE(s.section_name, 'A') as "sectionName",
          COUNT(s.id)::int as "studentCount"
         FROM institute_students s
         LEFT JOIN institute_classes c
           ON c.institution_id = s.institution_id::text
          AND LOWER(TRIM(c.name)) = LOWER(TRIM(s.class_name))
         LEFT JOIN institute_sections sec
           ON sec.institution_id = s.institution_id::text
          AND sec.class_id = c.id
          AND LOWER(TRIM(sec.name)) = LOWER(TRIM(COALESCE(NULLIF(s.section_name, ''), 'A')))
         WHERE s.institution_id::text = $1
           AND ${extraConds.join(' AND ')}
           AND NOT EXISTS (
             SELECT 1 FROM institute_homeworks h
             WHERE h.institution_id = $1
               AND h.homework_date = $2::date
               AND LOWER(h.class_name) = LOWER(COALESCE(s.class_name, ''))
               AND LOWER(h.section_name) = LOWER(COALESCE(s.section_name, 'A'))
           )
         GROUP BY c.id, sec.id, COALESCE(s.class_name, 'Unassigned'), COALESCE(s.section_name, 'A')
         ORDER BY "className" ASC, "sectionName" ASC`,
        params
      ),
      pool.query(
        `SELECT id::text AS id, COALESCE(name, '') AS name, COALESCE(assigned_classes::text, '') AS "assignedClasses"
         FROM institute_teachers
         WHERE institution_id::text = $1
         ORDER BY created_at ASC`,
        [institutionId]
      ).catch(() => ({ rows: [] as any[] })),
    ])

    const findClassTeacher = (cls: string, sec: string) => {
      const clsLower = cls.toLowerCase()
      const secLower = (sec || 'A').toLowerCase()
      const exact = teacherRes.rows.find(t => {
        const ac = String(t.assignedClasses || '').toLowerCase()
        return ac.includes(clsLower) && (ac.includes(`section ${secLower}`) || ac.includes(`${clsLower} ${secLower}`) || ac.includes(`${clsLower}-${secLower}`))
      })
      if (exact) return exact
      const byClass = teacherRes.rows.find(t => String(t.assignedClasses || '').toLowerCase().includes(clsLower))
      if (byClass) return byClass
      return teacherRes.rows[0] || { id: null, name: '' }
    }

    const data = res.rows.map(r => {
      const ct = findClassTeacher(r.className, r.sectionName)
      return {
        ...r,
        classTeacherId: ct.id || null,
        classTeacherName: ct.name || '',
      }
    })

    const dtObj = new Date(`${date}T00:00:00Z`)
    const displayDate = Number.isNaN(dtObj.getTime())
      ? date
      : `${String(dtObj.getUTCDate()).padStart(2, '0')} ${dtObj.toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' })} ${dtObj.getUTCFullYear()} (${dtObj.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' })})`

    return NextResponse.json({
      success: true,
      date,
      displayDate,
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
