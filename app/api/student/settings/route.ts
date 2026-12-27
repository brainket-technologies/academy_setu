import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { resolveStudentFromRequest } from '@/lib/student-homework'

async function ensureStudentSettingsTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS student_app_settings (
      student_id VARCHAR(255) PRIMARY KEY,
      institution_id VARCHAR(255) NOT NULL DEFAULT '',
      notifications_enabled BOOLEAN NOT NULL DEFAULT TRUE,
      app_update_alert_enabled BOOLEAN NOT NULL DEFAULT TRUE,
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );
  `)
}

/**
 * GET /api/student/settings
 * Returns student's notification & app update alert settings.
 */
export async function GET(req: NextRequest) {
  try {
    await ensureStudentSettingsTable()
    const resolved = await resolveStudentFromRequest(req)
    if (!resolved.student) {
      return NextResponse.json({ success: false, error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    const res = await pool.query(
      `SELECT notifications_enabled, app_update_alert_enabled
       FROM student_app_settings
       WHERE student_id = $1
       LIMIT 1`,
      [student.id]
    )

    const row = res.rows[0]
    return NextResponse.json({
      success: true,
      settings: {
        notificationsEnabled: row ? Boolean(row.notifications_enabled) : true,
        appUpdateAlertEnabled: row ? Boolean(row.app_update_alert_enabled) : true,
      },
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to load student settings' },
      { status: 500 }
    )
  }
}

async function handleUpdateSettings(req: NextRequest) {
  try {
    await ensureStudentSettingsTable()
    const body = await req.json().catch(() => ({}))
    const reqUrl = new URL(req.url)
    if (body.studentId && !reqUrl.searchParams.get('studentId')) {
      reqUrl.searchParams.set('studentId', String(body.studentId))
    }
    const syntheticReq = new NextRequest(reqUrl.toString(), { headers: req.headers })
    const resolved = await resolveStudentFromRequest(syntheticReq)
    if (!resolved.student) {
      return NextResponse.json({ success: false, error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    const current = await pool.query(
      `SELECT notifications_enabled, app_update_alert_enabled
       FROM student_app_settings
       WHERE student_id = $1
       LIMIT 1`,
      [student.id]
    )

    const prevNotif = current.rows[0] ? Boolean(current.rows[0].notifications_enabled) : true
    const prevUpdate = current.rows[0] ? Boolean(current.rows[0].app_update_alert_enabled) : true

    const notificationsEnabled =
      body.notificationsEnabled !== undefined ? Boolean(body.notificationsEnabled) : prevNotif
    const appUpdateAlertEnabled =
      body.appUpdateAlertEnabled !== undefined ? Boolean(body.appUpdateAlertEnabled) : prevUpdate

    await pool.query(
      `INSERT INTO student_app_settings (student_id, institution_id, notifications_enabled, app_update_alert_enabled, updated_at)
       VALUES ($1, $2, $3, $4, NOW())
       ON CONFLICT (student_id)
       DO UPDATE SET
         institution_id = EXCLUDED.institution_id,
         notifications_enabled = EXCLUDED.notifications_enabled,
         app_update_alert_enabled = EXCLUDED.app_update_alert_enabled,
         updated_at = NOW()`,
      [student.id, student.institution_id, notificationsEnabled, appUpdateAlertEnabled]
    )

    return NextResponse.json({
      success: true,
      message: 'Settings updated successfully',
      settings: {
        notificationsEnabled,
        appUpdateAlertEnabled,
      },
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to update student settings' },
      { status: 500 }
    )
  }
}

export async function PATCH(req: NextRequest) {
  return handleUpdateSettings(req)
}

export async function POST(req: NextRequest) {
  return handleUpdateSettings(req)
}
