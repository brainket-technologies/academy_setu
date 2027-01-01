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
    const date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : ''

    const resolvedCS = await resolveClassAndSection(institutionId, {
      classId: sp.get('classId'),
      sectionId: sp.get('sectionId'),
      className: sp.get('className'),
      sectionName: sp.get('sectionName'),
    })

    const stuParams: any[] = [institutionId]
    const stuConditions: string[] = ['s.institution_id::text = $1', "COALESCE(s.class_name, '') <> ''"]

    if (resolvedCS.className && resolvedCS.className.toLowerCase() !== 'all classes') {
      stuParams.push(resolvedCS.className)
      stuConditions.push(`LOWER(TRIM(s.class_name)) = LOWER(TRIM($${stuParams.length}))`)
    }
    if (resolvedCS.sectionName && resolvedCS.sectionName.toLowerCase() !== 'all sections') {
      stuParams.push(resolvedCS.sectionName)
      stuConditions.push(`LOWER(TRIM(COALESCE(NULLIF(s.section_name, ''), 'A'))) = LOWER(TRIM($${stuParams.length}))`)
    }

    const hwParams: any[] = [institutionId]
    const hwConditions: string[] = ['h.institution_id = $1']
    if (date) {
      hwParams.push(date)
      hwConditions.push(`h.homework_date = $${hwParams.length}::date`)
    }
    if (resolvedCS.className && resolvedCS.className.toLowerCase() !== 'all classes') {
      hwParams.push(resolvedCS.className)
      hwConditions.push(`LOWER(TRIM(h.class_name)) = LOWER(TRIM($${hwParams.length}))`)
    }
    if (resolvedCS.sectionName && resolvedCS.sectionName.toLowerCase() !== 'all sections') {
      hwParams.push(resolvedCS.sectionName)
      hwConditions.push(`LOWER(TRIM(COALESCE(NULLIF(h.section_name, ''), 'A'))) = LOWER(TRIM($${hwParams.length}))`)
    }

    const [stuRes, hwRes, teacherRes] = await Promise.all([
      pool.query(
        `SELECT
          c.id::text AS "classId",
          sec.id::text AS "sectionId",
          COALESCE(s.class_name, '') AS "className",
          COALESCE(NULLIF(s.section_name, ''), 'A') AS "sectionName",
          COUNT(s.id)::int AS "studentCount"
         FROM institute_students s
         LEFT JOIN institute_classes c
           ON c.institution_id = s.institution_id::text
          AND LOWER(TRIM(c.name)) = LOWER(TRIM(s.class_name))
         LEFT JOIN institute_sections sec
           ON sec.institution_id = s.institution_id::text
          AND sec.class_id = c.id
          AND LOWER(TRIM(sec.name)) = LOWER(TRIM(COALESCE(NULLIF(s.section_name, ''), 'A')))
         WHERE ${stuConditions.join(' AND ')}
         GROUP BY c.id, sec.id, COALESCE(s.class_name, ''), COALESCE(NULLIF(s.section_name, ''), 'A')
         ORDER BY "className" ASC, "sectionName" ASC`,
        stuParams
      ),
      pool.query(
        `SELECT
          LOWER(TRIM(h.class_name)) AS cls,
          LOWER(TRIM(COALESCE(NULLIF(h.section_name, ''), 'A'))) AS sec,
          COUNT(DISTINCT h.id)::int AS "totalAssigned",
          COUNT(r.id)::int AS "totalRemarks",
          COUNT(CASE WHEN LOWER(r.status) = 'completed' THEN 1 END)::int AS "completedCount",
          COUNT(CASE WHEN LOWER(r.status) = 'not completed' THEN 1 END)::int AS "notCompletedCount",
          COUNT(CASE WHEN LOWER(r.status) = 'rescheduled' THEN 1 END)::int AS "rescheduledCount"
         FROM institute_homeworks h
         LEFT JOIN institute_homework_remarks r ON r.homework_id::text = h.id::text
         WHERE ${hwConditions.join(' AND ')}
         GROUP BY 1, 2`,
        hwParams
      ).catch(() => ({ rows: [] as any[] })),
      pool.query(
        `SELECT id::text AS id, COALESCE(name, '') AS name, COALESCE(assigned_classes::text, '') AS "assignedClasses"
         FROM institute_teachers
         WHERE institution_id::text = $1
         ORDER BY created_at ASC`,
        [institutionId]
      ).catch(() => ({ rows: [] as any[] })),
    ])

    const hwMap = new Map<string, any>()
    for (const r of hwRes.rows) {
      hwMap.set(`${r.cls}__${r.sec}`, r)
    }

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

    const data = stuRes.rows.map(r => {
      const key = `${r.className.trim().toLowerCase()}__${r.sectionName.trim().toLowerCase()}`
      const hw = hwMap.get(key) || {
        totalAssigned: 0,
        totalRemarks: 0,
        completedCount: 0,
        notCompletedCount: 0,
        rescheduledCount: 0,
      }
      const ct = findClassTeacher(r.className, r.sectionName)
      const assignedCount = hw.totalAssigned > 0 ? r.studentCount : 0
      const pendingCount = Math.max(
        0,
        assignedCount - (hw.completedCount + hw.notCompletedCount + hw.rescheduledCount)
      )

      return {
        classId: r.classId || null,
        sectionId: r.sectionId || null,
        className: r.className,
        sectionName: r.sectionName,
        classTeacherId: ct.id || null,
        classTeacherName: ct.name || '',
        studentCount: r.studentCount,
        assignedCount,
        totalAssigned: hw.totalAssigned,
        totalRemarks: hw.totalRemarks,
        completedCount: hw.completedCount,
        notCompletedCount: hw.notCompletedCount,
        rescheduledCount: hw.rescheduledCount,
        pendingCount,
      }
    })

    const totalAssigned = data.reduce((s, r) => s + r.totalAssigned, 0)
    const totalRemarks = data.reduce((s, r) => s + r.totalRemarks, 0)
    const completedCount = data.reduce((s, r) => s + r.completedCount, 0)
    const notCompletedCount = data.reduce((s, r) => s + r.notCompletedCount, 0)
    const rescheduledCount = data.reduce((s, r) => s + r.rescheduledCount, 0)

    return NextResponse.json({
      success: true,
      date: date || null,
      summary: {
        totalAssigned,
        totalRemarks,
        completedCount,
        notCompletedCount,
        rescheduledCount,
        completionRate: totalRemarks > 0 ? Math.round((completedCount / totalRemarks) * 100) : 0,
      },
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
