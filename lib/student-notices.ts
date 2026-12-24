import pool from '@/lib/db'
import { ensureNoticeDb } from '@/lib/notice-db'
import { ResolvedStudent } from '@/lib/student-homework'

export interface StudentNoticeItem {
  id: string
  source: 'school' | 'institute'
  refNo: string
  category: string
  title: string
  message: string
  priority: string
  isImportant: boolean
  isPinned: boolean
  issuedBy: string
  publishedDate: string
  scheduledDate: string
  scheduledTime: string
  hasFile: boolean
  hasImage: boolean
  hasPdf: boolean
  fileName: string
  fileUrl: string
  attachments: Array<{ fileName: string; fileUrl: string; fileType: string }>
  createdAt: string
}

export async function getStudentNoticesList(
  student: ResolvedStudent,
  filters?: { category?: string; search?: string }
): Promise<StudentNoticeItem[]> {
  await ensureNoticeDb()
  await pool.query(`ALTER TABLE school_notices ADD COLUMN IF NOT EXISTS institution_id VARCHAR(255) DEFAULT ''`)
  await pool.query(`ALTER TABLE school_notices ADD COLUMN IF NOT EXISTS is_pinned BOOLEAN DEFAULT FALSE`)
  await pool.query(`ALTER TABLE school_notices ADD COLUMN IF NOT EXISTS ref_no VARCHAR(100) DEFAULT ''`)
  await pool.query(`ALTER TABLE school_notices ADD COLUMN IF NOT EXISTS issued_by VARCHAR(255) DEFAULT ''`)

  let instituteName = ''
  try {
    const instRes = await pool.query(
      `SELECT COALESCE(name, '') AS name FROM institutions WHERE id::text = $1 LIMIT 1`,
      [student.institution_id]
    )
    if (instRes.rows.length > 0) instituteName = instRes.rows[0].name || ''
  } catch {
    // ignore
  }

  const items: StudentNoticeItem[] = []
  const categoryFilter = filters?.category?.trim() || ''
  const searchFilter = filters?.search?.trim() || ''

  // 1. Primary website table: school_notices
  const schoolParams: any[] = [student.institution_id]
  const schoolConds: string[] = []

  if (instituteName) {
    schoolParams.push(instituteName)
    schoolConds.push(
      `(institution_id::text = $1 OR (COALESCE(institution_id, '') = '' AND LOWER(TRIM(institute_name)) = LOWER(TRIM($${schoolParams.length}))))`
    )
  } else {
    schoolConds.push(`(institution_id::text = $1 OR COALESCE(institution_id, '') = '')`)
  }

  // Class-specific or school-wide audience filtering (exclude staff-only)
  if (student.class_name) {
    schoolParams.push(`%${student.class_name}%`)
    const clsIdx = schoolParams.length
    schoolConds.push(
      `(
        (recipients_type ILIKE '%Everyone%' OR recipients_type ILIKE '%All%' OR recipients_type ILIKE '%Student%')
        OR target_audience::text ILIKE '%All%'
        OR target_audience::text ILIKE $${clsIdx}
      ) AND recipients_type NOT ILIKE '%Teacher Only%' AND recipients_type NOT ILIKE '%Staff Only%'`
    )
  } else {
    schoolConds.push(`recipients_type NOT ILIKE '%Teacher Only%' AND recipients_type NOT ILIKE '%Staff Only%'`)
  }

  if (categoryFilter && categoryFilter.toLowerCase() !== 'all') {
    schoolParams.push(categoryFilter)
    schoolConds.push(`LOWER(TRIM(subject_category)) = LOWER(TRIM($${schoolParams.length}))`)
  }

  if (searchFilter) {
    schoolParams.push(`%${searchFilter}%`)
    const idx = schoolParams.length
    schoolConds.push(
      `(subject_title ILIKE $${idx} OR subject_category ILIKE $${idx} OR message ILIKE $${idx} OR COALESCE(ref_no, '') ILIKE $${idx})`
    )
  }

  const schoolRes = await pool.query(
    `SELECT
       id::text AS id,
       institute_name,
       subject_title,
       COALESCE(subject_category, 'General') AS subject_category,
       message,
       COALESCE(priority, 'Normal') AS priority,
       COALESCE(is_pinned, FALSE) AS is_pinned,
       COALESCE(ref_no, '') AS ref_no,
       COALESCE(issued_by, '') AS issued_by,
       TO_CHAR(schedule_date, 'YYYY-MM-DD') AS schedule_date,
       COALESCE(schedule_time, '') AS schedule_time,
       COALESCE(has_file, FALSE) AS has_file,
       COALESCE(file_name, '') AS file_name,
       COALESCE(file_url, '') AS file_url,
       created_at
     FROM school_notices
     WHERE ${schoolConds.join(' AND ')}
     ORDER BY COALESCE(is_pinned, FALSE) DESC, created_at DESC`,
    schoolParams
  )

  for (const row of schoolRes.rows) {
    const fileName = row.file_name || ''
    const fileUrl = row.file_url || ''
    const lowerName = `${fileName} ${fileUrl}`.toLowerCase()
    const hasPdf = lowerName.includes('.pdf')
    const hasImage = /\.(png|jpe?g|webp|gif)/.test(lowerName)
    const hasFile = Boolean(row.has_file || fileName || fileUrl)
    const prio = (row.priority || 'Normal').trim()
    const isImportant = Boolean(row.is_pinned) || ['urgent', 'high', 'important'].includes(prio.toLowerCase())

    items.push({
      id: row.id,
      source: 'school',
      refNo: row.ref_no || `REF-${row.id.slice(0, 8).toUpperCase()}`,
      category: row.subject_category || 'General',
      title: row.subject_title,
      message: row.message || '',
      priority: prio,
      isImportant,
      isPinned: Boolean(row.is_pinned),
      issuedBy: row.issued_by || "Principal's Office",
      publishedDate: row.created_at ? new Date(row.created_at).toISOString().slice(0, 10) : '',
      scheduledDate: row.schedule_date || '',
      scheduledTime: row.schedule_time || '',
      hasFile,
      hasImage,
      hasPdf,
      fileName,
      fileUrl,
      attachments: hasFile ? [{ fileName: fileName || 'Attachment', fileUrl, fileType: hasPdf ? 'PDF' : hasImage ? 'Image' : 'File' }] : [],
      createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    })
  }

  // 2. Also include institute_notices if any rows exist
  try {
    const instParams: any[] = [student.institution_id]
    const instConds: string[] = [`institution_id::text = $1`]
    if (student.class_name) {
      instParams.push(`%${student.class_name}%`)
      instConds.push(
        `(COALESCE(target_audience, '') = '' OR target_audience ILIKE '%All%' OR target_audience ILIKE '%Student%' OR target_audience ILIKE $${instParams.length})`
      )
    }
    if (searchFilter) {
      instParams.push(`%${searchFilter}%`)
      const idx = instParams.length
      instConds.push(`(title ILIKE $${idx} OR COALESCE(description, '') ILIKE $${idx})`)
    }

    const instRes = await pool.query(
      `SELECT id::text AS id, title, COALESCE(description, '') AS description,
              TO_CHAR(publish_date, 'YYYY-MM-DD') AS publish_date,
              TO_CHAR(valid_until, 'YYYY-MM-DD') AS valid_until,
              COALESCE(status, 'Active') AS status, created_at
       FROM institute_notices
       WHERE ${instConds.join(' AND ')}
       ORDER BY created_at DESC`,
      instParams
    )

    for (const row of instRes.rows) {
      if (categoryFilter && categoryFilter.toLowerCase() !== 'all' && categoryFilter.toLowerCase() !== 'general') continue
      items.push({
        id: row.id,
        source: 'institute',
        refNo: `REF-${row.id.slice(0, 8).toUpperCase()}`,
        category: 'General',
        title: row.title,
        message: row.description,
        priority: 'Normal',
        isImportant: false,
        isPinned: false,
        issuedBy: "Principal's Office",
        publishedDate: row.publish_date || (row.created_at ? new Date(row.created_at).toISOString().slice(0, 10) : ''),
        scheduledDate: row.valid_until || row.publish_date || '',
        scheduledTime: '',
        hasFile: false,
        hasImage: false,
        hasPdf: false,
        fileName: '',
        fileUrl: '',
        attachments: [],
        createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
      })
    }
  } catch {
    // ignore
  }

  return items
}
