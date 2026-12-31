import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'
import { resolveClassAndSection } from '@/lib/class-section-resolver'

async function resolveInstitutionId(req: NextRequest, bodyObj?: any): Promise<string> {
  if (bodyObj?.institutionId) return String(bodyObj.institutionId).trim()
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
    const rawBody = req.headers.get('content-type')?.includes('application/json')
      ? await req.json().catch(() => ({}))
      : {}
    const institutionId = await resolveInstitutionId(req, rawBody)
    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId is required (or pass Teacher Bearer token)' },
        { status: 400 }
      )
    }

    const classIdParam = (req.nextUrl.searchParams.get('classId') || rawBody?.classId || '').trim()
    const classNameParam = (req.nextUrl.searchParams.get('className') || rawBody?.className || '').trim()
    const resolvedCS = await resolveClassAndSection(institutionId, {
      classId: classIdParam,
      className: classNameParam,
    })

    const params: any[] = [institutionId]
    const conditions: string[] = ['s.institution_id::text = $1']

    if (resolvedCS.className && resolvedCS.className.toLowerCase() !== 'all classes') {
      params.push(resolvedCS.className)
      conditions.push(`LOWER(COALESCE(s.class_name, '')) = LOWER($${params.length})`)
    }

    const [res, teacherRes] = await Promise.all([
      pool.query(
        `SELECT
          sec.id::text as "sectionId",
          COALESCE(s.section_name, 'A') as "label",
          c.id::text as "classId",
          COALESCE(c.name, s.class_name, '') as "className",
          COUNT(*)::int as "studentCount"
         FROM institute_students s
         LEFT JOIN institute_classes c
           ON c.institution_id = s.institution_id::text
          AND LOWER(TRIM(c.name)) = LOWER(TRIM(s.class_name))
         LEFT JOIN institute_sections sec
           ON sec.institution_id = s.institution_id::text
          AND sec.class_id = c.id
          AND LOWER(TRIM(sec.name)) = LOWER(TRIM(COALESCE(NULLIF(s.section_name, ''), 'A')))
         WHERE ${conditions.join(' AND ')}
         GROUP BY sec.id, COALESCE(s.section_name, 'A'), c.id, COALESCE(c.name, s.class_name, '')
         ORDER BY "label" ASC`,
        params
      ),
      pool.query(
        `SELECT COALESCE(name, '') as name, COALESCE(assigned_classes::text, '') as "assignedClasses"
         FROM institute_teachers
         WHERE institution_id::text = $1
         ORDER BY created_at ASC`,
        [institutionId]
      ).catch(() => ({ rows: [] as any[] })),
    ])

    const findClassTeacher = (cls: string, sec: string): string => {
      if (!cls) return ''
      const clsLower = cls.toLowerCase()
      const secLower = (sec || 'A').toLowerCase()
      const exact = teacherRes.rows.find(t => {
        const ac = String(t.assignedClasses || '').toLowerCase()
        return ac.includes(clsLower) && (ac.includes(`section ${secLower}`) || ac.includes(`${clsLower} ${secLower}`) || ac.includes(`${clsLower}-${secLower}`))
      })
      if (exact) return exact.name
      const byClass = teacherRes.rows.find(t => String(t.assignedClasses || '').toLowerCase().includes(clsLower))
      if (byClass) return byClass.name
      return teacherRes.rows[0]?.name || ''
    }

    const data = res.rows.map(r => ({
      ...r,
      classTeacherName: findClassTeacher(r.className, r.label),
    }))

    return NextResponse.json({
      success: true,
      classId: resolvedCS.classId || null,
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
