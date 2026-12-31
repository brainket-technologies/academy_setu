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

    if (className) {
      params.push(className)
      conditions.push(`LOWER(t.class_name) = LOWER($${params.length})`)
    }
    if (section) {
      params.push(section)
      conditions.push(`LOWER(t.section) = LOWER($${params.length})`)
    }
    if (dayOfWeek) {
      params.push(dayOfWeek)
      conditions.push(`LOWER(t.day_of_week) = LOWER($${params.length})`)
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
