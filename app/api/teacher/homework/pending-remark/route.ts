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
    const rawDate = (sp.get('date') || '').trim()
    const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
      ? rawDate
      : new Date().toISOString().split('T')[0]

    const resolvedCS = await resolveClassAndSection(institutionId, {
      classId: sp.get('classId'),
      sectionId: sp.get('sectionId'),
      className: sp.get('className'),
      sectionName: sp.get('sectionName'),
    })

    const params: any[] = [institutionId, date]
    const classConditions: string[] = []
    if (resolvedCS.className && resolvedCS.className.toLowerCase() !== 'all classes') {
      params.push(resolvedCS.className)
      classConditions.push(`LOWER(TRIM(h.class_name)) = LOWER(TRIM($${params.length}))`)
    }
    if (resolvedCS.sectionName && resolvedCS.sectionName.toLowerCase() !== 'all sections') {
      params.push(resolvedCS.sectionName)
      classConditions.push(`LOWER(TRIM(COALESCE(NULLIF(h.section_name, ''), 'A'))) = LOWER(TRIM($${params.length}))`)
    }
    const extraFilter = classConditions.length > 0 ? `AND ${classConditions.join(' AND ')}` : ''

    const [res, teacherRes] = await Promise.all([
      pool.query(
        `WITH stu_counts AS (
          SELECT
            LOWER(TRIM(COALESCE(class_name, ''))) AS cls,
            LOWER(TRIM(COALESCE(NULLIF(section_name, ''), 'A'))) AS sec,
            COUNT(*)::int AS cnt
          FROM institute_students
          WHERE institution_id::text = $1 AND COALESCE(class_name, '') <> ''
          GROUP BY 1, 2
        ),
        hw_status AS (
          SELECT
            h.id::text AS hw_id,
            h.class_name,
            COALESCE(NULLIF(h.section_name, ''), 'A') AS section_name,
            LOWER(TRIM(h.class_name)) AS cls,
            LOWER(TRIM(COALESCE(NULLIF(h.section_name, ''), 'A'))) AS sec,
            COALESCE(sc.cnt, 0) AS class_student_count,
            CASE
              WHEN LOWER(COALESCE(h.assign_to, '')) = 'specific students'
                   AND jsonb_typeof(COALESCE(h.student_ids, '[]'::jsonb)) = 'array'
                   AND jsonb_array_length(COALESCE(h.student_ids, '[]'::jsonb)) > 0
              THEN jsonb_array_length(h.student_ids)
              ELSE COALESCE(sc.cnt, 0)
            END AS target_students,
            COUNT(DISTINCT r.student_id)::int AS remarked_count
          FROM institute_homeworks h
          LEFT JOIN stu_counts sc
            ON sc.cls = LOWER(TRIM(h.class_name))
           AND sc.sec = LOWER(TRIM(COALESCE(NULLIF(h.section_name, ''), 'A')))
          LEFT JOIN institute_homework_remarks r
            ON r.homework_id::text = h.id::text
          WHERE h.institution_id = $1
            AND h.homework_date = $2::date
            ${extraFilter}
          GROUP BY h.id, h.class_name, h.section_name, h.assign_to, h.student_ids, sc.cnt
        )
        SELECT
          c.id::text AS "classId",
          sec.id::text AS "sectionId",
          MAX(hs.class_name) AS "className",
          MAX(hs.section_name) AS "sectionName",
          MAX(hs.class_student_count)::int AS "studentCount",
          COUNT(*)::int AS "pendingHomeworkCount",
          SUM(GREATEST(0, hs.target_students - hs.remarked_count))::int AS "pendingRemarksCount"
        FROM hw_status hs
        LEFT JOIN institute_classes c
          ON c.institution_id = $1
         AND LOWER(TRIM(c.name)) = hs.cls
        LEFT JOIN institute_sections sec
          ON sec.institution_id = $1
         AND sec.class_id = c.id
         AND LOWER(TRIM(sec.name)) = hs.sec
        WHERE (hs.target_students = 0 AND hs.remarked_count = 0)
           OR (hs.target_students > 0 AND hs.remarked_count < hs.target_students)
        GROUP BY c.id, sec.id, hs.cls, hs.sec
        ORDER BY "className" ASC, "sectionName" ASC`,
        params
      ).catch(() => ({ rows: [] as any[] })),
      pool.query(
        `SELECT id::text AS id, COALESCE(name, '') AS name, COALESCE(assigned_classes::text, '') AS "assignedClasses"
         FROM institute_teachers
         WHERE institution_id::text = $1
         ORDER BY created_at ASC`,
        [institutionId]
      ).catch(() => ({ rows: [] as any[] })),
    ])

    const findClassTeacher = (cls: string, sec: string) => {
      const clsLower = (cls || '').toLowerCase()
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

    const dtObj = new Date(`${date}T00:00:00Z`)
    const displayDate = Number.isNaN(dtObj.getTime())
      ? date
      : `${String(dtObj.getUTCDate()).padStart(2, '0')} ${dtObj.toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' })} ${dtObj.getUTCFullYear()} (${dtObj.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' })})`

    const data = res.rows.map(r => {
      const ct = findClassTeacher(r.className, r.sectionName)
      return {
        classId: r.classId || null,
        sectionId: r.sectionId || null,
        className: r.className,
        sectionName: r.sectionName,
        studentCount: r.studentCount,
        classTeacherId: ct.id || null,
        classTeacherName: ct.name || '',
        pendingHomeworkCount: r.pendingHomeworkCount,
        pendingRemarksCount: r.pendingRemarksCount,
      }
    })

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
