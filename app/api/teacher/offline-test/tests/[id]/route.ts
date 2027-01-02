import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { resolveClassAndSection, resolveSubjectByIdOrName } from '@/lib/class-section-resolver'
import { resolveTeacherInstitutionId } from '@/lib/teacher-marksheet'
import {
  computeOfflineTestStatus,
  ensureOfflineTestTables,
  formatDisplayDate,
} from '@/lib/teacher-offline-test'

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    await ensureOfflineTestTables()

    const res = await pool.query(
      `SELECT
        t.id::text AS id,
        t.id::text AS "testId",
        t.institution_id AS "institutionId",
        t.class_id AS "classId",
        t.section_id AS "sectionId",
        t.class_name AS "className",
        t.section_name AS "sectionName",
        t.subject_id AS "subjectId",
        t.subject_name AS "subjectName",
        t.teacher_id AS "teacherId",
        t.title,
        TO_CHAR(t.exam_date, 'YYYY-MM-DD') AS "examDate",
        t.start_time AS "startTime",
        t.end_time AS "endTime",
        t.max_marks::float AS "maxMarks",
        t.pass_marks::float AS "passMarks",
        t.room,
        t.invigilator_name AS "invigilatorName",
        t.syllabus,
        t.question_paper_name AS "questionPaperName",
        t.question_paper_url AS "questionPaperUrl",
        COUNT(m.id)::int AS "marksEnteredCount",
        t.created_at AS "createdAt"
       FROM institute_offline_tests t
       LEFT JOIN institute_offline_test_marks m ON m.test_id = t.id
       WHERE t.id::text = $1
       GROUP BY t.id
       LIMIT 1`,
      [id]
    )

    if (res.rows.length === 0) {
      return NextResponse.json({ success: false, error: 'Offline test not found' }, { status: 404 })
    }

    const row = res.rows[0]
    return NextResponse.json({
      success: true,
      data: {
        ...row,
        displayDate: formatDisplayDate(row.examDate),
        status: computeOfflineTestStatus(row.examDate, row.marksEnteredCount),
      },
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}

async function handleUpdate(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const auth = await resolveTeacherInstitutionId(req)
    const body = await req.json()
    await ensureOfflineTestTables()

    const existingRes = await pool.query(
      `SELECT * FROM institute_offline_tests WHERE id::text = $1 LIMIT 1`,
      [id]
    )
    if (existingRes.rows.length === 0) {
      return NextResponse.json({ success: false, error: 'Offline test not found' }, { status: 404 })
    }
    const cur = existingRes.rows[0]
    const institutionId = String(body.institutionId || auth.institutionId || cur.institution_id).trim()

    let classId = cur.class_id
    let sectionId = cur.section_id
    let className = cur.class_name
    let sectionName = cur.section_name
    if (body.classId || body.sectionId) {
      const resolvedCS = await resolveClassAndSection(institutionId, {
        classId: body.classId || cur.class_id,
        sectionId: body.sectionId || cur.section_id,
      })
      if (resolvedCS.classId) classId = resolvedCS.classId
      if (resolvedCS.sectionId) sectionId = resolvedCS.sectionId
      if (resolvedCS.className) className = resolvedCS.className
      if (resolvedCS.sectionName) sectionName = resolvedCS.sectionName
    }

    let subjectId = cur.subject_id
    let subjectName = cur.subject_name
    if (body.subjectId) {
      const resolvedSub = await resolveSubjectByIdOrName(institutionId, { subjectId: body.subjectId })
      if (resolvedSub.subjectId) subjectId = resolvedSub.subjectId
      if (resolvedSub.subjectName) subjectName = resolvedSub.subjectName
    }

    const upd = await pool.query(
      `UPDATE institute_offline_tests
       SET
         class_id = $1,
         section_id = $2,
         class_name = $3,
         section_name = $4,
         subject_id = $5,
         subject_name = $6,
         title = $7,
         exam_date = $8::date,
         start_time = $9,
         end_time = $10,
         max_marks = $11,
         pass_marks = $12,
         room = $13,
         invigilator_name = $14,
         syllabus = $15,
         question_paper_name = $16,
         question_paper_url = $17,
         updated_at = NOW()
       WHERE id::text = $18
       RETURNING
         id::text AS id,
         id::text AS "testId",
         class_id AS "classId",
         section_id AS "sectionId",
         class_name AS "className",
         section_name AS "sectionName",
         subject_id AS "subjectId",
         subject_name AS "subjectName",
         title,
         TO_CHAR(exam_date, 'YYYY-MM-DD') AS "examDate",
         start_time AS "startTime",
         end_time AS "endTime",
         max_marks::float AS "maxMarks",
         pass_marks::float AS "passMarks",
         room,
         invigilator_name AS "invigilatorName",
         syllabus,
         question_paper_name AS "questionPaperName",
         question_paper_url AS "questionPaperUrl"`,
      [
        classId,
        sectionId,
        className,
        sectionName,
        subjectId,
        subjectName,
        String(body.title ?? cur.title).trim(),
        String(body.examDate ?? cur.exam_date.toISOString().slice(0, 10)).trim(),
        String(body.startTime ?? cur.start_time).trim(),
        String(body.endTime ?? cur.end_time).trim(),
        Number(body.maxMarks ?? cur.max_marks),
        Number(body.passMarks ?? cur.pass_marks),
        String(body.room ?? cur.room).trim(),
        String(body.invigilatorName ?? cur.invigilator_name).trim(),
        String(body.syllabus ?? cur.syllabus).trim(),
        String(body.questionPaperName ?? cur.question_paper_name).trim(),
        String(body.questionPaperUrl ?? cur.question_paper_url).trim(),
        id,
      ]
    )

    const row = upd.rows[0]
    return NextResponse.json({
      success: true,
      message: 'Offline test updated successfully',
      data: {
        ...row,
        displayDate: formatDisplayDate(row.examDate),
      },
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}

export const PATCH = handleUpdate
export const PUT = handleUpdate

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    await ensureOfflineTestTables()

    const del = await pool.query(
      `DELETE FROM institute_offline_tests WHERE id::text = $1 RETURNING id::text AS id`,
      [id]
    )
    if (del.rows.length === 0) {
      return NextResponse.json({ success: false, error: 'Offline test not found' }, { status: 404 })
    }

    return NextResponse.json({
      success: true,
      message: 'Offline test deleted successfully',
      testId: id,
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
