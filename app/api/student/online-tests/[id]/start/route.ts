import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { resolveStudentFromRequest } from '@/lib/student-homework'
import { ensureOnlineTestTables, getStudentOnlineTestsList } from '@/lib/student-online-tests'

/**
 * POST /api/student/online-tests/[id]/start
 * Step 3: Start Online Test / Practice Test attempt and return questions
 */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureOnlineTestTables()
    await pool.query(`
      CREATE TABLE IF NOT EXISTS institute_online_quiz_attempts (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        institution_id UUID NOT NULL,
        quiz_id UUID NOT NULL,
        student_id UUID NOT NULL,
        started_at TIMESTAMPTZ DEFAULT NOW(),
        status VARCHAR(50) DEFAULT 'In Progress',
        UNIQUE (quiz_id, student_id)
      );
    `)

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

    const attemptRes = await pool.query(
      `INSERT INTO institute_online_quiz_attempts (institution_id, quiz_id, student_id, started_at, status)
       VALUES ($1, $2::uuid, $3::uuid, NOW(), 'In Progress')
       ON CONFLICT (quiz_id, student_id)
       DO UPDATE SET status = CASE WHEN institute_online_quiz_attempts.status = 'Completed' THEN 'Completed' ELSE 'In Progress' END
       RETURNING id::text AS id, started_at, status`,
      [student.institution_id, quizId, student.id]
    )

    const qRes = await pool.query(
      `SELECT id::text AS id, question_text, options, marks, negative_marks, sort_order
       FROM institute_online_quiz_questions
       WHERE quiz_id::text = $1
       ORDER BY sort_order ASC, created_at ASC`,
      [quizId]
    )

    const attempt = attemptRes.rows[0]

    return NextResponse.json({
      success: true,
      message: 'Test started',
      student: {
        id: student.id,
        studentId: student.id,
        name: student.name,
        classId: student.class_id,
        sectionId: student.section_id,
      },
      attempt: {
        attemptId: attempt.id,
        startedAt: new Date(attempt.started_at).toISOString(),
        status: attempt.status,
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
    console.error('POST /api/student/online-tests/[id]/start error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to start online test' }, { status: 500 })
  }
}
