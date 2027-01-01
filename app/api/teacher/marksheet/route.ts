import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { resolveClassAndSection } from '@/lib/class-section-resolver'
import {
  findClassTeacherFor,
  resolveTeacherInstitutionId,
  seedDefaultExaminations,
} from '@/lib/teacher-marksheet'

export async function GET(req: NextRequest) {
  try {
    const { institutionId } = await resolveTeacherInstitutionId(req)
    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId is required (or pass Teacher Bearer token)' },
        { status: 400 }
      )
    }

    await seedDefaultExaminations(institutionId)

    const sp = req.nextUrl.searchParams
    const examParam = (sp.get('examinationId') || '').trim()

    const examsRes = await pool.query(
      `SELECT
        id::text AS id,
        id::text AS "examinationId",
        name,
        session,
        exam_type AS "examType",
        max_marks::float AS "maxMarks",
        passing_marks::float AS "passingMarks"
       FROM institute_examinations
       WHERE institution_id = $1
       ORDER BY created_at ASC`,
      [institutionId]
    )

    const selectedExam =
      examsRes.rows.find(e => e.id === examParam) || examsRes.rows[0] || null
    const examinationId = selectedExam?.id || ''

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

    const [classRes, subRes, marksRes] = await Promise.all([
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
        `SELECT id::text AS id, name
         FROM institute_subjects
         WHERE institution_id = $1`,
        [institutionId]
      ).catch(() => ({ rows: [] as any[] })),
      examinationId
        ? pool.query(
            `SELECT
              COALESCE(NULLIF(m.class_id, ''), c.id::text) AS "classId",
              COALESCE(NULLIF(m.section_id, ''), sec.id::text) AS "sectionId",
              m.subject_id AS "subjectId",
              COUNT(DISTINCT m.student_id)::int AS "enteredCount"
             FROM institute_exam_marks m
             LEFT JOIN institute_students s ON s.id::text = m.student_id
             LEFT JOIN institute_classes c
               ON c.institution_id = m.institution_id
              AND LOWER(TRIM(c.name)) = LOWER(TRIM(COALESCE(s.class_name, '')))
             LEFT JOIN institute_sections sec
               ON sec.institution_id = m.institution_id
              AND sec.class_id = c.id
              AND LOWER(TRIM(sec.name)) = LOWER(TRIM(COALESCE(NULLIF(s.section_name, ''), 'A')))
             WHERE m.institution_id = $1 AND m.examination_id::text = $2 AND m.is_generated = true
             GROUP BY 1, 2, m.subject_id`,
            [institutionId, examinationId]
          ).catch(() => ({ rows: [] as any[] }))
        : Promise.resolve({ rows: [] as any[] }),
    ])

    const generatedByClass = new Map<string, Set<string>>()
    for (const m of marksRes.rows) {
      const key = `${m.classId || ''}__${m.sectionId || ''}`
      if (!generatedByClass.has(key)) generatedByClass.set(key, new Set())
      if (m.enteredCount > 0) generatedByClass.get(key)!.add(m.subjectId)
    }

    const data = await Promise.all(
      classRes.rows.map(async r => {
        const totalSubjects = subRes.rows.length
        const key = `${r.classId || ''}__${r.sectionId || ''}`
        const generatedSubjects = Math.min(totalSubjects, generatedByClass.get(key)?.size ?? 0)
        const pendingSubjects = Math.max(0, totalSubjects - generatedSubjects)
        const progressPercent =
          totalSubjects > 0 ? Math.round((generatedSubjects / totalSubjects) * 100) : 0
        const ct = await findClassTeacherFor(institutionId, r.className, r.sectionName)

        return {
          classId: r.classId || null,
          sectionId: r.sectionId || null,
          className: r.className,
          sectionName: r.sectionName,
          classTeacherId: ct.id,
          classTeacherName: ct.name,
          studentCount: r.studentCount,
          totalSubjects,
          generatedSubjects,
          pendingSubjects,
          progressPercent,
          status: pendingSubjects === 0 && totalSubjects > 0 ? 'Generated' : 'Pending',
        }
      })
    )

    const totalClasses = data.length
    const totalStudents = data.reduce((s, r) => s + r.studentCount, 0)
    const generatedSubjectsCount = data.reduce((s, r) => s + r.generatedSubjects, 0)
    const pendingSubjectsCount = data.reduce((s, r) => s + r.pendingSubjects, 0)

    return NextResponse.json({
      success: true,
      selectedExamination: selectedExam,
      examinations: examsRes.rows,
      summary: {
        totalClasses,
        totalStudents,
        generatedSubjectsCount,
        pendingSubjectsCount,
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
