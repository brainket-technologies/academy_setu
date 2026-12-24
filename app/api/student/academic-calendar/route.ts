import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { ensureCalendarDb } from '@/lib/calendar-db'
import { resolveStudentFromRequest } from '@/lib/student-homework'

interface CalendarEventItem {
  id: string
  source: 'school' | 'institute'
  title: string
  eventType: string
  isHoliday: boolean
  holidayType: string
  startDate: string
  endDate: string
  allDay: boolean
  startTime: string
  endTime: string
  location: string
  targetClasses: string[]
  color: string
  description: string
}

function getDefaultColorForType(eventType: string, isHoliday: boolean): string {
  const t = (eventType || '').toLowerCase()
  if (isHoliday || t.includes('holiday')) return '#f97316' // Orange
  if (t.includes('exam') || t.includes('test')) return '#ef4444' // Red
  if (t.includes('meeting') || t.includes('ptm')) return '#2563eb' // Blue
  return '#0d9488' // Teal (Event)
}

function toIsoDate(val: any): string {
  if (!val) return ''
  if (val instanceof Date) return val.toISOString().slice(0, 10)
  const s = String(val)
  return s.length >= 10 ? s.slice(0, 10) : s
}

/**
 * GET /api/student/academic-calendar
 * Institute-wise & student class-filtered Academic Calendar (Month / Week / Day views).
 * Query params:
 *   - studentId (optional if Bearer token or student_session cookie is present)
 *   - institutionId (optional)
 *   - month (optional YYYY-MM, defaults to current month)
 *   - date (optional YYYY-MM-DD, defaults to today)
 *   - view (optional month | week | day, defaults to month)
 *   - eventType (optional Exam | Holiday | Event | Meeting)
 */
