import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { ensureCalendarDb } from '@/lib/calendar-db'
import { decrypt } from '@/lib/session'
import { resolveClassAndSection } from '@/lib/class-section-resolver'

async function resolveInstitutionId(req: NextRequest): Promise<string> {
  const qInst = req.nextUrl.searchParams.get('institutionId')
  if (qInst) return qInst

  const authHeader = req.headers.get('authorization') || ''
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  const token = bearer || req.cookies.get('teacher_session')?.value || ''
  if (token) {
    const payload = await decrypt(token)
    if (payload?.userId) {
      const tRes = await pool.query(
        `SELECT institution_id FROM institute_teachers WHERE id = $1 LIMIT 1`,
        [payload.userId]
      )
      if (tRes.rows.length > 0) return tRes.rows[0].institution_id
    }
  }
  return ''
}

export async function GET(req: NextRequest) {
  try {
    await ensureCalendarDb()

    const institutionId = await resolveInstitutionId(req)
    const now = new Date()
    const rawMonth = (req.nextUrl.searchParams.get('month') || '').trim()
    const month = /^\d{4}-\d{2}$/.test(rawMonth)
      ? rawMonth
      : `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

    const eventType = (req.nextUrl.searchParams.get('eventType') || '').trim()
    const isHoliday = req.nextUrl.searchParams.get('isHoliday')
    const resolvedCS = institutionId
      ? await resolveClassAndSection(institutionId, {
          classId: req.nextUrl.searchParams.get('classId'),
          sectionId: req.nextUrl.searchParams.get('sectionId'),
          className: req.nextUrl.searchParams.get('className'),
          sectionName: req.nextUrl.searchParams.get('sectionName'),
        })
      : { classId: '', sectionId: '', className: (req.nextUrl.searchParams.get('className') || '').trim(), sectionName: (req.nextUrl.searchParams.get('sectionName') || '').trim() }
    const className = resolvedCS.className
    const sectionName = resolvedCS.sectionName
    const search = (req.nextUrl.searchParams.get('search') || '').trim()

    const params: any[] = [`${month}-01`]
    const conditions: string[] = [
      `(start_date <= ($1::date + INTERVAL '1 month' - INTERVAL '1 day') AND end_date >= $1::date)`,
    ]

    if (eventType) {
      params.push(eventType)
      conditions.push(`LOWER(event_type) = LOWER($${params.length})`)
    }

    if (isHoliday === 'true' || isHoliday === 'false') {
      params.push(isHoliday === 'true')
      conditions.push(`is_holiday = $${params.length}`)
    }

    if (className && className.toLowerCase() !== 'all classes') {
      params.push(`%${className}%`)
      conditions.push(`(target_classes::text ILIKE '%"All Classes"%' OR target_classes::text ILIKE $${params.length})`)
    }

    if (sectionName && sectionName.toLowerCase() !== 'all sections') {
      params.push(`%${sectionName}%`)
      conditions.push(`(target_classes::text ILIKE '%"All Classes"%' OR target_classes::text ILIKE $${params.length})`)
    }

    if (search) {
      params.push(`%${search}%`)
      const idx = params.length
      conditions.push(`(title ILIKE $${idx} OR COALESCE(description, '') ILIKE $${idx})`)
    }

    const [eventsRes, classesRes] = await Promise.all([
      pool.query(
        `SELECT
          id,
          institute_name as "instituteName",
          title,
          event_type as "eventType",
          is_holiday as "isHoliday",
          holiday_type as "holidayType",
          TO_CHAR(start_date, 'YYYY-MM-DD') as "startDate",
          TO_CHAR(end_date, 'YYYY-MM-DD') as "endDate",
          all_day as "allDay",
          start_time as "startTime",
          end_time as "endTime",
          location,
          target_classes as "targetClasses",
          color,
          description
         FROM school_academic_calendar
         WHERE ${conditions.join(' AND ')}
         ORDER BY start_date ASC, created_at ASC`,
        params
      ),
      institutionId
        ? pool.query(
            `SELECT DISTINCT
              c.id::text as "classId",
              sec.id::text as "sectionId",
              COALESCE(s.class_name, '') as "className",
              COALESCE(s.section_name, 'A') as "sectionName"
             FROM institute_students s
             LEFT JOIN institute_classes c
               ON c.institution_id = s.institution_id::text
              AND LOWER(TRIM(c.name)) = LOWER(TRIM(s.class_name))
             LEFT JOIN institute_sections sec
               ON sec.institution_id = s.institution_id::text
              AND sec.class_id = c.id
              AND LOWER(TRIM(sec.name)) = LOWER(TRIM(COALESCE(NULLIF(s.section_name, ''), 'A')))
             WHERE s.institution_id = $1 AND COALESCE(s.class_name, '') <> ''
             ORDER BY "className" ASC, "sectionName" ASC`,
            [institutionId]
          ).catch(() => ({ rows: [] as any[] }))
        : Promise.resolve({ rows: [] as any[] }),
    ])

    const classMap = new Map<string, { classId: string | null; className: string; sections: Array<{ sectionId: string | null; label: string }> }>()
    for (const r of classesRes.rows) {
      if (!classMap.has(r.className)) {
        classMap.set(r.className, { classId: r.classId || null, className: r.className, sections: [] })
      }
      const entry = classMap.get(r.className)!
      if (!entry.sections.some(s => s.label === r.sectionName)) {
        entry.sections.push({ sectionId: r.sectionId || null, label: r.sectionName })
      }
    }
    const classes = Array.from(classMap.values())

    // Build full month date-wise calendar (every day of the month)
    const [yearNum, monthNum] = month.split('-').map(Number)
    const daysInMonth = new Date(yearNum, monthNum, 0).getDate()
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

    const days = Array.from({ length: daysInMonth }, (_, i) => {
      const day = i + 1
      const dateStr = `${month}-${String(day).padStart(2, '0')}`
      const dayOfWeekIdx = new Date(yearNum, monthNum - 1, day).getDay()
      const dayName = dayNames[dayOfWeekIdx]

      const dayEvents = eventsRes.rows.filter(ev => ev.startDate <= dateStr && ev.endDate >= dateStr)

      let dayStatus = dayOfWeekIdx === 0 ? 'Sunday' : 'Working Day'
      if (dayEvents.length > 0) {
        const hasHoliday = dayEvents.some(e => e.isHoliday || String(e.eventType).toLowerCase() === 'holiday')
        if (hasHoliday) {
          dayStatus = 'Holiday'
        } else {
          dayStatus = dayEvents[0].eventType || 'Event'
        }
      }

      return {
        date: dateStr,
        day,
        dayName,
        dayStatus,
        events: dayEvents,
      }
    })

    return NextResponse.json({
      success: true,
      month,
      daysInMonth,
      classes,
      days,
      count: eventsRes.rows.length,
      data: eventsRes.rows,
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
