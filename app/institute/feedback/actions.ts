'use server'

import pool from '@/lib/db'
import { getSession } from '@/lib/session'
import { ensureFeedbackTable } from '@/lib/feedback-db'

export interface FeedbackItem {
  id: string
  institutionId: string
  feedbackCode: string
  feedbackAbout: 'Staff Member' | 'Organization / Facility'
  employeeRole: string
  staffId: string
  staffName: string
  departmentArea: string
  subject: string
  details: string
  rating: number
  attachmentName: string
  attachmentUrl: string
  status: 'Open' | 'In Progress' | 'Closed'
  resolutionNotes: string
  submittedBy: string
  createdDate: string
}

export async function fetchFeedbacks() {
  const session = await getSession('institute_session')
  if (!session?.userId) return { success: false, error: 'Unauthorized', data: [] as FeedbackItem[] }

  try {
    await ensureFeedbackTable()
    const res = await pool.query(
      `SELECT
        id,
        institution_id as "institutionId",
        feedback_code as "feedbackCode",
        feedback_about as "feedbackAbout",
        employee_role as "employeeRole",
        staff_id as "staffId",
        staff_name as "staffName",
        department_area as "departmentArea",
        subject,
        details,
        rating,
        attachment_name as "attachmentName",
        attachment_url as "attachmentUrl",
        status,
        resolution_notes as "resolutionNotes",
        submitted_by as "submittedBy",
        TO_CHAR(created_at, 'YYYY-MM-DD') as "createdDate"
       FROM institute_feedbacks
       WHERE institution_id = $1
       ORDER BY created_at DESC`,
      [session.userId]
    )
    return { success: true, data: res.rows as FeedbackItem[] }
  } catch (err: any) {
    return { success: false, error: err?.message || 'Failed to load feedback', data: [] as FeedbackItem[] }
  }
}

export async function fetchFeedbackStaffOptions() {
  const session = await getSession('institute_session')
  if (!session?.userId) return { success: false, staff: [] as any[] }

  try {
    const [teachersRes, empRes] = await Promise.all([
      pool.query(
        `SELECT id, name, 'Teacher' as role FROM institute_teachers WHERE institution_id = $1 ORDER BY name ASC`,
        [session.userId]
      ).catch(() => ({ rows: [] as any[] })),
      pool.query(
        `SELECT id, name, COALESCE(role, 'Employee') as role FROM institute_staff_members WHERE institution_id = $1 ORDER BY name ASC`,
        [session.userId]
      ).catch(() => ({ rows: [] as any[] })),
    ])
    return { success: true, staff: [...teachersRes.rows, ...empRes.rows] }
  } catch {
    return { success: false, staff: [] as any[] }
  }
}

export async function createFeedback(payload: {
  feedbackAbout: 'Staff Member' | 'Organization / Facility'
  employeeRole?: string
  staffId?: string
  staffName?: string
  departmentArea?: string
  subject: string
  details: string
  rating: number
  attachmentName?: string
  attachmentUrl?: string
}) {
  const session = await getSession('institute_session')
  if (!session?.userId) return { success: false, error: 'Unauthorized' }

  try {
    await ensureFeedbackTable()
    const feedbackCode = `FB-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`
    await pool.query(
      `INSERT INTO institute_feedbacks (
        institution_id, feedback_code, feedback_about,
        employee_role, staff_id, staff_name, department_area,
        subject, details, rating, attachment_name, attachment_url,
        status, submitted_by
      ) VALUES (
        $1, $2, $3,
        $4, $5, $6, $7,
        $8, $9, $10, $11, $12,
        'Open', $13
      )`,
      [
        session.userId,
        feedbackCode,
        payload.feedbackAbout,
        payload.employeeRole || '',
        payload.staffId || '',
        payload.staffName || '',
        payload.departmentArea || '',
        payload.subject.trim(),
        payload.details.trim(),
        Math.min(5, Math.max(1, Number(payload.rating || 5))),
        payload.attachmentName || '',
        payload.attachmentUrl || '',
        session.name || 'Admin',
      ]
    )
    return { success: true, feedbackCode }
  } catch (err: any) {
    return { success: false, error: err?.message || 'Failed to submit feedback' }
  }
}

export async function updateFeedbackStatus(
  id: string,
  status: 'Open' | 'In Progress' | 'Closed',
  resolutionNotes?: string
) {
  const session = await getSession('institute_session')
  if (!session?.userId) return { success: false, error: 'Unauthorized' }

  try {
    await ensureFeedbackTable()
    await pool.query(
      `UPDATE institute_feedbacks
       SET status = $1,
           resolution_notes = COALESCE($2, resolution_notes),
           updated_at = NOW()
       WHERE id = $3 AND institution_id = $4`,
      [status, resolutionNotes ?? null, id, session.userId]
    )
    return { success: true }
  } catch (err: any) {
    return { success: false, error: err?.message || 'Failed to update feedback' }
  }
}

export async function deleteFeedback(id: string) {
  const session = await getSession('institute_session')
  if (!session?.userId) return { success: false, error: 'Unauthorized' }

  try {
    await ensureFeedbackTable()
    await pool.query(
      `DELETE FROM institute_feedbacks WHERE id = $1 AND institution_id = $2`,
      [id, session.userId]
    )
    return { success: true }
  } catch (err: any) {
    return { success: false, error: err?.message || 'Failed to delete feedback' }
  }
}
