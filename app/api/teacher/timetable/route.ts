import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'
import { resolveClassAndSection } from '@/lib/class-section-resolver'

async function ensureTimetableTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS institute_timetables (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id VARCHAR(255) NOT NULL,
      class_name VARCHAR(100) NOT NULL,
      section VARCHAR(50) NOT NULL DEFAULT 'A',
      day_of_week VARCHAR(20) NOT NULL,
      is_weekly_off BOOLEAN DEFAULT FALSE,
      periods JSONB DEFAULT '[]'::jsonb,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE (institution_id, class_name, section, day_of_week)
    );
    CREATE INDEX IF NOT EXISTS idx_inst_tt_inst ON institute_timetables(institution_id);
  `)
}

async function resolveInstitutionId(req: NextRequest, bodyInstId?: string): Promise<string> {
  if (bodyInstId) return bodyInstId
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

function getDayFromDate(dateStr: string): string {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  const d = new Date(dateStr)
  return Number.isNaN(d.getTime()) ? days[new Date().getDay()] : days[d.getDay()]
}

export async function GET(req: NextRequest) {
  try {
    await ensureTimetableTable()
    const institutionId = await resolveInstitutionId(req)
    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId is required (or pass Teacher Bearer token)' },
        { status: 400 }
      )
    }

    const resolvedCS = await resolveClassAndSection(institutionId, {
      classId: req.nextUrl.searchParams.get('classId'),
      sectionId: req.nextUrl.searchParams.get('sectionId'),
      className: req.nextUrl.searchParams.get('className'),
      sectionName: req.nextUrl.searchParams.get('sectionName') || req.nextUrl.searchParams.get('section'),
    })
    const className = resolvedCS.className
    const section = resolvedCS.sectionName || 'A'
    const date = (req.nextUrl.searchParams.get('date') || '').trim()
    const dayOfWeek = (req.nextUrl.searchParams.get('dayOfWeek') || (date ? getDayFromDate(date) : '')).trim()

    const params: any[] = [institutionId]
    const conditions: string[] = ['t.institution_id = $1']

    if (className && className.toLowerCase() !== 'all classes') {
      params.push(className)
      conditions.push(`LOWER(TRIM(t.class_name)) = LOWER(TRIM($${params.length}))`)
    }
    if (section && section.toLowerCase() !== 'all sections') {
      params.push(section)
      conditions.push(`(LOWER(TRIM(COALESCE(t.section, ''))) = LOWER(TRIM($${params.length})) OR LOWER(TRIM(COALESCE(t.section, ''))) IN ('all', 'all sections', ''))`)
    }
    if (dayOfWeek) {
      params.push(dayOfWeek)
      params.push(dayOfWeek.slice(0, 3))
      conditions.push(`(LOWER(TRIM(t.day_of_week)) = LOWER(TRIM($${params.length - 1})) OR LOWER(LEFT(TRIM(t.day_of_week), 3)) = LOWER($${params.length}))`)
    }

    const res = await pool.query(
      `SELECT
        t.id,
        t.institution_id as "institutionId",
        c.id::text as "classId",
        sec.id::text as "sectionId",
        t.class_name as "className",
        t.section,
        t.day_of_week as "dayOfWeek",
        t.is_weekly_off as "isWeeklyOff",
        t.periods
       FROM institute_timetables t
       LEFT JOIN institute_classes c
         ON c.institution_id = t.institution_id
        AND LOWER(TRIM(c.name)) = LOWER(TRIM(t.class_name))
       LEFT JOIN institute_sections sec
         ON sec.institution_id = t.institution_id
        AND sec.class_id = c.id
        AND LOWER(TRIM(sec.name)) = LOWER(TRIM(COALESCE(NULLIF(t.section, ''), 'A')))
       WHERE ${conditions.join(' AND ')}
       ORDER BY t.class_name ASC, t.section ASC`,
      params
    )

    let data = res.rows

    // Fallback to flat institute_timetable table if institute_timetables returned 0 rows
    if (data.length === 0) {
      try {
        const flatParams: any[] = [institutionId]
        const flatConds: string[] = ['ft.institution_id::text = $1']
        if (className && className.toLowerCase() !== 'all classes') {
          flatParams.push(className)
          flatConds.push(`LOWER(TRIM(ft.class_name)) = LOWER(TRIM($${flatParams.length}))`)
        }
        if (section && section.toLowerCase() !== 'all sections') {
          flatParams.push(section)
          flatConds.push(`(LOWER(TRIM(COALESCE(ft.section, ''))) = LOWER(TRIM($${flatParams.length})) OR LOWER(TRIM(COALESCE(ft.section, ''))) IN ('all', 'all sections', ''))`)
        }
        if (dayOfWeek) {
          flatParams.push(dayOfWeek)
          flatParams.push(dayOfWeek.slice(0, 3))
          flatConds.push(`(LOWER(TRIM(COALESCE(ft.day, ''))) = LOWER(TRIM($${flatParams.length - 1})) OR LOWER(LEFT(TRIM(COALESCE(ft.day, '')), 3)) = LOWER($${flatParams.length}))`)
        }

        const flatRes = await pool.query(
          `SELECT
             ft.id::text as id,
             ft.institution_id::text as "institutionId",
             c.id::text as "classId",
             sec.id::text as "sectionId",
             ft.class_name as "className",
             COALESCE(NULLIF(ft.section, ''), 'A') as section,
             COALESCE(NULLIF(ft.day, ''), $2) as "dayOfWeek",
             ft.start_time as "startTime",
             ft.end_time as "endTime",
             ft.subject,
             COALESCE(ft.teacher_name, '') as "teacherName",
             ft.room_no as "roomNo"
           FROM institute_timetable ft
           LEFT JOIN institute_classes c
             ON c.institution_id = ft.institution_id::text
            AND LOWER(TRIM(c.name)) = LOWER(TRIM(ft.class_name))
           LEFT JOIN institute_sections sec
             ON sec.institution_id = ft.institution_id::text
            AND sec.class_id = c.id
            AND LOWER(TRIM(sec.name)) = LOWER(TRIM(COALESCE(NULLIF(ft.section, ''), 'A')))
           WHERE ${flatConds.join(' AND ')}
           ORDER BY ft.class_name ASC, ft.section ASC, ft.start_time ASC NULLS LAST`,
          flatParams
        )

        if (flatRes.rows.length > 0) {
          const grouped = new Map<string, any>()
          for (const row of flatRes.rows) {
            const key = `${row.className}__${row.section}__${row.dayOfWeek}`
            if (!grouped.has(key)) {
              grouped.set(key, {
                id: row.id,
                institutionId: row.institutionId,
                classId: row.classId || resolvedCS.classId || null,
                sectionId: row.sectionId || resolvedCS.sectionId || null,
                className: row.className,
                section: row.section,
                dayOfWeek: dayOfWeek || row.dayOfWeek,
                isWeeklyOff: String(dayOfWeek || row.dayOfWeek).toLowerCase() === 'sunday',
                periods: [],
              })
            }
            const subject = String(row.subject || '').trim()
            if (subject) {
              const isLunch = subject.toLowerCase().includes('lunch')
              grouped.get(key).periods.push({
                startTime: String(row.startTime || '').trim(),
                endTime: String(row.endTime || '').trim(),
                subject: isLunch ? 'Lunch Break' : subject,
                teacherName: isLunch ? '' : String(row.teacherName || '').trim(),
                roomNo: row.roomNo || null,
                isLunchBreak: isLunch,
              })
            }
          }
          data = Array.from(grouped.values())
        }
      } catch {
        // institute_timetable table may not exist
      }
    }

    return NextResponse.json({
      success: true,
      dayOfWeek: dayOfWeek || null,
      count: data.length,
      data,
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
    await ensureTimetableTable()
    const body = await req.json()
    const institutionId = await resolveInstitutionId(req, body.institutionId)
    const resolvedCS = institutionId
      ? await resolveClassAndSection(institutionId, {
          classId: body.classId,
          sectionId: body.sectionId,
          className: body.className,
          sectionName: body.sectionName || body.section,
        })
      : { classId: '', sectionId: '', className: String(body.className || '').trim(), sectionName: String(body.section || body.sectionName || 'A').trim() }
    const className = resolvedCS.className
    const section = resolvedCS.sectionName || 'A'
    const dayOfWeek = String(body.dayOfWeek || '').trim()

    if (!institutionId || !className || !dayOfWeek) {
      return NextResponse.json(
        { success: false, error: 'institutionId, classId (or className), and dayOfWeek are required' },
        { status: 400 }
      )
    }

    const periods = Array.isArray(body.periods) ? body.periods : []

    const res = await pool.query(
      `INSERT INTO institute_timetables (
        institution_id, class_name, section, day_of_week, is_weekly_off, periods
      ) VALUES ($1, $2, $3, $4, $5, $6::jsonb)
      ON CONFLICT (institution_id, class_name, section, day_of_week)
      DO UPDATE SET
        is_weekly_off = EXCLUDED.is_weekly_off,
        periods = EXCLUDED.periods,
        updated_at = NOW()
      RETURNING
        id,
        institution_id as "institutionId",
        class_name as "className",
        section,
        day_of_week as "dayOfWeek",
        is_weekly_off as "isWeeklyOff",
        periods`,
      [
        institutionId,
        className,
        section,
        dayOfWeek,
        Boolean(body.isWeeklyOff),
        JSON.stringify(periods),
      ]
    )

    return NextResponse.json({
      success: true,
      message: 'Timetable saved successfully',
      data: res.rows[0],
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
