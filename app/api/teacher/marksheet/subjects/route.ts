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
    const statusFilter = (sp.get('status') || 'All').trim().toLowerCase()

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

    const [examRes, stuRes, subRes, teacherRes, ct] = await Promise.all([
      examParam
        ? pool.query(
            `SELECT id::text AS id, name, session, exam_type AS "examType", max_marks::float AS "maxMarks", passing_marks::float AS "passingMarks"
             FROM institute_examinations WHERE id::text = $1 LIMIT 1`,
            [examParam]
          )
        : pool.query(
            `SELECT id::text AS id, name, session, exam_type AS "examType", max_marks::float AS "maxMarks", passing_marks::float AS "passingMarks"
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
      pool.query(
        `SELECT id::text AS id, name, COALESCE(subjects_taught::text, '') AS "subjectsTaught"
         FROM institute_teachers
         WHERE institution_id::text = $1
         ORDER BY created_at ASC`,
        [institutionId]
      ).catch(() => ({ rows: [] as any[] })),
      findClassTeacherFor(institutionId, resolvedCS.className, resolvedCS.sectionName || 'A'),
    ])

    const exam = examRes.rows[0] || {
      id: '',
      name: 'Term 1 Exam (2026-27)',
      session: '2026-27',
      examType: 'Term',
      maxMarks: 100,
      passingMarks: 33,
    }
    const totalStudents = stuRes.rows[0]?.cnt ?? 0

    const marksStatsRes = exam.id
      ? await pool.query(
          `SELECT
            m.subject_id AS "subjectId",
            COUNT(DISTINCT m.student_id)::int AS "marksEnteredCount",
            MAX(m.max_marks)::float AS "maxMarks",
            MAX(m.passing_marks)::float AS "passingMarks",
            ROUND(AVG(CASE WHEN m.max_marks > 0 THEN (m.obtained_marks / m.max_marks) * 100 ELSE 0 END)::numeric, 1)::float AS "classAvgPercent",
            COALESCE(MAX(m.obtained_marks), 0)::float AS "highestMarks"
           FROM institute_exam_marks m
           WHERE m.institution_id = $1
             AND m.examination_id::text = $2
             AND m.is_generated = true
             AND ($3 = '' OR m.class_id = $3)
             AND ($4 = '' OR m.section_id = $4)
           GROUP BY m.subject_id`,
          [institutionId, exam.id, resolvedCS.classId || '', resolvedCS.sectionId || '']
        ).catch(() => ({ rows: [] as any[] }))
      : { rows: [] as any[] }

    const statsMap = new Map<string, any>()
    for (const r of marksStatsRes.rows) statsMap.set(r.subjectId, r)

    const subjects = subRes.rows

    const allItems = subjects.map((sub, idx) => {
      const subLower = (sub.name || '').toLowerCase()
      const matchedTeacher =
        teacherRes.rows.find(t => String(t.subjectsTaught || '').toLowerCase().includes(subLower)) ||
        teacherRes.rows[idx % Math.max(1, teacherRes.rows.length)] ||
        null

      const st = statsMap.get(sub.id)
      const marksEnteredCount = st?.marksEnteredCount ?? 0
      const isGenerated = marksEnteredCount > 0 && (totalStudents === 0 || marksEnteredCount >= totalStudents)
      const progressPercent =
        totalStudents > 0 ? Math.min(100, Math.round((marksEnteredCount / totalStudents) * 100)) : isGenerated ? 100 : 0

      return {
        subjectId: sub.id,
        subjectName: sub.name,
        teacherId: matchedTeacher?.id || null,
        teacherName: matchedTeacher?.name || ct.name || '',
        maxMarks: st?.maxMarks ?? exam.maxMarks ?? 100,
        passingMarks: st?.passingMarks ?? exam.passingMarks ?? 33,
        totalStudents,
        marksEnteredCount,
        classAvgPercent: st?.classAvgPercent ?? 0,
        highestMarks: st?.highestMarks ?? 0,
        progressPercent,
        status: isGenerated ? 'Generated' : 'Pending',
      }
    })

    const generatedCount = allItems.filter(i => i.status === 'Generated').length
    const pendingCount = allItems.length - generatedCount

    const filtered = allItems.filter(item => {
      if (statusFilter === 'generated') return item.status === 'Generated'
      if (statusFilter === 'pending') return item.status === 'Pending'
      return true
    })

    return NextResponse.json({
      success: true,
      header: {
        examinationId: exam.id || null,
        examName: exam.name,
        examType: exam.examType,
        classId: resolvedCS.classId || null,
        sectionId: resolvedCS.sectionId || null,
        className: resolvedCS.className,
        sectionName: resolvedCS.sectionName || 'A',
        streamName: 'General / All Subjects',
        classTeacherName: ct.name,
      },
      counts: {
        allCount: allItems.length,
        generatedCount,
        pendingCount,
      },
      count: filtered.length,
      data: filtered,
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
