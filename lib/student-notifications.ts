import pool from '@/lib/db'
import { ResolvedStudent } from '@/lib/student-homework'

export async function ensureStudentNotificationTables() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS institute_notifications (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id UUID NOT NULL,
      title VARCHAR(255) NOT NULL,
      message TEXT NOT NULL DEFAULT '',
      target_audience VARCHAR(100) DEFAULT 'All',
      sent_date TIMESTAMPTZ DEFAULT NOW(),
      status VARCHAR(50) DEFAULT 'Sent',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS student_notification_states (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id VARCHAR(255) NOT NULL,
      notification_id UUID NOT NULL,
      student_id UUID NOT NULL,
      is_read BOOLEAN DEFAULT FALSE,
      is_deleted BOOLEAN DEFAULT FALSE,
      read_at TIMESTAMPTZ,
      updated_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE (notification_id, student_id)
    );
  `)
}

export async function getStudentNotificationsList(
  student: ResolvedStudent,
  filter: 'all' | 'unread' | 'read' = 'all'
) {
  await ensureStudentNotificationTables()

  const res = await pool.query(
    `SELECT
       n.id::text AS id,
       n.title,
       COALESCE(n.message, '') AS message,
       COALESCE(n.target_audience, 'All') AS target_audience,
       n.sent_date,
       COALESCE(n.status, 'Sent') AS status,
       n.created_at,
       COALESCE(s.is_read, FALSE) AS is_read,
       COALESCE(s.is_deleted, FALSE) AS is_deleted,
       s.read_at
     FROM institute_notifications n
     LEFT JOIN student_notification_states s
       ON s.notification_id = n.id
      AND s.student_id::text = $2
     WHERE n.institution_id::text = $1
       AND COALESCE(s.is_deleted, FALSE) = FALSE
       AND (
         COALESCE(n.target_audience, '') = ''
         OR n.target_audience ILIKE '%All%'
         OR n.target_audience ILIKE '%Student%'
         OR ($3 <> '' AND n.target_audience ILIKE '%' || $3 || '%')
       )
       AND n.target_audience NOT ILIKE '%Teacher Only%'
     ORDER BY COALESCE(n.sent_date, n.created_at) DESC`,
    [student.institution_id, student.id, student.class_name || '']
  )

  const allItems = res.rows.map((r) => ({
    id: r.id,
    title: r.title,
    message: r.message,
    targetAudience: r.target_audience,
    isRead: Boolean(r.is_read),
    readAt: r.read_at ? new Date(r.read_at).toISOString() : null,
    sentAt: r.sent_date ? new Date(r.sent_date).toISOString() : new Date(r.created_at).toISOString(),
  }))

  const unreadCount = allItems.filter((n) => !n.isRead).length
  const readCount = allItems.filter((n) => n.isRead).length

  const filtered =
    filter === 'unread'
      ? allItems.filter((n) => !n.isRead)
      : filter === 'read'
        ? allItems.filter((n) => n.isRead)
        : allItems

  return {
    summary: {
      total: allItems.length,
      unread: unreadCount,
      read: readCount,
    },
    notifications: filtered,
  }
}
