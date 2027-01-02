import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { resolveClassAndSection } from '@/lib/class-section-resolver'
import { findClassTeacherFor, resolveTeacherInstitutionId } from '@/lib/teacher-marksheet'
import { computeOfflineTestStatus, ensureOfflineTestTables } from '@/lib/teacher-offline-test'

export async function GET(req: NextRequest) {
  try {
    const { institutionId } = await resolveTeacherInstitutionId(req)
    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId is required (or pass Teacher Bearer token)' },
        { status: 400 }
      )
    }

    await ensureOfflineTestTables()
    const sp = req.nextUrl.searchParams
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

    const [stuRes, testsRes] = await Promise.all([
      pool.query(
        `SELECT
          c.id::text AS "classId",
          sec.id::text AS "sectionId",
          COALESCE(s.class_name, '') AS "className",
          COALESCE(NULLIF(s.section_name, ''), 'A') AS "sectionName",
          COUNT(s.id)::int AS "totalStudents",
          COUNT(CASE WHEN LOWER(COALESCE(s.gender, '')) = 'male' THEN 1 END)::int AS "boysCount",
          COUNT(CASE WHEN LOWER(COALESCE(s.gender, '')) = 'female' THEN 1 END)::int AS "girlsCount"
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
          t.id::text AS id,
          t.class_id AS "classId",
          t.section_id AS "sectionId",
          LOWER(TRIM(t.class_name)) AS cls,
          LOWER(TRIM(COALESCE(NULLIF(t.section_name, ''), 'A'))) AS sec,
          TO_CHAR(t.exam_date, 'YYYY-MM-DD') AS "examDate",
          COALESCE(t.room, '') AS room,
          COUNT(m.id)::int AS "marksEnteredCount"
         FROM institute_offline_tests t
         LEFT JOIN institute_offline_test_marks m ON m.test_id = t.id
         WHERE t.institution_id = $1
         GROUP BY t.id`,
        [institutionId]
      ).catch(() => ({ rows: [] as any[] })),
    ])

    const testStatsByClass = new Map<string, { scheduledCount: number; pendingMarksCount: number; room: string }>()
    for (const t of testsRes.rows) {
      const key = t.classId && t.sectionId ? `${t.classId}__${t.sectionId}` : `${t.cls}__${t.sec}`
      if (!testStatsByClass.has(key)) {
        testStatsByClass.set(key, { scheduledCount: 0, pendingMarksCount: 0, room: '' })
      }
      const entry = testStatsByClass.get(key)!
      entry.scheduledCount++
      if (computeOfflineTestStatus(t.examDate, t.marksEnteredCount) === 'Marks Pending') {
        entry.pendingMarksCount++
      }
      if (!entry.room && t.room) entry.room = t.room
    }

    const data = await Promise.all(
      stuRes.rows.map(async (r, idx) => {
        const idKey = `${r.classId || ''}__${r.sectionId || ''}`
        const nameKey = `${r.className.trim().toLowerCase()}__${r.sectionName.trim().toLowerCase()}`
        const stats = testStatsByClass.get(idKey) || testStatsByClass.get(nameKey) || {
          scheduledCount: 0,
          pendingMarksCount: 0,
          room: '',
        }
        const ct = await findClassTeacherFor(institutionId, r.className, r.sectionName)
        return {
          classId: r.classId || null,
          sectionId: r.sectionId || null,
          className: r.className,
          sectionName: r.sectionName,
          room: stats.room || `Room ${101 + idx}`,
          classTeacherId: ct.id,
          classTeacherName: ct.name,
          totalStudents: r.totalStudents,
          boysCount: r.boysCount,
          girlsCount: r.girlsCount,
          scheduledCount: stats.scheduledCount,
          pendingMarksCount: stats.pendingMarksCount,
        }
      })
    )

    return NextResponse.json({
      success: true,
      summary: {
        totalClasses: data.length,
        totalScheduled: data.reduce((s, r) => s + r.scheduledCount, 0),
        totalPendingMarks: data.reduce((s, r) => s + r.pendingMarksCount, 0),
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
