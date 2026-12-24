import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { resolveStudentFromRequest } from '@/lib/student-homework'
import { ensureOnlineTestTables, getStudentOnlineTestsList } from '@/lib/student-online-tests'

/**
 * GET /api/student/online-tests/[id]/result
 * Step 4: Online Test Result, Rank, Metrics, Overview Chart & Answer Key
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

    const resQuery = await pool.query(
      `SELECT
         r.*,
         (SELECT COUNT(*)::int + 1 FROM institute_online_quiz_results r2
          WHERE r2.quiz_id = r.quiz_id AND r2.marks_obtained > r.marks_obtained) AS computed_rank,
         (SELECT COUNT(*)::int FROM institute_online_quiz_results r3 WHERE r3.quiz_id = r.quiz_id) AS total_participants
       FROM institute_online_quiz_results r
       WHERE r.quiz_id::text = $1 AND r.student_id::text = $2
       LIMIT 1`,
      [quizId, student.id]
    )

    if (resQuery.rows.length === 0) {
      return NextResponse.json({ error: 'Result not found for this student yet' }, { status: 404 })
    }

    const r = resQuery.rows[0]
    const savedAnswers = Array.isArray(r.answers) ? r.answers : []
    const answerByQId = new Map<string, any>()
    for (const a of savedAnswers) {
      if (a?.questionId) answerByQId.set(String(a.questionId), a)
    }

    const qRes = await pool.query(
      `SELECT id::text AS id, question_text, options, correct_option, marks, explanation, sort_order
       FROM institute_online_quiz_questions
       WHERE quiz_id::text = $1
       ORDER BY sort_order ASC, created_at ASC`,
      [quizId]
    )

    const answerKey = qRes.rows.map((q, idx) => {
      const saved = answerByQId.get(q.id)
      const selectedOption = saved?.selectedOption ?? null
      const isSkipped = saved ? Boolean(saved.isSkipped) : !selectedOption
      const isCorrect = saved
        ? Boolean(saved.isCorrect)
        : Boolean(selectedOption && String(selectedOption).toLowerCase() === String(q.correct_option).toLowerCase())

      return {
        questionId: q.id,
        questionNumber: idx + 1,
        questionText: q.question_text,
        options: Array.isArray(q.options) ? q.options : [],
        selectedOption,
        correctOption: q.correct_option,
        isCorrect,
        isSkipped,
        marks: Number(q.marks ?? 1),
        explanation: q.explanation || '',
      }
    })

    return NextResponse.json({
      success: true,
      student: {
        id: student.id,
        studentId: student.id,
        name: student.name,
        classId: student.class_id,
        sectionId: student.section_id,
      },
      test: {
        id: test.id,
        title: test.title,
        subject: test.subject,
        testType: test.testType,
        quizDate: test.quizDate,
        passingMarks: test.passingMarks,
      },
      result: {
        marks: Number(r.marks_obtained),
        totalMarks: Number(r.total_marks),
        rank: Number(r.computed_rank ?? 1),
        totalParticipants: Number(r.total_participants ?? 1),
        correct: Number(r.correct_count),
        incorrect: Number(r.incorrect_count),
        skipped: Number(r.skipped_count),
        totalQuestions: Number(r.total_questions),
        accuracy: Number(r.accuracy),
        percentage: Number(r.percentage),
        takenTime: r.taken_time_display || '00:00',
        passed: Boolean(r.passed),
        submittedAt: r.submitted_at ? new Date(r.submitted_at).toISOString() : null,
      },
      overview: {
        totalQuestions: Number(r.total_questions),
        correct: Number(r.correct_count),
        incorrect: Number(r.incorrect_count),
        skipped: Number(r.skipped_count),
      },
      answerKey,
    })
  } catch (err: any) {
    console.error('GET /api/student/online-tests/[id]/result error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to load online test result' }, { status: 500 })
  }
}
