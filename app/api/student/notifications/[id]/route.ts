import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { resolveStudentFromRequest } from '@/lib/student-homework'
import { ensureStudentNotificationTables, getStudentNotificationsList } from '@/lib/student-notifications'

/**
 * GET /api/student/notifications/[id]
 * Notification Details (optionally marks as read when ?markAsRead=true)
 */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const resolved = await resolveStudentFromRequest(req)
    if (!resolved.student) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    const { id } = await context.params
    const notifId = (id || '').trim()
    const markAsRead = new URL(req.url).searchParams.get('markAsRead') === 'true'

    const data = await getStudentNotificationsList(student, 'all')
    const item = data.notifications.find((n) => n.id === notifId)

    if (!item) {
      return NextResponse.json({ error: 'Notification not found' }, { status: 404 })
    }

    if (markAsRead && !item.isRead) {
      await pool.query(
        `INSERT INTO student_notification_states (institution_id, notification_id, student_id, is_read, read_at, updated_at)
         VALUES ($1, $2::uuid, $3::uuid, TRUE, NOW(), NOW())
         ON CONFLICT (notification_id, student_id)
         DO UPDATE SET is_read = TRUE, read_at = NOW(), updated_at = NOW()`,
        [student.institution_id, notifId, student.id]
      )
      item.isRead = true
      item.readAt = new Date().toISOString()
    }

    return NextResponse.json({
      success: true,
      student: {
        id: student.id,
        studentId: student.id,
        name: student.name,
        classId: student.class_id,
        sectionId: student.section_id,
      },
      notification: item,
    })
  } catch (err: any) {
    console.error('GET /api/student/notifications/[id] error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to load notification detail' }, { status: 500 })
  }
}

/**
 * PATCH /api/student/notifications/[id]
 * Mark notification as read or unread ({ isRead: true | false })
 */
export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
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
    const { id } = await context.params
    const notifId = (id || '').trim()
    const isRead = body.isRead !== undefined ? Boolean(body.isRead) : true

    await pool.query(
      `INSERT INTO student_notification_states (institution_id, notification_id, student_id, is_read, read_at, updated_at)
       VALUES ($1, $2::uuid, $3::uuid, $4, CASE WHEN $4 THEN NOW() ELSE NULL END, NOW())
       ON CONFLICT (notification_id, student_id)
       DO UPDATE SET is_read = $4, read_at = CASE WHEN $4 THEN NOW() ELSE NULL END, updated_at = NOW()`,
      [student.institution_id, notifId, student.id, isRead]
    )

    return NextResponse.json({
      success: true,
      message: isRead ? 'Notification marked as read' : 'Notification marked as unread',
      notificationId: notifId,
      isRead,
    })
  } catch (err: any) {
    console.error('PATCH /api/student/notifications/[id] error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to update notification status' }, { status: 500 })
  }
}

/**
 * DELETE /api/student/notifications/[id]
 * Delete (hide) notification for the logged-in student
 */
export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureStudentNotificationTables()

    const resolved = await resolveStudentFromRequest(req)
    if (!resolved.student) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    const { id } = await context.params
    const notifId = (id || '').trim()

    await pool.query(
      `INSERT INTO student_notification_states (institution_id, notification_id, student_id, is_deleted, updated_at)
       VALUES ($1, $2::uuid, $3::uuid, TRUE, NOW())
       ON CONFLICT (notification_id, student_id)
       DO UPDATE SET is_deleted = TRUE, updated_at = NOW()`,
      [student.institution_id, notifId, student.id]
    )

    return NextResponse.json({
      success: true,
      message: 'Notification deleted successfully',
      notificationId: notifId,
    })
  } catch (err: any) {
    console.error('DELETE /api/student/notifications/[id] error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to delete notification' }, { status: 500 })
  }
}
