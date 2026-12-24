import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { ensureLessonPlanDb } from '@/lib/lesson-plan-db'
import { getStudentTimetableSubjects, resolveStudentFromRequest } from '@/lib/student-homework'

function computePlanStatus(startDate?: string | null, endDate?: string | null, progress?: number | null, refDate?: string): 'Current' | 'Completed' | 'Upcoming' {
  if ((progress ?? 0) >= 100) return 'Completed'
  const today = refDate || new Date().toISOString().slice(0, 10)
  if (endDate && endDate < today) return 'Completed'
  if (startDate && startDate > today) return 'Upcoming'
  return 'Current'
}

function getWeekDates(dateStr: string) {
  const base = new Date(dateStr)
  const valid = Number.isNaN(base.getTime()) ? new Date() : base
  const day = valid.getDay()
  const diffToMon = day === 0 ? -6 : 1 - day
  const monday = new Date(valid)
  monday.setDate(valid.getDate() + diffToMon)

  const todayStr = new Date().toISOString().slice(0, 10)
  const out = []
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday)
    d.setDate(monday.getDate() + i)
    const iso = d.toISOString().slice(0, 10)
    out.push({
      date: iso,
      dayShort: d.toLocaleDateString('en-US', { weekday: 'short' }),
      dayNumber: d.getDate(),
      isToday: iso === todayStr,
      isSelected: iso === valid.toISOString().slice(0, 10),
    })
  }
  return out
}

/**
 * GET /api/student/lesson-plans
 * Step 1: Student Lesson Plan list (filtered by student's class & section, optional date, subject, search, status)
 */
export async function GET(req: NextRequest) {
  try {
    await ensureLessonPlanDb()

    const resolved = await resolveStudentFromRequest(req)
    if (!resolved.student) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    const { searchParams } = new URL(req.url)
    const dateParam = searchParams.get('date')?.trim() || ''
    const subjectParam = searchParams.get('subject')?.trim() || ''
    const searchParam = searchParams.get('search')?.trim() || ''
    const statusParam = searchParams.get('status')?.trim() || 'All'

    // Map subject -> teacherName from student's class timetable
    const timetableSubjects = await getStudentTimetableSubjects(
      student.institution_id,
      student.class_name,
      student.section_name
    )
    const teacherBySubject = new Map<string, string>()
    for (const ts of timetableSubjects) {
      if (ts.teacherName) {
        teacherBySubject.set(ts.subject.trim().toLowerCase(), ts.teacherName)
      }
    }

    const params: any[] = [student.class_name, student.section_name]
    const conditions: string[] = [
      `LOWER(TRIM(class_name)) = LOWER(TRIM($1))`,
      `(LOWER(TRIM(COALESCE(section, ''))) = LOWER(TRIM($2)) OR LOWER(TRIM(COALESCE(section, ''))) IN ('all', 'all sections', ''))`,
    ]

    if (subjectParam) {
      params.push(subjectParam)
      conditions.push(`LOWER(TRIM(subject)) = LOWER(TRIM($${params.length}))`)
    }

    if (searchParam) {
      params.push(`%${searchParam}%`)
      const idx = params.length
      conditions.push(
        `(subject ILIKE $${idx} OR title ILIKE $${idx} OR COALESCE(description, '') ILIKE $${idx} OR COALESCE(chapter_folder, '') ILIKE $${idx} OR COALESCE(methodology, '') ILIKE $${idx})`
      )
    }

    if (dateParam) {
      params.push(dateParam)
      const idx = params.length
      conditions.push(
        `(date = $${idx} OR (COALESCE(start_date, '') <> '' AND COALESCE(end_date, '') <> '' AND start_date <= $${idx} AND end_date >= $${idx}))`
      )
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
      WHERE ${conditions.join(' AND ')}
      ORDER BY created_at DESC`,
      params
    )

    const refDate = dateParam || new Date().toISOString().slice(0, 10)
    const mapped = res.rows.map((row) => {
      const startDate = row.startDate || row.date || ''
      const endDate = row.endDate || row.date || ''
      const status = computePlanStatus(startDate, endDate, row.progress, refDate)
      const teacherName = teacherBySubject.get((row.subject || '').trim().toLowerCase()) || row.instituteName || 'Subject Teacher'
      const milestones = Array.isArray(row.milestones) ? row.milestones : []

      return {
        id: row.id,
        title: row.title,
        subject: row.subject,
        classId: student.class_id,
        sectionId: student.section_id,
        chapterFolder: row.chapterFolder || '',
        methodology: row.methodology || '',
        description: row.description || '',
        teacherName,
        date: row.date || startDate,
        startDate,
        endDate,
        status,
        progress: Number(row.progress ?? 0),
        totalMilestones: Number(row.totalMilestones ?? milestones.length),
        attachmentName: row.attachmentName || '',
        milestones,
        createdAt: row.createdAt ? new Date(row.createdAt).toISOString() : null,
      }
    })

    const filtered =
      !statusParam || statusParam.toLowerCase() === 'all'
        ? mapped
        : mapped.filter((p) => p.status.toLowerCase() === statusParam.toLowerCase())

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
      date: refDate,
      weekDates: getWeekDates(refDate),
      totalPlans: filtered.length,
      lessonPlans: filtered,
    })
  } catch (err: any) {
    console.error('GET /api/student/lesson-plans error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to load student lesson plans' }, { status: 500 })
  }
}
