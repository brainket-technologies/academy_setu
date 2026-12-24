import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { resolveStudentFromRequest } from '@/lib/student-homework'
import { ensureStudentNotificationTables, getStudentNotificationsList } from '@/lib/student-notifications'

/**
 * GET /api/student/notifications
 * List Notifications (filter: all | unread | read)
 */
export async function GET(req: NextRequest) {
  try {
    const resolved = await resolveStudentFromRequest(req)
    if (!resolved.student) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    const { searchParams } = new URL(req.url)
    const rawFilter = (searchParams.get('filter')?.trim() || 'all').toLowerCase()
    const filter: 'all' | 'unread' | 'read' =
      rawFilter === 'unread' ? 'unread' : rawFilter === 'read' ? 'read' : 'all'

    const data = await getStudentNotificationsList(student, filter)

    return NextResponse.json({
      success: true,
      student: {
        id: student.id,
        studentId: student.id,
        name: student.name,
        classId: student.class_id,
        sectionId: student.section_id,
        institutionId: student.institution_id,
      },
      filter,
      summary: data.summary,
      notifications: data.notifications,
    })
  } catch (err: any) {
    console.error('GET /api/student/notifications error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to load notifications' }, { status: 500 })
  }
}

/**
 * PATCH /api/student/notifications
 * Mark all notifications as read for the logged-in student
 */
export async function PATCH(req: NextRequest) {
  try {
    await ensureStudentNotificationTables()

    const body = await req.json().catch(() => ({}))
    const reqUrl = new URL(req.url)
    if (body.studentId && !reqUrl.searchParams.get('studentId')) {
      reqUrl.searchParams.set('studentId', String(body.studentId))
    }
    const syntheticReq = new NextRequest(reqUrl.toString(), { headers: req.headers })
    const resolved = await resolveStudentFromRequest(syntheticReq)
    if (!resolved.student) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    const listData = await getStudentNotificationsList(student, 'unread')

    for (const n of listData.notifications) {
      await pool.query(
        `INSERT INTO student_notification_states (institution_id, notification_id, student_id, is_read, read_at, updated_at)
         VALUES ($1, $2::uuid, $3::uuid, TRUE, NOW(), NOW())
         ON CONFLICT (notification_id, student_id)
         DO UPDATE SET is_read = TRUE, read_at = COALESCE(student_notification_states.read_at, NOW()), updated_at = NOW()`,
        [student.institution_id, n.id, student.id]
      )
    }

    return NextResponse.json({
      success: true,
      message: 'All notifications marked as read',
      markedCount: listData.notifications.length,
    })
  } catch (err: any) {
    console.error('PATCH /api/student/notifications error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to mark all notifications as read' }, { status: 500 })
  }
}
