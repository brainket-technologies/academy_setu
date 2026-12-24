import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { ensureLessonPlanDb } from '@/lib/lesson-plan-db'
import { getStudentTimetableSubjects, resolveStudentFromRequest } from '@/lib/student-homework'

function computePlanStatus(startDate?: string | null, endDate?: string | null, progress?: number | null): 'Current' | 'Completed' | 'Upcoming' {
  if ((progress ?? 0) >= 100) return 'Completed'
  const today = new Date().toISOString().slice(0, 10)
  if (endDate && endDate < today) return 'Completed'
  if (startDate && startDate > today) return 'Upcoming'
  return 'Current'
}

/**
 * GET /api/student/lesson-plans/[id]
 * Step 2: Student Lesson Plan Detail (header + Milestones list)
 */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureLessonPlanDb()

    const resolved = await resolveStudentFromRequest(req)
    if (!resolved.student) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    const { id } = await context.params
    const planId = (id || '').trim()

    if (!planId) {
      return NextResponse.json({ error: 'Lesson plan ID is required' }, { status: 400 })
    }

    const res = await pool.query(
      `SELECT
        id::text AS id,
        institute_name AS "instituteName",
        class_name AS "className",
        section,
        title,
        chapter_folder AS "chapterFolder",
        subject,
        methodology,
        description,
        date,
        start_date AS "startDate",
        end_date AS "endDate",
        total_milestones AS "totalMilestones",
        progress,
        milestones,
        attachment_name AS "attachmentName",
        created_at AS "createdAt"
      FROM school_lesson_plans
      WHERE id::text = $1
        AND LOWER(TRIM(class_name)) = LOWER(TRIM($2))
        AND (LOWER(TRIM(COALESCE(section, ''))) = LOWER(TRIM($3)) OR LOWER(TRIM(COALESCE(section, ''))) IN ('all', 'all sections', ''))
      LIMIT 1`,
      [planId, student.class_name, student.section_name]
    )

    if (res.rows.length === 0) {
      return NextResponse.json({ error: 'Lesson plan not found for this student class/section' }, { status: 404 })
    }

    const row = res.rows[0]
    const timetableSubjects = await getStudentTimetableSubjects(
      student.institution_id,
      student.class_name,
      student.section_name
    )
    const matchedSubject = timetableSubjects.find(
      (ts) => ts.subject.trim().toLowerCase() === (row.subject || '').trim().toLowerCase()
    )

    const startDate = row.startDate || row.date || ''
    const endDate = row.endDate || row.date || ''
    const rawMilestones = Array.isArray(row.milestones) ? row.milestones : []
    const milestones = rawMilestones.map((m: any, index: number) => ({
      id: m?.id ?? index + 1,
      topic: m?.topic || '',
      startDate: m?.startDate || startDate,
      endDate: m?.endDate || endDate,
      completed: Boolean(m?.completed),
    }))

    return NextResponse.json({
      success: true,
      student: {
        id: student.id,
        studentId: student.id,
        name: student.name,
        classId: student.class_id,
        sectionId: student.section_id,
        rollNo: student.roll_no,
        admissionNo: student.admission_no,
        institutionId: student.institution_id,
      },
      lessonPlan: {
        id: row.id,
        title: row.title,
        subject: row.subject,
        classId: student.class_id,
        sectionId: student.section_id,
        chapterFolder: row.chapterFolder || '',
        methodology: row.methodology || '',
        description: row.description || '',
        teacherName: matchedSubject?.teacherName || row.instituteName || 'Subject Teacher',
        date: row.date || startDate,
        startDate,
        endDate,
        status: computePlanStatus(startDate, endDate, row.progress),
        progress: Number(row.progress ?? 0),
        totalMilestones: Number(row.totalMilestones ?? milestones.length),
        attachmentName: row.attachmentName || '',
        milestones,
        createdAt: row.createdAt ? new Date(row.createdAt).toISOString() : null,
      },
    })
  } catch (err: any) {
    console.error('GET /api/student/lesson-plans/[id] error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to load lesson plan detail' }, { status: 500 })
  }
}