export async function GET(req: NextRequest) {
  try {
    await ensureCalendarDb()
    await pool.query(`ALTER TABLE school_academic_calendar ADD COLUMN IF NOT EXISTS institution_id VARCHAR(255) DEFAULT ''`)

    const resolved = await resolveStudentFromRequest(req)
    if (!resolved.student) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    const { searchParams } = new URL(req.url)
    const now = new Date()
    const todayIso = now.toISOString().slice(0, 10)

    const selectedDateParam = searchParams.get('date')?.trim() || todayIso
    const rawMonth = searchParams.get('month')?.trim() || selectedDateParam.slice(0, 7)
    const month = /^\d{4}-\d{2}$/.test(rawMonth)
      ? rawMonth
      : `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
    const view = (searchParams.get('view')?.trim() || 'month').toLowerCase()
    const eventTypeFilter = searchParams.get('eventType')?.trim() || ''

    // Resolve institute_name for the student's institution_id
    let instituteName = ''
    try {
      const instRes = await pool.query(
        `SELECT COALESCE(name, '') AS name FROM institutions WHERE id::text = $1 LIMIT 1`,
        [student.institution_id]
      )
      if (instRes.rows.length > 0) {
        instituteName = instRes.rows[0].name || ''
      }
    } catch {
      // ignore if institutions lookup fails
    }

    const [yearNum, monthNum] = month.split('-').map(Number)
    const monthStart = `${month}-01`
    const lastDayNum = new Date(yearNum, monthNum, 0).getDate()
    const monthEnd = `${month}-${String(lastDayNum).padStart(2, '0')}`

    const events: CalendarEventItem[] = []

    // 1. Primary website table: school_academic_calendar (institute-wise + class-filtered)
    const schoolParams: any[] = [monthStart, monthEnd, student.institution_id]
    const schoolConds: string[] = [
      `start_date <= $2::date AND end_date >= $1::date`,
    ]

    if (instituteName) {
      schoolParams.push(instituteName)
      schoolConds.push(
        `(institution_id::text = $3 OR (COALESCE(institution_id, '') = '' AND LOWER(TRIM(institute_name)) = LOWER(TRIM($${schoolParams.length}))))`
      )
    } else {
      schoolConds.push(`(institution_id::text = $3 OR COALESCE(institution_id, '') = '')`)
    }

    if (student.class_name) {
      schoolParams.push(`%${student.class_name}%`)
      schoolConds.push(
        `(target_classes::text ILIKE '%"All Classes"%' OR target_classes::text ILIKE '%"All"%' OR target_classes::text ILIKE $${schoolParams.length})`
      )
    }

    if (eventTypeFilter) {
      schoolParams.push(eventTypeFilter)
      schoolConds.push(`LOWER(event_type) = LOWER($${schoolParams.length})`)
    }

    const schoolRes = await pool.query(
      `SELECT
        id::text AS id,
        title,
        event_type,
        COALESCE(is_holiday, FALSE) AS is_holiday,
        COALESCE(holiday_type, 'Full Day') AS holiday_type,
        TO_CHAR(start_date, 'YYYY-MM-DD') AS start_date,
        TO_CHAR(end_date, 'YYYY-MM-DD') AS end_date,
        COALESCE(all_day, TRUE) AS all_day,
        COALESCE(start_time, '') AS start_time,
        COALESCE(end_time, '') AS end_time,
        COALESCE(location, '') AS location,
        target_classes,
        color,
        COALESCE(description, '') AS description
      FROM school_academic_calendar
      WHERE ${schoolConds.join(' AND ')}
      ORDER BY start_date ASC, created_at ASC`,
      schoolParams
    )

    for (const row of schoolRes.rows) {
      const isHoliday = Boolean(row.is_holiday)
      events.push({
        id: row.id,
        source: 'school',
        title: row.title,
        eventType: row.event_type || 'Event',
        isHoliday,
        holidayType: row.holiday_type || 'Full Day',
        startDate: toIsoDate(row.start_date),
        endDate: toIsoDate(row.end_date),
        allDay: Boolean(row.all_day),
        startTime: row.start_time || '',
        endTime: row.end_time || '',
        location: row.location || '',
        targetClasses: Array.isArray(row.target_classes) ? row.target_classes : ['All Classes'],
        color: row.color || getDefaultColorForType(row.event_type, isHoliday),
        description: row.description || '',
      })
    }

    // 2. Also include institute_academic_calendar (if any institute-specific rows exist)
    try {
      const instParams: any[] = [student.institution_id, monthStart, monthEnd]
      let typeClause = ''
      if (eventTypeFilter) {
        instParams.push(eventTypeFilter)
        typeClause = ` AND LOWER(event_type) = LOWER($${instParams.length})`
      }

      const instCalRes = await pool.query(
        `SELECT id::text AS id, event_title, TO_CHAR(start_date, 'YYYY-MM-DD') AS start_date, TO_CHAR(end_date, 'YYYY-MM-DD') AS end_date, event_type, COALESCE(description, '') AS description
         FROM institute_academic_calendar
         WHERE institution_id::text = $1
           AND start_date <= $3::date AND end_date >= $2::date
           ${typeClause}
         ORDER BY start_date ASC`,
        instParams
      )

      for (const row of instCalRes.rows) {
        const evType = row.event_type || 'Event'
        const isHoliday = evType.toLowerCase().includes('holiday')
        events.push({
          id: row.id,
          source: 'institute',
          title: row.event_title,
          eventType: evType,
          isHoliday,
          holidayType: 'Full Day',
          startDate: toIsoDate(row.start_date),
          endDate: toIsoDate(row.end_date),
          allDay: true,
          startTime: '',
          endTime: '',
          location: '',
          targetClasses: ['All Classes'],
          color: getDefaultColorForType(evType, isHoliday),
          description: row.description || '',
        })
      }
    } catch {
      // institute_academic_calendar may not exist
    }

    // Build date-wise calendar grid for every day in the month
    const days = []
    for (let d = 1; d <= lastDayNum; d++) {
      const iso = `${month}-${String(d).padStart(2, '0')}`
      const dt = new Date(`${iso}T00:00:00Z`)
      const dayEvents = events.filter((ev) => ev.startDate <= iso && ev.endDate >= iso)
      const primary = dayEvents[0] || null

      days.push({
        date: iso,
        dayOfMonth: d,
        dayShort: dt.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' }),
        isToday: iso === todayIso,
        isSelected: iso === selectedDateParam,
        isSunday: dt.getUTCDay() === 0,
        hasEvents: dayEvents.length > 0,
        eventCount: dayEvents.length,
        primaryColor: primary ? primary.color : null,
        primaryEventType: primary ? primary.eventType : null,
        events: dayEvents,
      })
    }

    const selectedDateEvents = events.filter(
      (ev) => ev.startDate <= selectedDateParam && ev.endDate >= selectedDateParam
    )

    const monthDate = new Date(`${month}-01T00:00:00Z`)
    const selDateObj = new Date(`${selectedDateParam}T00:00:00Z`)

    return NextResponse.json({
      success: true,
      student: {
        id: student.id,
        studentId: student.id,
        name: student.name,
        classId: student.class_id,
        sectionId: student.section_id,
        institutionId: student.institution_id,
        instituteName,
      },
      view,
      month,
      monthLabel: monthDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
      selectedDate: selectedDateParam,
      selectedDateLabel: Number.isNaN(selDateObj.getTime())
        ? selectedDateParam
        : selDateObj.toLocaleDateString('en-US', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            timeZone: 'UTC',
          }),
      legend: [
        { type: 'Exam', color: '#ef4444' },
        { type: 'Holiday', color: '#f97316' },
        { type: 'Event', color: '#0d9488' },
        { type: 'Meeting', color: '#2563eb' },
      ],
      selectedDateEvents,
      days,
      totalEvents: events.length,
      events,
    })
  } catch (err: any) {
    console.error('GET /api/student/academic-calendar error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to load student academic calendar' }, { status: 500 })
  }
}
