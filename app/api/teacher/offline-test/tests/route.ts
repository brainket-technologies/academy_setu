import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { resolveClassAndSection, resolveSubjectByIdOrName } from '@/lib/class-section-resolver'
import { resolveTeacherInstitutionId } from '@/lib/teacher-marksheet'
import {
  computeOfflineTestStatus,
  ensureOfflineTestTables,
  formatDisplayDate,
} from '@/lib/teacher-offline-test'

export async function GET(req: NextRequest) {
  try {
    const { institutionId } = await resolveTeacherInstitutionId(req)
    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId is required (or pass Teacher Bearer token)' },
        { status: 400 }
      )
    }

    await ensureOfflineTestTables()
    const sp = req.nextUrl.searchParams
    const statusFilter = (sp.get('status') || 'All').trim().toLowerCase()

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

    const params: any[] = [institutionId]
    const conditions: string[] = ['t.institution_id = $1']

    if (resolvedCS.classId) {
      params.push(resolvedCS.classId)
      conditions.push(`t.class_id = $${params.length}`)
    } else if (resolvedCS.className && resolvedCS.className.toLowerCase() !== 'all classes') {
      params.push(resolvedCS.className)
      conditions.push(`LOWER(TRIM(t.class_name)) = LOWER(TRIM($${params.length}))`)
    }

    if (resolvedCS.sectionId) {
      params.push(resolvedCS.sectionId)
      conditions.push(`t.section_id = $${params.length}`)
    } else if (resolvedCS.sectionName && resolvedCS.sectionName.toLowerCase() !== 'all sections') {
      params.push(resolvedCS.sectionName)
      conditions.push(`LOWER(TRIM(t.section_name)) = LOWER(TRIM($${params.length}))`)
    }

    if (resolvedSub.subjectId) {
      params.push(resolvedSub.subjectId)
      conditions.push(`t.subject_id = $${params.length}`)
    } else if (resolvedSub.subjectName) {
      params.push(resolvedSub.subjectName)
      conditions.push(`LOWER(TRIM(t.subject_name)) = LOWER(TRIM($${params.length}))`)
    }

    const [stuRes, testsRes] = await Promise.all([
      resolvedCS.className
        ? pool.query(
            `SELECT COUNT(*)::int AS cnt
             FROM institute_students
             WHERE institution_id::text = $1
               AND LOWER(TRIM(COALESCE(class_name, ''))) = LOWER(TRIM($2))
               AND ($3 = '' OR LOWER(TRIM(COALESCE(NULLIF(section_name, ''), 'A'))) = LOWER(TRIM($3)))`,
            [institutionId, resolvedCS.className, resolvedCS.sectionName || '']
          )
        : Promise.resolve({ rows: [{ cnt: 0 }] }),
      pool.query(
        `SELECT
          t.id::text AS id,
          t.id::text AS "testId",
          t.class_id AS "classId",
          t.section_id AS "sectionId",
          t.class_name AS "className",
          t.section_name AS "sectionName",
          t.subject_id AS "subjectId",
          t.subject_name AS "subjectName",
          t.teacher_id AS "teacherId",
          t.title,
          TO_CHAR(t.exam_date, 'YYYY-MM-DD') AS "examDate",
          COALESCE(t.start_time, '09:30 AM') AS "startTime",
          COALESCE(t.end_time, '11:00 AM') AS "endTime",
          t.max_marks::float AS "maxMarks",
          t.pass_marks::float AS "passMarks",
          COALESCE(t.room, '') AS room,
          COALESCE(t.invigilator_name, '') AS "invigilatorName",
          COALESCE(t.syllabus, '') AS syllabus,
          COALESCE(t.question_paper_name, '') AS "questionPaperName",
          COALESCE(t.question_paper_url, '') AS "questionPaperUrl",
          COUNT(m.id)::int AS "marksEnteredCount",
          t.created_at AS "createdAt"
         FROM institute_offline_tests t
         LEFT JOIN institute_offline_test_marks m ON m.test_id = t.id
         WHERE ${conditions.join(' AND ')}
         GROUP BY t.id
         ORDER BY t.exam_date DESC, t.created_at DESC`,
        params
      ),
    ])

    const allTests = testsRes.rows.map(r => {
      const status = computeOfflineTestStatus(r.examDate, r.marksEnteredCount)
      return {
        ...r,
        displayDate: formatDisplayDate(r.examDate),
        status,
      }
    })

    const marksPendingCount = allTests.filter(t => t.status === 'Marks Pending').length
    const resultsOutCount = allTests.filter(t => t.status === 'Result Declared').length
    const upcomingCount = allTests.filter(t => t.status === 'Upcoming').length

    const filtered = allTests.filter(t => {
      if (statusFilter === 'marks pending' || statusFilter === 'pending') return t.status === 'Marks Pending'
      if (statusFilter === 'results out' || statusFilter === 'result declared') return t.status === 'Result Declared'
      if (statusFilter === 'upcoming') return t.status === 'Upcoming'
      return true
    })

    return NextResponse.json({
      success: true,
      header: {
        classId: resolvedCS.classId || null,
        sectionId: resolvedCS.sectionId || null,
        className: resolvedCS.className || '',
        sectionName: resolvedCS.sectionName || 'A',
        subjectId: resolvedSub.subjectId || null,
        subjectName: resolvedSub.subjectName || '',
        totalStudents: stuRes.rows[0]?.cnt ?? 0,
      },
      counts: {
        allCount: allTests.length,
        marksPendingCount,
        resultsOutCount,
        upcomingCount,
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

export async function POST(req: NextRequest) {
  try {
    const auth = await resolveTeacherInstitutionId(req)
    const body = await req.json()

    const institutionId = String(body.institutionId || auth.institutionId || '').trim()
    const teacherId = String(body.teacherId || auth.teacherId || '').trim()
    const title = String(body.title || '').trim()
    const examDate = String(body.examDate || '').trim()

    if (!institutionId || !title || !/^\d{4}-\d{2}-\d{2}$/.test(examDate)) {
      return NextResponse.json(
        { success: false, error: 'institutionId, title, and examDate (YYYY-MM-DD) are required' },
        { status: 400 }
      )
    }

    await ensureOfflineTestTables()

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

    if (!resolvedCS.classId || !resolvedSub.subjectId) {
      return NextResponse.json(
        { success: false, error: 'Valid classId and subjectId are required' },
        { status: 400 }
      )
    }

    const startTime = String(body.startTime || '09:30 AM').trim()
    const endTime = String(body.endTime || '11:00 AM').trim()
    const maxMarks = Number(body.maxMarks ?? 50)
    const passMarks = Number(body.passMarks ?? 18)
    const room = String(body.room || '').trim()
    const invigilatorName = String(body.invigilatorName || '').trim()
    const syllabus = String(body.syllabus || '').trim()
    const questionPaperName = String(body.questionPaperName || '').trim()
    const questionPaperUrl = String(body.questionPaperUrl || '').trim()

    const insRes = await pool.query(
      `INSERT INTO institute_offline_tests (
         institution_id, class_id, section_id, class_name, section_name,
         subject_id, subject_name, teacher_id, title, exam_date,
         start_time, end_time, max_marks, pass_marks, room,
         invigilator_name, syllabus, question_paper_name, question_paper_url
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::date, $11, $12, $13, $14, $15, $16, $17, $18, $19)
       RETURNING
         id::text AS id,
         id::text AS "testId",
         institution_id AS "institutionId",
         class_id AS "classId",
         section_id AS "sectionId",
         class_name AS "className",
         section_name AS "sectionName",
         subject_id AS "subjectId",
         subject_name AS "subjectName",
         teacher_id AS "teacherId",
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
         question_paper_url AS "questionPaperUrl",
         created_at AS "createdAt"`,
      [
        institutionId,
        resolvedCS.classId,
        resolvedCS.sectionId || '',
        resolvedCS.className,
        resolvedCS.sectionName || 'A',
        resolvedSub.subjectId,
        resolvedSub.subjectName,
        teacherId,
        title,
        examDate,
        startTime,
        endTime,
        maxMarks,
        passMarks,
        room,
        invigilatorName,
        syllabus,
        questionPaperName,
        questionPaperUrl,
      ]
    )

    const row = insRes.rows[0]
    return NextResponse.json(
      {
        success: true,
        message: 'Offline test scheduled successfully',
        data: {
          ...row,
          displayDate: formatDisplayDate(row.examDate),
          status: computeOfflineTestStatus(row.examDate, 0),
        },
      },
      { status: 201 }
    )
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
