import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { resolveStudentFromRequest } from '@/lib/student-homework'
import { ensureOnlineTestTables, formatDurationSeconds, getStudentOnlineTestsList } from '@/lib/student-online-tests'

/**
 * POST /api/student/online-tests/[id]/submit
 * Step 3: Submit student answers, auto-grade against quiz questions, and store result
 * Body:
 *   - studentId (optional if Bearer token or student_session cookie is present)
 *   - takenTimeSeconds (number)
 *   - answers: Array<{ questionId: string, selectedOption: string | null }>
 */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureOnlineTestTables()

    const body = await req.json().catch(() => ({}))
    const reqUrl = new URL(req.url)
    if (body.studentId && !reqUrl.searchParams.get('studentId')) {
      reqUrl.searchParams.set('studentId', String(body.studentId))
    }
    const syntheticReq = new NextRequest(reqUrl.toString(), { headers: req.headers })
    const resolved = await resolveStudentFromRequest(syntheticReq)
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
      `SELECT id::text AS id, question_text, options, correct_option, marks, negative_marks, explanation
       FROM institute_online_quiz_questions
       WHERE quiz_id::text = $1
       ORDER BY sort_order ASC, created_at ASC`,
      [quizId]
    )

    const incomingAnswers = Array.isArray(body.answers) ? body.answers : []
    const answerMap = new Map<string, string>()
    for (const a of incomingAnswers) {
      if (a?.questionId && a?.selectedOption !== undefined && a?.selectedOption !== null && String(a.selectedOption).trim() !== '') {
        answerMap.set(String(a.questionId), String(a.selectedOption).trim())
      }
    }

    let correctCount = 0
    let incorrectCount = 0
    let skippedCount = 0
    let marksObtained = 0
    let computedTotalMarks = 0

    const evaluatedAnswers = qRes.rows.map((q) => {
      const qMarks = Number(q.marks ?? 1)
      const qNeg = Number(q.negative_marks ?? 0)
      computedTotalMarks += qMarks
      const selected = answerMap.get(q.id) ?? null
      const isSkipped = !selected
      const isCorrect = !isSkipped && selected.toLowerCase() === String(q.correct_option).trim().toLowerCase()

      if (isSkipped) {
        skippedCount += 1
      } else if (isCorrect) {
        correctCount += 1
        marksObtained += qMarks
      } else {
        incorrectCount += 1
        marksObtained -= qNeg
      }

      return {
        questionId: q.id,
        selectedOption: selected,
        correctOption: q.correct_option,
        isCorrect,
        isSkipped,
        marksAwarded: isSkipped ? 0 : isCorrect ? qMarks : -qNeg,
      }
    })

    const totalQuestions = qRes.rows.length
    const finalTotalMarks = computedTotalMarks > 0 ? computedTotalMarks : test.totalMarks
    const attemptedCount = correctCount + incorrectCount
    const accuracy = attemptedCount > 0 ? Number(((correctCount / attemptedCount) * 100).toFixed(2)) : 0
    const percentage = finalTotalMarks > 0 ? Number(((Math.max(0, marksObtained) / finalTotalMarks) * 100).toFixed(2)) : 0
    const takenSeconds = Number(body.takenTimeSeconds ?? 0)
    const takenDisplay = typeof body.takenTime === 'string' && body.takenTime.trim()
      ? body.takenTime.trim()
      : formatDurationSeconds(takenSeconds)
    const passed = marksObtained >= test.passingMarks

    await pool.query(
      `INSERT INTO institute_online_quiz_results (
         institution_id, quiz_id, student_id, marks_obtained, total_marks,
         correct_count, incorrect_count, skipped_count, total_questions,
         accuracy, percentage, taken_time_seconds, taken_time_display, passed, answers
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15::jsonb)
       ON CONFLICT (quiz_id, student_id)
       DO UPDATE SET
         marks_obtained = EXCLUDED.marks_obtained,
         total_marks = EXCLUDED.total_marks,
         correct_count = EXCLUDED.correct_count,
         incorrect_count = EXCLUDED.incorrect_count,
         skipped_count = EXCLUDED.skipped_count,
         total_questions = EXCLUDED.total_questions,
         accuracy = EXCLUDED.accuracy,
         percentage = EXCLUDED.percentage,
         taken_time_seconds = EXCLUDED.taken_time_seconds,
         taken_time_display = EXCLUDED.taken_time_display,
         passed = EXCLUDED.passed,
         answers = EXCLUDED.answers,
         submitted_at = NOW()`,
      [
        student.institution_id,
        quizId,
        student.id,
        marksObtained,
        finalTotalMarks,
        correctCount,
        incorrectCount,
        skippedCount,
        totalQuestions,
        accuracy,
        percentage,
        takenSeconds,
        takenDisplay,
        passed,
        JSON.stringify(evaluatedAnswers),
      ]
    )

    return NextResponse.json({
      success: true,
      message: 'Online test submitted successfully',
      result: {
        quizId,
        title: test.title,
        marksObtained,
        totalMarks: finalTotalMarks,
        correctCount,
        incorrectCount,
        skippedCount,
        totalQuestions,
        accuracy,
        percentage,
        takenTime: takenDisplay,
        passed,
      },
    })
  } catch (err: any) {
    console.error('POST /api/student/online-tests/[id]/submit error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to submit online test' }, { status: 500 })
  }
}
