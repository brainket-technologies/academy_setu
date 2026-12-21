'use server'

import pool from '@/lib/db'
import { getSession } from '@/lib/session'
import { ensureSuggestionsTable } from '@/lib/suggestions-db'

export interface SuggestionItem {
  id: string
  institutionId: string
  suggestionCode: string
  category: string
  title: string
  details: string
  attachmentName: string
  attachmentUrl: string
  status: 'Open' | 'In Progress' | 'Closed'
  resolutionNotes: string
  submittedBy: string
  createdDate: string
}

export async function fetchSuggestions() {
  const session = await getSession('institute_session')
  if (!session?.userId) return { success: false, error: 'Unauthorized', data: [] as SuggestionItem[] }

  try {
    await ensureSuggestionsTable()
    const res = await pool.query(
      `SELECT
        id,
        institution_id as "institutionId",
        suggestion_code as "suggestionCode",
        category,
        title,
        details,
        attachment_name as "attachmentName",
        attachment_url as "attachmentUrl",
        status,
        resolution_notes as "resolutionNotes",
        submitted_by as "submittedBy",
        TO_CHAR(created_at, 'YYYY-MM-DD') as "createdDate"
       FROM institute_suggestions
       WHERE institution_id = $1
       ORDER BY created_at DESC`,
      [session.userId]
    )
    return { success: true, data: res.rows as SuggestionItem[] }
  } catch (err: any) {
    return { success: false, error: err?.message || 'Failed to load suggestions', data: [] as SuggestionItem[] }
  }
}

export async function createSuggestion(payload: {
  category: string
  title: string
  details: string
  attachmentName?: string
  attachmentUrl?: string
}) {
  const session = await getSession('institute_session')
  if (!session?.userId) return { success: false, error: 'Unauthorized' }

  try {
    await ensureSuggestionsTable()
    const suggestionCode = `SUG-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`
    await pool.query(
      `INSERT INTO institute_suggestions (
        institution_id, suggestion_code, category,
        title, details, attachment_name, attachment_url,
        status, submitted_by
      ) VALUES (
        $1, $2, $3,
        $4, $5, $6, $7,
        'Open', $8
      )`,
      [
        session.userId,
        suggestionCode,
        payload.category || 'Academic & Curriculum',
        payload.title.trim(),
        payload.details.trim(),
        payload.attachmentName || '',
        payload.attachmentUrl || '',
        session.name || 'Admin',
      ]
    )
    return { success: true, suggestionCode }
  } catch (err: any) {
    return { success: false, error: err?.message || 'Failed to submit suggestion' }
  }
}

export async function updateSuggestionStatus(
  id: string,
  status: 'Open' | 'In Progress' | 'Closed',
  resolutionNotes?: string
) {
  const session = await getSession('institute_session')
  if (!session?.userId) return { success: false, error: 'Unauthorized' }

  try {
    await ensureSuggestionsTable()
    await pool.query(
      `UPDATE institute_suggestions
       SET status = $1,
           resolution_notes = COALESCE($2, resolution_notes),
           updated_at = NOW()
       WHERE id = $3 AND institution_id = $4`,
      [status, resolutionNotes ?? null, id, session.userId]
    )
    return { success: true }
  } catch (err: any) {
    return { success: false, error: err?.message || 'Failed to update suggestion' }
  }
}

export async function deleteSuggestion(id: string) {
  const session = await getSession('institute_session')
  if (!session?.userId) return { success: false, error: 'Unauthorized' }

  try {
    await ensureSuggestionsTable()
    await pool.query(
      `DELETE FROM institute_suggestions WHERE id = $1 AND institution_id = $2`,
      [id, session.userId]
    )
    return { success: true }
  } catch (err: any) {
    return { success: false, error: err?.message || 'Failed to delete suggestion' }
  }
}
