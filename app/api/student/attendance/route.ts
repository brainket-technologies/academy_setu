import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { resolveStudentFromRequest } from '@/lib/student-homework'

/**
 * GET /api/student/attendance
 * Student My Attendance (Calendar View + List View + Monthly Summary + Selected Date Detail)
 * Query params:
 *   - studentId (optional if Bearer token or student_session cookie is present)
 *   - institutionId (optional)
 *   - session (optional e.g. 2026-27, defaults to current session)
 *   - month (optional YYYY-MM, defaults to current month)
 *   - date (optional YYYY-MM-DD, defaults to today)
 */
export async function GET(req: NextRequest) {
  try {
    await pool.query(`
      ALTER TABLE institute_attendance ADD COLUMN IF NOT EXISTS student_id VARCHAR(255) DEFAULT '';
      ALTER TABLE institute_attendance ADD COLUMN IF NOT EXISTS class_name VARCHAR(100) DEFAULT '';
      ALTER TABLE institute_attendance ADD COLUMN IF NOT EXISTS section_name VARCHAR(50) DEFAULT '';
      ALTER TABLE institute_attendance ADD COLUMN IF NOT EXISTS admission_no VARCHAR(100) DEFAULT '';
      ALTER TABLE institute_attendance ADD COLUMN IF NOT EXISTS source_mode VARCHAR(50) DEFAULT '';
      ALTER TABLE institute_attendance ADD COLUMN IF NOT EXISTS marked_by VARCHAR(255) DEFAULT '';
      ALTER TABLE institute_attendance ADD COLUMN IF NOT EXISTS in_time VARCHAR(50) DEFAULT '';
      ALTER TABLE institute_attendance ADD COLUMN IF NOT EXISTS out_time VARCHAR(50) DEFAULT '';
      ALTER TABLE institute_attendance ADD COLUMN IF NOT EXISTS remarks TEXT DEFAULT '';
    `)

    const resolved = await resolveStudentFromRequest(req)
    if (!resolved.student) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    const { searchParams } = new URL(req.url)
    const now = new Date()
    const todayIso = now.toISOString().slice(0, 10)
    const nowYear = now.getFullYear()
    const defaultSession = `${nowYear}-${String((nowYear + 1) % 100).padStart(2, '0')}`
    const sessionParam = searchParams.get('session')?.trim() || defaultSession

    // Parse session range (e.g. 2026-27 -> 2026-04-01 to 2027-03-31)
    const sessionMatch = /^(\d{4})-(\d{2,4})$/.exec(sessionParam)
    const sessionStartYear = sessionMatch ? Number(sessionMatch[1]) : nowYear
    const sessionStart = `${sessionStartYear}-04-01`
    const sessionEnd = `${sessionStartYear + 1}-03-31`

    const explicitMonth = searchParams.get('month')?.trim() || ''
    const selectedDateParam = searchParams.get('date')?.trim() || todayIso
    const inSessionDate = selectedDateParam >= sessionStart && selectedDateParam <= sessionEnd
    const rawMonth = explicitMonth || (inSessionDate ? selectedDateParam.slice(0, 7) : `${sessionStartYear}-04`)
    const month = /^\d{4}-\d{2}$/.test(rawMonth)
      ? rawMonth
      : `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

    const [yearNum, monthNum] = month.split('-').map(Number)
    const monthStart = `${month}-01`
    const lastDayNum = new Date(yearNum, monthNum, 0).getDate()
    const monthEnd = `${month}-${String(lastDayNum).padStart(2, '0')}`

    const effectiveStart = monthStart < sessionStart ? sessionStart : monthStart
    const effectiveEnd = monthEnd > sessionEnd ? sessionEnd : monthEnd

    const attRes =
      effectiveStart <= effectiveEnd
        ? await pool.query(
            `SELECT
               id::text AS id,
               TO_CHAR(attendance_date, 'YYYY-MM-DD') AS attendance_date,
               COALESCE(status, '') AS status,
               COALESCE(in_time, '') AS in_time,
               COALESCE(out_time, '') AS out_time,
               COALESCE(remarks, '') AS remarks,
               COALESCE(source_mode, '') AS source_mode,
               COALESCE(marked_by, '') AS marked_by,
               created_at
             FROM institute_attendance
             WHERE institution_id::text = $1
               AND attendance_date >= $2::date
               AND attendance_date <= $3::date
               AND (
                 student_id::text = $4
                 OR ($5 <> '' AND admission_no = $5)
                 OR (
                   LOWER(TRIM(student_name)) = LOWER(TRIM($6))
                   AND (COALESCE(class_name, '') = '' OR LOWER(TRIM(class_name)) = LOWER(TRIM($7)))
                 )
               )
             ORDER BY attendance_date DESC, created_at DESC`,
            [
              student.institution_id,
              effectiveStart,
              effectiveEnd,
              student.id,
              student.admission_no || '',
              student.name,
              student.class_name,
            ]
          )
        : { rows: [] }

    const recordByDate = new Map<string, any>()
    for (const row of attRes.rows) {
      if (!recordByDate.has(row.attendance_date)) {
        recordByDate.set(row.attendance_date, row)
      }
    }

    // Also check institute holidays in this month
    const holidayDates = new Set<string>()
    try {
      const holRes = await pool.query(
        `SELECT TO_CHAR(start_date, 'YYYY-MM-DD') AS start_date,
                TO_CHAR(end_date, 'YYYY-MM-DD') AS end_date
         FROM institute_academic_calendar
         WHERE institution_id::text = $1
           AND LOWER(COALESCE(event_type, '')) LIKE '%holiday%'
           AND start_date <= $3::date AND end_date >= $2::date`,
        [student.institution_id, monthStart, monthEnd]
      )
      for (const h of holRes.rows) {
        let cur = new Date(`${h.start_date}T00:00:00Z`)
        const end = new Date(`${h.end_date}T00:00:00Z`)
        while (cur <= end) {
          holidayDates.add(cur.toISOString().slice(0, 10))
          cur.setUTCDate(cur.getUTCDate() + 1)
        }
      }
    } catch {
      // ignore if calendar table unavailable
    }

    let present = 0
    let absent = 0
    let halfDay = 0
    let late = 0
    let leave = 0
    let holiday = 0
    let weekOff = 0

    const calendarDays = []
    for (let d = 1; d <= lastDayNum; d++) {
      const iso = `${month}-${String(d).padStart(2, '0')}`
      const dt = new Date(`${iso}T00:00:00Z`)
      const isSunday = dt.getUTCDay() === 0
      const rec = recordByDate.get(iso) || null

      let status = rec?.status || ''
      if (!status) {
        if (holidayDates.has(iso)) status = 'Holiday'
        else if (isSunday) status = 'Week Off'
      }

      const lower = status.toLowerCase()
      if (lower.includes('present')) present += 1
      else if (lower.includes('absent')) absent += 1
      else if (lower.includes('half')) halfDay += 1
      else if (lower.includes('late')) late += 1
      else if (lower.includes('leave')) leave += 1
      else if (lower.includes('holiday')) holiday += 1
      else if (lower.includes('week off')) weekOff += 1

      calendarDays.push({
        date: iso,
        dayOfMonth: d,
        dayShort: dt.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' }),
        isSunday,
        isToday: iso === todayIso,
        isSelected: iso === selectedDateParam,
        status: status || null,
        inTime: rec?.in_time || '',
        outTime: rec?.out_time || '',
        remarks: rec?.remarks || '',
        sourceMode: rec?.source_mode || '',
        markedBy: rec?.marked_by || '',
      })
    }

    const totalMarked = present + absent + halfDay + late + leave
    const attendancePercentage =
      totalMarked > 0 ? Number((((present + halfDay * 0.5 + late) / totalMarked) * 100).toFixed(1)) : 0

    const selectedRec = calendarDays.find((c) => c.date === selectedDateParam) || null
    const monthDate = new Date(`${month}-01T00:00:00Z`)
    const selDateObj = new Date(`${selectedDateParam}T00:00:00Z`)

    const list = attRes.rows.map((r) => ({
      id: r.id,
      date: r.attendance_date,
      status: r.status,
      inTime: r.in_time || '',
      outTime: r.out_time || '',
      remarks: r.remarks || '',
      sourceMode: r.source_mode || '',
      markedBy: r.marked_by || '',
    }))

    return NextResponse.json({
      success: true,
      session: sessionParam,
      sessions: [defaultSession],
      sessionRange: { startDate: sessionStart, endDate: sessionEnd },
      student: {
        id: student.id,
        studentId: student.id,
        name: student.name,
        classId: student.class_id,
        sectionId: student.section_id,
        rollNo: student.roll_no,
        admissionNo: student.admission_no,
        institutionId: student.institution_id,
        session: sessionParam,
      },
      month,
      monthLabel: monthDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }),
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
      summary: {
        present,
        absent,
        halfDay,
        late,
        leave,
        holiday,
        weekOff,
        totalMarked,
        attendancePercentage,
      },
      selectedDateRecord: selectedRec,
      calendarDays,
      list,
    })
  } catch (err: any) {
    console.error('GET /api/student/attendance error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to load student attendance' }, { status: 500 })
  }
}
