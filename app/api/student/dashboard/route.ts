import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { getStudentHomeworksMerged, resolveStudentFromRequest } from '@/lib/student-homework'
import { getStudentNotificationsList } from '@/lib/student-notifications'

/**
 * GET /api/student/dashboard
 * Student Home Dashboard: Fee Summary (currentDue, totalDue, totalPaid, totalFee),
 * Today's Attendance Status, Today's Homework Status, and Unread Notification Count.
 */
export async function GET(req: NextRequest) {
  try {
    const resolved = await resolveStudentFromRequest(req)
    if (!resolved.student) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    const { searchParams } = new URL(req.url)
    const todayIso = new Date().toISOString().slice(0, 10)
    const nowYear = new Date().getFullYear()
    const defaultSession = `${nowYear}-${String((nowYear + 1) % 100).padStart(2, '0')}`
    const requestedSession = searchParams.get('session')?.trim() || ''

    let sessions: string[] = [
      `${nowYear - 1}-${String(nowYear % 100).padStart(2, '0')}`,
      defaultSession,
      `${nowYear + 1}-${String((nowYear + 2) % 100).padStart(2, '0')}`,
    ]
    try {
      const sesRes = await pool.query(`SELECT name FROM income_sessions ORDER BY name DESC LIMIT 10`)
      const dbSessions = sesRes.rows.map((r: any) => String(r.name || '').trim()).filter(Boolean)
      if (dbSessions.length > 0) {
        sessions = Array.from(new Set([...dbSessions, ...sessions]))
      }
    } catch {
      // ignore
    }
    const currentSession = requestedSession || defaultSession

    // 1. Fee Summary
    let totalFee = 0
    let totalPaid = 0
    let recordedDue = 0

    try {
      const setupRes = await pool.query(
        `SELECT COALESCE(SUM(amount), 0)::numeric AS total_fee
         FROM institute_fees_setup
         WHERE institution_id::text = $1
           AND (
             COALESCE(fee_class, '') = ''
             OR fee_class ILIKE '%All%'
             OR ($2 <> '' AND LOWER(TRIM(fee_class)) = LOWER(TRIM($2)))
           )`,
        [student.institution_id, student.class_name || '']
      )
      totalFee = Number(setupRes.rows[0]?.total_fee ?? 0)
    } catch {
      // ignore if setup table unavailable
    }

    try {
      const stFeeRes = await pool.query(
        `SELECT COALESCE(fee, 0)::numeric AS student_fee, COALESCE(avatar, '') AS avatar
         FROM institute_students WHERE id::text = $1 LIMIT 1`,
        [student.id]
      )
      const fallbackFee = Number(stFeeRes.rows[0]?.student_fee ?? 0)
      if (totalFee === 0 && fallbackFee > 0) totalFee = fallbackFee
    } catch {
      // ignore
    }

    try {
      const collRes = await pool.query(
        `SELECT
           COALESCE(SUM(paid_amount), 0)::numeric AS total_paid,
           COALESCE(SUM(due_amount), 0)::numeric AS total_due
         FROM institute_fees_collection
         WHERE institution_id::text = $1
           AND LOWER(TRIM(student_name)) = LOWER(TRIM($2))`,
        [student.institution_id, student.name]
      )
      totalPaid = Number(collRes.rows[0]?.total_paid ?? 0)
      recordedDue = Number(collRes.rows[0]?.total_due ?? 0)
    } catch {
      // ignore
    }

    const totalDue = Math.max(0, totalFee > 0 ? totalFee - totalPaid : recordedDue)
    const currentDue = recordedDue > 0 ? recordedDue : totalDue

    // 2. Attendance Today Status
    let attendanceStatus = 'Not Marked'
    try {
      const attRes = await pool.query(
        `SELECT COALESCE(status, 'Not Marked') AS status
         FROM institute_attendance
         WHERE institution_id::text = $1
           AND attendance_date = $2::date
           AND (
             student_id::text = $3
             OR ($4 <> '' AND admission_no = $4)
             OR LOWER(TRIM(student_name)) = LOWER(TRIM($5))
           )
         ORDER BY created_at DESC
         LIMIT 1`,
        [student.institution_id, todayIso, student.id, student.admission_no || '', student.name]
      )
      if (attRes.rows.length > 0 && attRes.rows[0].status) {
        attendanceStatus = attRes.rows[0].status
      }
    } catch {
      // ignore
    }

    // 3. Homework Status
    const allHomeworks = await getStudentHomeworksMerged(student)
    const todayHomeworks = allHomeworks.filter(
      (h) => h.assignedDate === todayIso || h.submissionDate === todayIso || h.createdAt.slice(0, 10) === todayIso
    )
    const scopeHomeworks = todayHomeworks.length > 0 ? todayHomeworks : allHomeworks
    const hwCompletedCount = scopeHomeworks.filter((h) => h.isCompleted).length
    const hwPendingCount = scopeHomeworks.filter((h) => !h.isCompleted).length
    const homeworkStatus =
      scopeHomeworks.length === 0
        ? 'No Homework'
        : hwPendingCount === 0
          ? 'Completed'
          : 'Not Completed'

    // 4. Unread Notifications Count
    const notifData = await getStudentNotificationsList(student, 'all')

    return NextResponse.json({
      success: true,
      session: currentSession,
      sessions,
      student: {
        id: student.id,
        studentId: student.id,
        name: student.name,
        classId: student.class_id,
        sectionId: student.section_id,
        rollNo: student.roll_no,
        admissionNo: student.admission_no,
        institutionId: student.institution_id,
        session: currentSession,
      },
      fees: {
        currentDue,
        totalDue,
        totalPaid,
        totalFee,
      },
      attendanceToday: {
        date: todayIso,
        status: attendanceStatus,
        isPresent: attendanceStatus.toLowerCase().includes('present'),
        label:
          attendanceStatus === 'Not Marked'
            ? `${student.name} Attendance Not Marked Today`
            : `${student.name} ${attendanceStatus} Today`,
      },
      homeworkToday: {
        date: todayIso,
        status: homeworkStatus,
        isCompleted: homeworkStatus === 'Completed',
        totalCount: scopeHomeworks.length,
        completedCount: hwCompletedCount,
        pendingCount: hwPendingCount,
        label:
          homeworkStatus === 'No Homework'
            ? 'No Homework Assigned Today'
            : homeworkStatus === 'Completed'
              ? 'Today Homework are completed'
              : 'Today Homework are not completed',
      },
      notifications: {
        unreadCount: notifData.summary.unread,
        totalCount: notifData.summary.total,
      },
    })
  } catch (err: any) {
    console.error('GET /api/student/dashboard error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to load student dashboard' }, { status: 500 })
  }
}
