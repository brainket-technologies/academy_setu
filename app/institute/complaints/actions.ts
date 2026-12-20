'use server'

import pool from '@/lib/db'
import { getSession } from '@/lib/session'
import { ensureComplaintsTable } from '@/lib/complaints-db'

export interface ComplaintItem {
  id: string
  institutionId: string
  complaintCode: string
  complaintAbout: 'Student' | 'Staff / Facility'
  className: string
  sectionName: string
  studentId: string
  studentName: string
  rollNo: string
  departmentRole: string
  involvedPerson: string
  subject: string
  details: string
  attachmentName: string
  attachmentUrl: string
  status: 'Open' | 'In Progress' | 'Closed'
  resolutionNotes: string
  reportedBy: string
  createdDate: string
}

export async function fetchComplaints() {
  const session = await getSession('institute_session')
  if (!session?.userId) return { success: false, error: 'Unauthorized', data: [] as ComplaintItem[] }

  try {
    await ensureComplaintsTable()
    const res = await pool.query(
      `SELECT
        id,
        institution_id as "institutionId",
        complaint_code as "complaintCode",
        complaint_about as "complaintAbout",
        class_name as "className",
        section_name as "sectionName",
        student_id as "studentId",
        student_name as "studentName",
        roll_no as "rollNo",
        department_role as "departmentRole",
        involved_person as "involvedPerson",
        subject,
        details,
        attachment_name as "attachmentName",
        attachment_url as "attachmentUrl",
        status,
        resolution_notes as "resolutionNotes",
        reported_by as "reportedBy",
        TO_CHAR(created_at, 'YYYY-MM-DD') as "createdDate"
       FROM institute_complaints
       WHERE institution_id = $1
       ORDER BY created_at DESC`,
      [session.userId]
    )
    return { success: true, data: res.rows as ComplaintItem[] }
  } catch (err: any) {
    return { success: false, error: err?.message || 'Failed to load complaints', data: [] as ComplaintItem[] }
  }
}

export async function fetchComplaintFormOptions() {
  const session = await getSession('institute_session')
  if (!session?.userId) return { success: false, students: [] as any[] }

  try {
    const stuRes = await pool.query(
      `SELECT
        id,
        COALESCE(NULLIF(name, ''), TRIM(CONCAT(COALESCE(first_name, ''), ' ', COALESCE(last_name, '')))) as name,
        COALESCE(roll_no::text, '') as "rollNo",
        COALESCE(class_name, '') as "className",
        COALESCE(section_name, 'A') as "sectionName"
       FROM institute_students
       WHERE institution_id = $1
       ORDER BY class_name ASC, section_name ASC, roll_no ASC`,
      [session.userId]
    )
    return { success: true, students: stuRes.rows }
  } catch {
    return { success: false, students: [] as any[] }
  }
}

export async function createComplaint(payload: {
  complaintAbout: 'Student' | 'Staff / Facility'
  className?: string
  sectionName?: string
  studentId?: string
  studentName?: string
  rollNo?: string
  departmentRole?: string
  involvedPerson?: string
  subject: string
  details: string
  attachmentName?: string
  attachmentUrl?: string
}) {
  const session = await getSession('institute_session')
  if (!session?.userId) return { success: false, error: 'Unauthorized' }

  try {
    await ensureComplaintsTable()
    const complaintCode = `CMP-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`
    await pool.query(
      `INSERT INTO institute_complaints (
        institution_id, complaint_code, complaint_about,
        class_name, section_name, student_id, student_name, roll_no,
        department_role, involved_person,
        subject, details, attachment_name, attachment_url,
        status, reported_by
      ) VALUES (
        $1, $2, $3,
        $4, $5, $6, $7, $8,
        $9, $10,
        $11, $12, $13, $14,
        'Open', $15
      )`,
      [
        session.userId,
        complaintCode,
        payload.complaintAbout,
        payload.className || '',
        payload.sectionName || '',
        payload.studentId || '',
        payload.studentName || '',
        payload.rollNo || '',
        payload.departmentRole || '',
        payload.involvedPerson || '',
        payload.subject.trim(),
        payload.details.trim(),
        payload.attachmentName || '',
        payload.attachmentUrl || '',
        session.name || 'Admin',
      ]
    )
    return { success: true, complaintCode }
  } catch (err: any) {
    return { success: false, error: err?.message || 'Failed to create complaint' }
  }
}

export async function updateComplaintStatus(
  id: string,
  status: 'Open' | 'In Progress' | 'Closed',
  resolutionNotes?: string
) {
  const session = await getSession('institute_session')
  if (!session?.userId) return { success: false, error: 'Unauthorized' }

  try {
    await ensureComplaintsTable()
    await pool.query(
      `UPDATE institute_complaints
       SET status = $1,
           resolution_notes = COALESCE($2, resolution_notes),
           updated_at = NOW()
       WHERE id = $3 AND institution_id = $4`,
      [status, resolutionNotes ?? null, id, session.userId]
    )
    return { success: true }
  } catch (err: any) {
    return { success: false, error: err?.message || 'Failed to update complaint' }
  }
}

export async function deleteComplaint(id: string) {
  const session = await getSession('institute_session')
  if (!session?.userId) return { success: false, error: 'Unauthorized' }

  try {
    await ensureComplaintsTable()
    await pool.query(
      `DELETE FROM institute_complaints WHERE id = $1 AND institution_id = $2`,
      [id, session.userId]
    )
    return { success: true }
  } catch (err: any) {
    return { success: false, error: err?.message || 'Failed to delete complaint' }
  }
}
