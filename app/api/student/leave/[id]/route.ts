import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { resolveStudentFromRequest } from '@/lib/student-homework'

/**
 * GET /api/student/leave/[id]
 * Step 3: Leave Details & Application Timeline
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
    const leaveId = (id || '').trim()
    if (!leaveId) {
      return NextResponse.json({ error: 'Leave ID is required' }, { status: 400 })
    }

    const res = await pool.query(
      `SELECT
         id::text AS id,
         leave_type,
         leave_abbr,
         TO_CHAR(apply_date, 'YYYY-MM-DD') AS apply_date,
         TO_CHAR(from_date, 'YYYY-MM-DD') AS from_date,
         TO_CHAR(to_date, 'YYYY-MM-DD') AS to_date,
         duration,
         approved_days,
         reason,
         status,
         COALESCE(attachment_name, '') AS attachment_name,
         COALESCE(attachment_url, '') AS attachment_url,
         COALESCE(approved_by, '') AS approved_by,
         TO_CHAR(action_date, 'YYYY-MM-DD') AS action_date,
         COALESCE(action_notes, '') AS action_notes,
         created_at,
         updated_at
       FROM institute_leave_requests
       WHERE id::text = $1
         AND institution_id::text = $2
         AND LOWER(COALESCE(user_type, 'Student')) = 'student'
       LIMIT 1`,
      [leaveId, student.institution_id]
    )

    if (res.rows.length === 0) {
      return NextResponse.json({ error: 'Leave request not found' }, { status: 404 })
    }

    const row = res.rows[0]
    const status = row.status || 'Pending'
    const isReviewed = status.toLowerCase() !== 'pending'

    const timeline = [
      {
        title: 'Application Submitted',
        timestamp: row.created_at ? new Date(row.created_at).toISOString() : null,
        completed: true,
        reviewer: null,
        notes: null,
      },
      {
        title:
          status.toLowerCase() === 'approved'
            ? 'Approved by Class Teacher'
            : status.toLowerCase() === 'rejected'
              ? 'Rejected by Class Teacher'
              : 'Pending Teacher Review',
        timestamp: isReviewed
          ? (row.action_date || (row.updated_at ? new Date(row.updated_at).toISOString() : null))
          : null,
        completed: isReviewed,
        reviewer: row.approved_by || null,
        notes: row.action_notes || null,
      },
    ]

    return NextResponse.json({
      success: true,
      student: {
        id: student.id,
        studentId: student.id,
        name: student.name,
        classId: student.class_id,
        sectionId: student.section_id,
      },
      leave: {
        id: row.id,
        leaveType: row.leave_type,
        leaveAbbr: row.leave_abbr || 'CL',
        applyDate: row.apply_date || '',
        fromDate: row.from_date || '',
        toDate: row.to_date || '',
        duration: Number(row.duration ?? 1),
        approvedDays: row.approved_days != null ? Number(row.approved_days) : null,
        reason: row.reason || '',
        status,
        attachmentName: row.attachment_name || '',
        attachmentUrl: row.attachment_url || '',
        approvedBy: row.approved_by || '',
        actionDate: row.action_date || '',
        actionNotes: row.action_notes || '',
        createdAt: row.created_at ? new Date(row.created_at).toISOString() : null,
      },
      timeline,
    })
  } catch (err: any) {
    console.error('GET /api/student/leave/[id] error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to load leave details' }, { status: 500 })
  }
}
