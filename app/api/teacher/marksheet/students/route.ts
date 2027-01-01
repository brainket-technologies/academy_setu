import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { resolveClassAndSection, resolveSubjectByIdOrName } from '@/lib/class-section-resolver'
import {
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
    const search = (sp.get('search') || '').trim().toLowerCase()

    const resolvedCS = await resolveClassAndSection(institutionId, {
      classId: sp.get('classId'),
      sectionId: sp.get('sectionId'),
      className: sp.get('className'),
      sectionName: sp.get('sectionName'),
    })
    const resolvedSub = await resolveSubjectByIdOrName(institutionId, {
      subjectId: sp.get('subjectId'),
      subject: sp.get('subject'),
    })

    if (!resolvedCS.className || !resolvedSub.subjectId) {
      return NextResponse.json(
        { success: false, error: 'classId (or className) and subjectId (or subject) are required' },
        { status: 400 }
      )
    }

    const examRes = examParam
      ? await pool.query(
          `SELECT id::text AS id, name, max_marks::float AS "maxMarks", passing_marks::float AS "passingMarks"
           FROM institute_examinations WHERE id::text = $1 LIMIT 1`,
          [examParam]
        )
      : await pool.query(
          `SELECT id::text AS id, name, max_marks::float AS "maxMarks", passing_marks::float AS "passingMarks"
           FROM institute_examinations WHERE institution_id = $1 ORDER BY created_at ASC LIMIT 1`,
          [institutionId]
        )

    const exam = examRes.rows[0] || {
      id: '',
      name: 'Term 1 Exam (2026-27)',
      maxMarks: 100,
      passingMarks: 33,
    }

    const stuParams: any[] = [institutionId, resolvedCS.className]
    let secClause = ''
    if (resolvedCS.sectionName && resolvedCS.sectionName.toLowerCase() !== 'all sections') {
      stuParams.push(resolvedCS.sectionName)
      secClause = `AND LOWER(TRIM(COALESCE(NULLIF(s.section_name, ''), 'A'))) = LOWER(TRIM($${stuParams.length}))`
    }

    const [stuRes, marksRes] = await Promise.all([
      pool.query(
        `SELECT
          s.id::text AS id,
          s.id::text AS "studentId",
          COALESCE(s.roll_no, '') AS "rollNo",
          COALESCE(s.name, '') AS name,
          COALESCE(s.admission_no, '') AS "admissionNo",
          s.avatar
         FROM institute_students s
         WHERE s.institution_id::text = $1
           AND LOWER(TRIM(COALESCE(s.class_name, ''))) = LOWER(TRIM($2))
           ${secClause}
         ORDER BY NULLIF(regexp_replace(COALESCE(s.roll_no, ''), '[^0-9]', '', 'g'), '')::int NULLS LAST, s.name ASC`,
        stuParams
      ),
      exam.id
        ? pool.query(
            `SELECT student_id, max_marks::float AS "maxMarks", obtained_marks::float AS "obtainedMarks", is_generated AS "isGenerated"
             FROM institute_exam_marks
             WHERE institution_id = $1 AND examination_id::text = $2 AND subject_id = $3`,
            [institutionId, exam.id, resolvedSub.subjectId]
          ).catch(() => ({ rows: [] as any[] }))
        : Promise.resolve({ rows: [] as any[] }),
    ])

    const marksMap = new Map<string, any>()
    for (const m of marksRes.rows) marksMap.set(m.student_id, m)

    let students = stuRes.rows.map(s => {
      const m = marksMap.get(s.studentId)
      return {
        id: s.id,
        studentId: s.studentId,
        rollNo: s.rollNo,
        name: s.name,
        admissionNo: s.admissionNo,
        avatar: s.avatar || null,
        maxMarks: m?.maxMarks ?? exam.maxMarks ?? 100,
        obtainedMarks: m ? m.obtainedMarks : null,
        isGenerated: Boolean(m?.isGenerated),
      }
    })

    if (search) {
      students = students.filter(
        s =>
          s.name.toLowerCase().includes(search) ||
          s.rollNo.toLowerCase().includes(search) ||
          s.admissionNo.toLowerCase().includes(search)
      )
    }

    return NextResponse.json({
      success: true,
      header: {
        examinationId: exam.id || null,
        examName: exam.name,
        classId: resolvedCS.classId || null,
        sectionId: resolvedCS.sectionId || null,
        className: resolvedCS.className,
        sectionName: resolvedCS.sectionName || 'A',
        subjectId: resolvedSub.subjectId,
        subjectName: resolvedSub.subjectName,
        maxMarks: exam.maxMarks ?? 100,
        passingMarks: exam.passingMarks ?? 33,
      },
      count: students.length,
      data: students,
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
