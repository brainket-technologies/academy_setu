import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { ensureCalendarDb } from '@/lib/calendar-db'

export async function GET(req: NextRequest) {
  try {
    await ensureCalendarDb()

    const month = (req.nextUrl.searchParams.get('month') || '').trim() // YYYY-MM
    const eventType = (req.nextUrl.searchParams.get('eventType') || '').trim()
    const isHoliday = req.nextUrl.searchParams.get('isHoliday')
    const className = (req.nextUrl.searchParams.get('className') || '').trim()
    const sectionName = (req.nextUrl.searchParams.get('sectionName') || '').trim()
    const search = (req.nextUrl.searchParams.get('search') || '').trim()

    const params: any[] = []
    const conditions: string[] = ['1=1']

    if (month && /^\d{4}-\d{2}$/.test(month)) {
      params.push(`${month}-01`)
      const idx = params.length
      conditions.push(
        `(start_date <= ($${idx}::date + INTERVAL '1 month' - INTERVAL '1 day') AND end_date >= $${idx}::date)`
      )
    }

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

    const res = await pool.query(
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
    )

    return NextResponse.json({
      success: true,
      count: res.rows.length,
      data: res.rows,
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
