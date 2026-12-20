import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'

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

    const className = (req.nextUrl.searchParams.get('className') || '').trim()
    const section = (req.nextUrl.searchParams.get('section') || 'A').trim()
    const date = (req.nextUrl.searchParams.get('date') || '').trim()
    const dayOfWeek = (req.nextUrl.searchParams.get('dayOfWeek') || (date ? getDayFromDate(date) : '')).trim()

    const params: any[] = [institutionId]
    const conditions: string[] = ['institution_id = $1']

    if (className) {
      params.push(className)
      conditions.push(`LOWER(class_name) = LOWER($${params.length})`)
    }
    if (section) {
      params.push(section)
      conditions.push(`LOWER(section) = LOWER($${params.length})`)
    }
    if (dayOfWeek) {
      params.push(dayOfWeek)
      conditions.push(`LOWER(day_of_week) = LOWER($${params.length})`)
    }

    const res = await pool.query(
      `SELECT
        id,
        institution_id as "institutionId",
        class_name as "className",
        section,
        day_of_week as "dayOfWeek",
        is_weekly_off as "isWeeklyOff",
        periods
       FROM institute_timetables
       WHERE ${conditions.join(' AND ')}
       ORDER BY class_name ASC, section ASC`,
      params
    )

    return NextResponse.json({
      success: true,
      dayOfWeek: dayOfWeek || null,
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

export async function POST(req: NextRequest) {
  try {
    await ensureTimetableTable()
    const body = await req.json()
    const institutionId = await resolveInstitutionId(req, body.institutionId)
    const className = String(body.className || '').trim()
    const section = String(body.section || 'A').trim()
    const dayOfWeek = String(body.dayOfWeek || '').trim()

    if (!institutionId || !className || !dayOfWeek) {
      return NextResponse.json(
        { success: false, error: 'institutionId, className, and dayOfWeek are required' },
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
