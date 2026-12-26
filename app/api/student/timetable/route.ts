import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { getDayNameFromDate, resolveStudentFromRequest } from '@/lib/student-homework'

interface TimetablePeriod {
  startTime: string
  endTime: string
  subject: string
  teacherName: string
  roomNo: string | null
  isLunchBreak: boolean
}

function getWeekDatesAround(dateStr: string) {
  const base = new Date(dateStr)
  const valid = Number.isNaN(base.getTime()) ? new Date() : base
  const day = valid.getDay() // 0 = Sun, 1 = Mon ...
  const diffToMon = day === 0 ? -6 : 1 - day
  const monday = new Date(valid)
  monday.setDate(valid.getDate() + diffToMon)

  const todayStr = new Date().toISOString().slice(0, 10)
  const result = []
  for (let i = 0; i < 6; i++) {
    const d = new Date(monday)
    d.setDate(monday.getDate() + i)
    const iso = d.toISOString().slice(0, 10)
    result.push({
      date: iso,
      dayShort: d.toLocaleDateString('en-US', { weekday: 'short' }),
      dayFull: d.toLocaleDateString('en-US', { weekday: 'long' }),
      dayNumber: d.getDate(),
      isToday: iso === todayStr,
      isSelected: iso === valid.toISOString().slice(0, 10),
    })
  }
  return result
}

/**
 * GET /api/student/timetable
 * Returns the student's class & section timetable for the requested date / dayOfWeek.
 * Query params:
 *   - studentId (optional if Bearer token or student_session cookie is present)
 *   - institutionId (optional)
 *   - date (optional YYYY-MM-DD, defaults to today)
 *   - dayOfWeek (optional e.g. Monday, overrides date's weekday)
 */
export async function GET(req: NextRequest) {
  try {
    const resolved = await resolveStudentFromRequest(req)
    if (!resolved.student) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    const { searchParams } = new URL(req.url)
    const dateParam = searchParams.get('date')?.trim() || new Date().toISOString().slice(0, 10)
    const dayOfWeek = (searchParams.get('dayOfWeek')?.trim() || getDayNameFromDate(dateParam)).trim()
    const dayShort = dayOfWeek.slice(0, 3)

    let isWeeklyOff = dayOfWeek.toLowerCase() === 'sunday'
    const periods: TimetablePeriod[] = []

    // 1. Check institute_timetables (JSONB periods + is_weekly_off)
    try {
      const ttJsonRes = await pool.query(
        `SELECT is_weekly_off, periods
         FROM institute_timetables
         WHERE institution_id::text = $1
           AND LOWER(TRIM(class_name)) = LOWER(TRIM($2))
           AND (LOWER(TRIM(COALESCE(section, ''))) = LOWER(TRIM($3)) OR LOWER(TRIM(COALESCE(section, ''))) IN ('all', 'all sections', ''))
           AND (LOWER(TRIM(day_of_week)) = LOWER(TRIM($4)) OR LOWER(LEFT(TRIM(day_of_week), 3)) = LOWER($5))
         LIMIT 1`,
        [student.institution_id, student.class_name, student.section_name, dayOfWeek, dayShort]
      )
      if (ttJsonRes.rows.length > 0) {
        const row = ttJsonRes.rows[0]
        isWeeklyOff = Boolean(row.is_weekly_off)
        const rawPeriods = Array.isArray(row.periods) ? row.periods : []
        for (const p of rawPeriods) {
          const subject = (p?.subject || (p?.isLunchBreak ? 'Lunch Break' : '')).trim()
          if (!subject) continue
          const isLunch = Boolean(p?.isLunchBreak) || subject.toLowerCase().includes('lunch')
          periods.push({
            startTime: (p?.startTime || '').trim(),
            endTime: (p?.endTime || '').trim(),
            subject: isLunch ? 'Lunch Break' : subject,
            teacherName: isLunch ? '' : (p?.teacherName || '').trim(),
            roomNo: p?.roomNo || null,
            isLunchBreak: isLunch,
          })
        }
      }
    } catch {
      // institute_timetables may not exist
    }

    // 2. Also check flat institute_timetable table if no JSONB periods were found
    if (periods.length === 0 && !isWeeklyOff) {
      try {
        const ttFlatRes = await pool.query(
          `SELECT start_time, end_time, subject, COALESCE(teacher_name, '') AS teacher_name, room_no
           FROM institute_timetable
           WHERE institution_id::text = $1
             AND LOWER(TRIM(class_name)) = LOWER(TRIM($2))
             AND (LOWER(TRIM(COALESCE(section, ''))) = LOWER(TRIM($3)) OR LOWER(TRIM(COALESCE(section, ''))) IN ('all', 'all sections', ''))
             AND (LOWER(TRIM(COALESCE(day, ''))) = LOWER(TRIM($4)) OR LOWER(LEFT(TRIM(COALESCE(day, '')), 3)) = LOWER($5))
           ORDER BY start_time ASC NULLS LAST, created_at ASC`,
          [student.institution_id, student.class_name, student.section_name, dayOfWeek, dayShort]
        )
        for (const row of ttFlatRes.rows) {
          const subject = (row.subject || '').trim()
          if (!subject) continue
          const isLunch = subject.toLowerCase().includes('lunch')
          periods.push({
            startTime: (row.start_time || '').trim(),
            endTime: (row.end_time || '').trim(),
            subject: isLunch ? 'Lunch Break' : subject,
            teacherName: isLunch ? '' : (row.teacher_name || '').trim(),
            roomNo: row.room_no || null,
            isLunchBreak: isLunch,
          })
        }
      } catch {
        // institute_timetable may not exist
      }
    }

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
      date: dateParam,
      dayOfWeek,
      isWeeklyOff,
      weekDates: getWeekDatesAround(dateParam),
      totalPeriods: periods.length,
      periods,
    })
  } catch (err: any) {
    console.error('GET /api/student/timetable error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to load student timetable' }, { status: 500 })
  }
}
