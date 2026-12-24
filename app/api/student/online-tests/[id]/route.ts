import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { resolveStudentFromRequest } from '@/lib/student-homework'
import { ensureOnlineTestTables, getStudentOnlineTestsList } from '@/lib/student-online-tests'

/**
 * GET /api/student/online-tests/[id]
 * Step 2: Online Test Details & Questions (for starting/viewing a test)
 */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureOnlineTestTables()

    const resolved = await resolveStudentFromRequest(req)
    if (!resolved.student) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    const { id } = await context.params
    const quizId = (id || '').trim()

    if (!quizId) {
      return NextResponse.json({ error: 'Online test ID is required' }, { status: 400 })
    }

    const tests = await getStudentOnlineTestsList(student)
    const test = tests.find((t) => t.id === quizId)

    if (!test) {
      return NextResponse.json({ error: 'Online test not found for this student class/section' }, { status: 404 })
    }

    const qRes = await pool.query(
      `SELECT id::text AS id, question_text, options, marks, negative_marks, sort_order
       FROM institute_online_quiz_questions
       WHERE quiz_id::text = $1
       ORDER BY sort_order ASC, created_at ASC`,
      [quizId]
    )

    return NextResponse.json({
      success: true,
      student: {
        id: student.id,
        studentId: student.id,
        name: student.name,
        classId: student.class_id,
        sectionId: student.section_id,
      },
      test,
      questions: qRes.rows.map((q, idx) => ({
        id: q.id,
        questionNumber: idx + 1,
        questionText: q.question_text,
        options: Array.isArray(q.options) ? q.options : [],
        marks: Number(q.marks ?? 1),
        negativeMarks: Number(q.negative_marks ?? 0),
      })),
    })
  } catch (err: any) {
    console.error('GET /api/student/online-tests/[id] error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to load online test detail' }, { status: 500 })
  }
}
