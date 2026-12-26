import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { resolveStudentFromRequest } from '@/lib/student-homework'
import { ensureOnlineTestTables, getStudentOnlineTestsList } from '@/lib/student-online-tests'
import { getSubjectMap } from '@/lib/class-section-resolver'

/**
 * GET /api/student/online-tests/[id]/answer-key
 * Step 6: Dedicated Answer Key & Solutions API (after submit)
 * Query params:
 *   - studentId (optional if Bearer token or student_session cookie is present)
 *   - filter (optional: all | correct | incorrect | skipped, default all)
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
    const { searchParams } = new URL(req.url)
    const filter = (searchParams.get('filter')?.trim() || 'all').toLowerCase()
    const { id } = await context.params
    const quizId = (id || '').trim()

    if (!quizId) {
      return NextResponse.json({ error: 'Online test ID is required' }, { status: 400 })
    }

    const [tests, subjectMap] = await Promise.all([
      getStudentOnlineTestsList(student),
      getSubjectMap(student.institution_id),
    ])
    const test = tests.find((t) => t.id === quizId)
    if (!test) {
      return NextResponse.json({ error: 'Online test not found for this student class/section' }, { status: 404 })
    }

    const resQuery = await pool.query(
      `SELECT *
       FROM institute_online_quiz_results
       WHERE quiz_id::text = $1 AND student_id::text = $2
       LIMIT 1`,
      [quizId, student.id]
    )

    if (resQuery.rows.length === 0) {
      return NextResponse.json({ error: 'Test not submitted yet. Submit the test to view Answer Key.' }, { status: 404 })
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

    const optionLabels = ['A', 'B', 'C', 'D', 'E', 'F']
    const allQuestions = qRes.rows.map((q, idx) => {
      const saved = answerByQId.get(q.id)
      const selectedOption = saved?.selectedOption ?? null
      const isSkipped = saved ? Boolean(saved.isSkipped) : !selectedOption
      const isCorrect = saved
        ? Boolean(saved.isCorrect)
        : Boolean(selectedOption && String(selectedOption).toLowerCase() === String(q.correct_option).toLowerCase())
      const status = isSkipped ? 'skipped' : isCorrect ? 'correct' : 'incorrect'

      const rawOptions = Array.isArray(q.options) ? q.options : []
      const labeledOptions = rawOptions.map((opt: any, oIdx: number) => ({
        label: optionLabels[oIdx] || String(oIdx + 1),
        value: String(opt),
        isCorrect: String(opt).trim().toLowerCase() === String(q.correct_option).trim().toLowerCase(),
        isSelected: selectedOption !== null && String(opt).trim().toLowerCase() === String(selectedOption).trim().toLowerCase(),
      }))

      const correctIdx = rawOptions.findIndex(
        (opt: any) => String(opt).trim().toLowerCase() === String(q.correct_option).trim().toLowerCase()
      )

      return {
        questionId: q.id,
        questionNumber: idx + 1,
        questionText: q.question_text,
        options: rawOptions,
        labeledOptions,
        selectedOption,
        correctOption: q.correct_option,
        correctOptionLabel: correctIdx >= 0 ? optionLabels[correctIdx] || null : null,
        status,
        isCorrect,
        isSkipped,
        marks: Number(q.marks ?? 1),
        solution: q.explanation || '',
        solutionVideoUrl: null,
        solutionPdfUrl: null,
      }
    })

    const filteredQuestions =
      filter === 'correct'
        ? allQuestions.filter((q) => q.status === 'correct')
        : filter === 'incorrect'
          ? allQuestions.filter((q) => q.status === 'incorrect')
          : filter === 'skipped'
            ? allQuestions.filter((q) => q.status === 'skipped')
            : allQuestions

    const subjectId = subjectMap.get((test.subject || '').trim().toLowerCase())?.id || null
    const correctCount = Number(r.correct_count ?? 0)
    const incorrectCount = Number(r.incorrect_count ?? 0)
    const skippedCount = Number(r.skipped_count ?? 0)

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
        subjectId,
      },
      overview: {
        totalQuestions: Number(r.total_questions ?? allQuestions.length),
        maxMarks: Number(r.total_marks ?? test.totalMarks),
        marksObtained: Number(r.marks_obtained ?? 0),
        attempted: correctCount + incorrectCount,
        takenTime: r.taken_time_display || '00:00',
        percentage: Number(r.percentage ?? 0),
        correctCount,
        incorrectCount,
        skippedCount,
      },
      filter,
      counts: {
        all: allQuestions.length,
        correct: allQuestions.filter((q) => q.status === 'correct').length,
        incorrect: allQuestions.filter((q) => q.status === 'incorrect').length,
        skipped: allQuestions.filter((q) => q.status === 'skipped').length,
      },
      questions: filteredQuestions,
    })
  } catch (err: any) {
    console.error('GET /api/student/online-tests/[id]/answer-key error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to load answer key' }, { status: 500 })
  }
}
