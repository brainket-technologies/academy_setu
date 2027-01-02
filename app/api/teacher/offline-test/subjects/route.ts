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
    const search = (sp.get('search') || '').trim().toLowerCase()

    const resolvedCS = await resolveClassAndSection(institutionId, {
      classId: sp.get('classId'),
      sectionId: sp.get('sectionId'),
      className: sp.get('className'),
      sectionName: sp.get('sectionName'),
    })

    if (!resolvedCS.classId && !resolvedCS.className) {
      return NextResponse.json(
        { success: false, error: 'classId (and sectionId) are required' },
        { status: 400 }
      )
    }

    const [stuRes, subRes, teacherRes, testsRes, ct] = await Promise.all([
      pool.query(
        `SELECT COUNT(*)::int AS cnt
         FROM institute_students
         WHERE institution_id::text = $1
           AND LOWER(TRIM(COALESCE(class_name, ''))) = LOWER(TRIM($2))
           AND ($3 = '' OR LOWER(TRIM(COALESCE(NULLIF(section_name, ''), 'A'))) = LOWER(TRIM($3)))`,
        [institutionId, resolvedCS.className, resolvedCS.sectionName || '']
      ),
      pool.query(
        `SELECT id::text AS id, name
         FROM institute_subjects
         WHERE institution_id = $1
         ORDER BY name ASC`,
        [institutionId]
      ),
      pool.query(
        `SELECT id::text AS id, name, COALESCE(subjects_taught::text, '') AS "subjectsTaught"
         FROM institute_teachers
         WHERE institution_id::text = $1
         ORDER BY created_at ASC`,
        [institutionId]
      ).catch(() => ({ rows: [] as any[] })),
      pool.query(
        `SELECT
          t.id::text AS id,
          t.subject_id AS "subjectId",
          TO_CHAR(t.exam_date, 'YYYY-MM-DD') AS "examDate",
          COUNT(m.id)::int AS "marksEnteredCount"
         FROM institute_offline_tests t
         LEFT JOIN institute_offline_test_marks m ON m.test_id = t.id
         WHERE t.institution_id = $1
           AND ($2 = '' OR t.class_id = $2)
           AND ($3 = '' OR t.section_id = $3)
         GROUP BY t.id`,
        [institutionId, resolvedCS.classId || '', resolvedCS.sectionId || '']
      ).catch(() => ({ rows: [] as any[] })),
      findClassTeacherFor(institutionId, resolvedCS.className, resolvedCS.sectionName || 'A'),
    ])

    const testMap = new Map<string, { testsCount: number; pendingMarksCount: number }>()
    for (const t of testsRes.rows) {
      if (!testMap.has(t.subjectId)) {
        testMap.set(t.subjectId, { testsCount: 0, pendingMarksCount: 0 })
      }
      const entry = testMap.get(t.subjectId)!
      entry.testsCount++
      if (computeOfflineTestStatus(t.examDate, t.marksEnteredCount) === 'Marks Pending') {
        entry.pendingMarksCount++
      }
    }

    let subjects = subRes.rows.map((sub, idx) => {
      const subLower = (sub.name || '').toLowerCase()
      const matchedTeacher =
        teacherRes.rows.find(t => String(t.subjectsTaught || '').toLowerCase().includes(subLower)) ||
        teacherRes.rows[idx % Math.max(1, teacherRes.rows.length)] ||
        null

      const codePrefix = (sub.name || 'SUB').replace(/[^A-Za-z]/g, '').slice(0, 4).toUpperCase() || 'SUB'
      const subjectCode = `${codePrefix}-${101 + idx}`
      const st = testMap.get(sub.id) || { testsCount: 0, pendingMarksCount: 0 }

      return {
        subjectId: sub.id,
        subjectName: sub.name,
        subjectCode,
        teacherId: matchedTeacher?.id || ct.id || null,
        teacherName: matchedTeacher?.name || ct.name || '',
        testsCount: st.testsCount,
        pendingMarksCount: st.pendingMarksCount,
      }
    })

    if (search) {
      subjects = subjects.filter(
        s => s.subjectName.toLowerCase().includes(search) || s.subjectCode.toLowerCase().includes(search)
      )
    }

    return NextResponse.json({
      success: true,
      header: {
        classId: resolvedCS.classId || null,
        sectionId: resolvedCS.sectionId || null,
        className: resolvedCS.className,
        sectionName: resolvedCS.sectionName || 'A',
        classTeacherId: ct.id,
        classTeacherName: ct.name,
        totalStudents: stuRes.rows[0]?.cnt ?? 0,
      },
      count: subjects.length,
      data: subjects,
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
