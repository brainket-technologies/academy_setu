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
    const examinationId = (sp.get('examinationId') || '').trim()

    const resolvedCS = await resolveClassAndSection(institutionId, {
      classId: sp.get('classId'),
      sectionId: sp.get('sectionId'),
      className: sp.get('className'),
      sectionName: sp.get('sectionName'),
    })

    if (!resolvedCS.className) {
      return NextResponse.json(
        { success: false, error: 'classId (or className) is required' },
        { status: 400 }
      )
    }

    const [examRes, stuRes, subRes, marksRes, ct] = await Promise.all([
      examinationId
        ? pool.query(
            `SELECT id::text AS id, name, session, exam_type AS "examType"
             FROM institute_examinations WHERE id::text = $1 LIMIT 1`,
            [examinationId]
          )
        : pool.query(
            `SELECT id::text AS id, name, session, exam_type AS "examType"
             FROM institute_examinations WHERE institution_id = $1 ORDER BY created_at ASC LIMIT 1`,
            [institutionId]
          ),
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
      examinationId
        ? pool.query(
            `SELECT DISTINCT subject_id AS "subjectId"
             FROM institute_exam_marks
             WHERE institution_id = $1
               AND examination_id::text = $2
               AND is_generated = true
               AND ($3 = '' OR class_id = $3)
               AND ($4 = '' OR section_id = $4)`,
            [institutionId, examinationId, resolvedCS.classId || '', resolvedCS.sectionId || '']
          ).catch(() => ({ rows: [] as any[] }))
        : Promise.resolve({ rows: [] as any[] }),
      findClassTeacherFor(institutionId, resolvedCS.className, resolvedCS.sectionName || 'A'),
    ])

    const exam = examRes.rows[0] || null
    const enrolledStudents = stuRes.rows[0]?.cnt ?? 0
    const subjects = subRes.rows
    const generatedSet = new Set(marksRes.rows.map(r => r.subjectId))
    const totalSubjects = subjects.length
    const generatedSubjects = subjects.filter(s => generatedSet.has(s.id)).length
    const pendingSubjects = Math.max(0, totalSubjects - generatedSubjects)
    const progressPercent =
      totalSubjects > 0 ? Math.round((generatedSubjects / totalSubjects) * 100) : 0

    const streamItem = {
      id: 'general',
      code: 'GEN',
      name: 'General / All Subjects',
      totalSubjects,
      enrolledStudents,
      subjects: subjects.map(s => s.name),
      generatedSubjects,
      pendingSubjects,
      progressPercent,
    }

    return NextResponse.json({
      success: true,
      header: {
        examinationId: exam?.id || null,
        examName: exam?.name || '',
        classId: resolvedCS.classId || null,
        sectionId: resolvedCS.sectionId || null,
        className: resolvedCS.className,
        sectionName: resolvedCS.sectionName || 'A',
        enrolledStudents,
        classTeacherId: ct.id,
        classTeacherName: ct.name,
      },
      count: 1,
      data: [streamItem],
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
