import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { resolveClassAndSection, resolveSubjectByIdOrName } from '@/lib/class-section-resolver'
import {
  computeGrade,
  resolveTeacherInstitutionId,
  seedDefaultExaminations,
} from '@/lib/teacher-marksheet'

export async function POST(req: NextRequest) {
  try {
    const auth = await resolveTeacherInstitutionId(req)
    const body = await req.json()

    const institutionId = (body.institutionId || auth.institutionId || '').trim()
    const teacherId = (body.teacherId || auth.teacherId || '').trim()
    const examinationId = (body.examinationId || '').trim()
    const marksInput = Array.isArray(body.marks) ? body.marks : []

    if (!institutionId || !examinationId || marksInput.length === 0) {
      return NextResponse.json(
        { success: false, error: 'institutionId, examinationId, and marks[] are required' },
        { status: 400 }
      )
    }

    await seedDefaultExaminations(institutionId)

    const examRes = await pool.query(
      `SELECT id::text AS id, name, session, max_marks::float AS "maxMarks", passing_marks::float AS "passingMarks"
       FROM institute_examinations
       WHERE id::text = $1 AND institution_id = $2
       LIMIT 1`,
      [examinationId, institutionId]
    )
    if (examRes.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Examination not found' },
        { status: 404 }
      )
    }
    const exam = examRes.rows[0]

    const resolvedCS = await resolveClassAndSection(institutionId, {
      classId: body.classId,
      sectionId: body.sectionId,
      className: body.className,
      sectionName: body.sectionName,
    })
    const resolvedSub = await resolveSubjectByIdOrName(institutionId, {
      subjectId: body.subjectId,
      subject: body.subject,
    })

    if (!resolvedSub.subjectId) {
      return NextResponse.json(
        { success: false, error: 'subjectId (or subject) is required' },
        { status: 400 }
      )
    }

    const defaultMaxMarks = Number(body.maxMarks ?? exam.maxMarks ?? 100)
    const passingMarks = Number(body.passingMarks ?? exam.passingMarks ?? 33)

    let savedCount = 0
    const savedStudentIds: string[] = []

    for (const item of marksInput) {
      const studentId = String(item?.studentId || '').trim()
      if (!studentId) continue
      const maxMarks = Number(item?.maxMarks ?? defaultMaxMarks)
      const obtainedMarks = Number(item?.obtainedMarks ?? 0)

      await pool.query(
        `INSERT INTO institute_exam_marks (
           institution_id, examination_id, class_id, section_id, subject_id,
           student_id, max_marks, passing_marks, obtained_marks, teacher_id, is_generated, updated_at
         ) VALUES ($1, $2::uuid, $3, $4, $5, $6, $7, $8, $9, $10, true, NOW())
         ON CONFLICT (examination_id, subject_id, student_id)
         DO UPDATE SET
           class_id = EXCLUDED.class_id,
           section_id = EXCLUDED.section_id,
           max_marks = EXCLUDED.max_marks,
           passing_marks = EXCLUDED.passing_marks,
           obtained_marks = EXCLUDED.obtained_marks,
           teacher_id = EXCLUDED.teacher_id,
           is_generated = true,
           updated_at = NOW()`,
        [
          institutionId,
          examinationId,
          resolvedCS.classId || '',
          resolvedCS.sectionId || '',
          resolvedSub.subjectId,
          studentId,
          maxMarks,
          passingMarks,
          obtainedMarks,
          teacherId,
        ]
      )
      savedCount++
      savedStudentIds.push(studentId)
    }

    // Sync each student's aggregated exam marks into student_marksheets for Student App
    for (const studentId of savedStudentIds) {
      const allSubMarks = await pool.query(
        `SELECT
          m.subject_id,
          COALESCE(sub.name, 'Subject') AS subject_name,
          m.obtained_marks::float AS obtained,
          m.max_marks::float AS max_m
         FROM institute_exam_marks m
         LEFT JOIN institute_subjects sub ON sub.id::text = m.subject_id
         WHERE m.institution_id = $1 AND m.examination_id::text = $2 AND m.student_id = $3`,
        [institutionId, examinationId, studentId]
      )

      const subjectsJson = allSubMarks.rows.map(r => {
        const pct = r.max_m > 0 ? (r.obtained / r.max_m) * 100 : 0
        return {
          subjectId: r.subject_id,
          subject: r.subject_name,
          obtainedMarks: r.obtained,
          maxMarks: r.max_m,
          grade: computeGrade(pct).grade,
        }
      })

      const overallMarks = subjectsJson.reduce((s, x) => s + x.obtainedMarks, 0)
      const totalMax = subjectsJson.reduce((s, x) => s + x.maxMarks, 0)
      const percentage = totalMax > 0 ? Number(((overallMarks / totalMax) * 100).toFixed(2)) : 0
      const { grade, performance } = computeGrade(percentage)
      const marksheetNo = `MS-${exam.session.replace(/[^0-9]/g, '')}-${studentId.slice(0, 6).toUpperCase()}`
      const issuedDate = new Date().toISOString().slice(0, 10)

      const existingMs = await pool.query(
        `SELECT id FROM student_marksheets
         WHERE institution_id = $1 AND student_id = $2 AND session = $3 AND LOWER(exam_name) = LOWER($4)
         LIMIT 1`,
        [institutionId, studentId, exam.session, exam.name]
      )

      if (existingMs.rows.length > 0) {
        await pool.query(
          `UPDATE student_marksheets
           SET subjects = $1::jsonb,
               overall_marks = $2,
               max_marks = $3,
               percentage = $4,
               grade = $5,
               performance = $6,
               issued_date = $7
           WHERE id = $8`,
          [
            JSON.stringify(subjectsJson),
            overallMarks,
            totalMax,
            percentage,
            grade,
            performance,
            issuedDate,
            existingMs.rows[0].id,
          ]
        )
      } else {
        await pool.query(
          `INSERT INTO student_marksheets (
             institution_id, student_id, session, exam_name, marksheet_no, issued_date,
             subjects, overall_marks, max_marks, percentage, rank, grade, performance
           ) VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9, $10, 1, $11, $12)`,
          [
            institutionId,
            studentId,
            exam.session,
            exam.name,
            marksheetNo,
            issuedDate,
            JSON.stringify(subjectsJson),
            overallMarks,
            totalMax,
            percentage,
            grade,
            performance,
          ]
        )
      }
    }

    const totalObtained = marksInput.reduce((s: number, m: any) => s + Number(m?.obtainedMarks ?? 0), 0)
    const totalMaxEntered = marksInput.reduce(
      (s: number, m: any) => s + Number(m?.maxMarks ?? defaultMaxMarks),
      0
    )
    const classAvgPercent =
      totalMaxEntered > 0 ? Number(((totalObtained / totalMaxEntered) * 100).toFixed(1)) : 0
    const highestMarks = marksInput.reduce(
      (mx: number, m: any) => Math.max(mx, Number(m?.obtainedMarks ?? 0)),
      0
    )

    return NextResponse.json({
      success: true,
      message: `Marksheet generated for ${savedCount} student(s)`,
      examinationId,
      examName: exam.name,
      classId: resolvedCS.classId || null,
      sectionId: resolvedCS.sectionId || null,
      subjectId: resolvedSub.subjectId,
      subjectName: resolvedSub.subjectName,
      maxMarks: defaultMaxMarks,
      savedCount,
      classAvgPercent,
      highestMarks,
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
