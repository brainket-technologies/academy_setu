import pool from '@/lib/db'
import { getStudentTimetableSubjects, ResolvedStudent } from '@/lib/student-homework'

export async function getStudentInstituteName(institutionId: string): Promise<string> {
  try {
    const res = await pool.query(
      `SELECT COALESCE(name, '') AS name FROM institutions WHERE id::text = $1 LIMIT 1`,
      [institutionId]
    )
    return res.rows[0]?.name || ''
  } catch {
    return ''
  }
}

export function normalizeSectionValue(sec?: string | null): string {
  return (sec || '')
    .trim()
    .toLowerCase()
    .replace(/^section\s+/i, '')
    .trim()
}

export async function fetchClassStudyMaterials(
  student: ResolvedStudent,
  filters?: { subject?: string; search?: string }
) {
  const instituteName = await getStudentInstituteName(student.institution_id)
  const normSec = normalizeSectionValue(student.section_name)
  const subjectFilter = filters?.subject?.trim() || ''
  const searchFilter = filters?.search?.trim() || ''

  const timetableSubjects = await getStudentTimetableSubjects(
    student.institution_id,
    student.class_name,
    student.section_name
  )
  const teacherBySubject = new Map<string, string>()
  for (const ts of timetableSubjects) {
    if (ts.teacherName) {
      teacherBySubject.set(ts.subject.trim().toLowerCase(), ts.teacherName)
    }
  }

  const params: any[] = [student.class_name, normSec]
  const conds: string[] = [
    `LOWER(TRIM(class_name)) = LOWER(TRIM($1))`,
    `(
      REPLACE(LOWER(TRIM(COALESCE(section, ''))), 'section ', '') = $2
      OR LOWER(TRIM(COALESCE(section, ''))) IN ('all', 'all sections', '')
    )`,
  ]

  if (instituteName) {
    params.push(instituteName)
    conds.push(`LOWER(TRIM(institute_name)) = LOWER(TRIM($${params.length}))`)
  }

  if (subjectFilter && subjectFilter.toLowerCase() !== 'all') {
    params.push(subjectFilter)
    conds.push(`LOWER(TRIM(subject)) = LOWER(TRIM($${params.length}))`)
  }

  if (searchFilter) {
    params.push(`%${searchFilter}%`)
    const idx = params.length
    conds.push(
      `(title ILIKE $${idx} OR subject ILIKE $${idx} OR COALESCE(description, '') ILIKE $${idx} OR COALESCE(chapter_topic, '') ILIKE $${idx})`
    )
  }

  const ssmRes = await pool.query(
    `SELECT
       id::text AS id,
       institute_name,
       class_name,
       section,
       subject,
       title,
       LOWER(COALESCE(content_type, 'pdf')) AS content_type,
       COALESCE(chapter_topic, '') AS chapter_topic,
       COALESCE(lesson_folder, '') AS lesson_folder,
       COALESCE(url, '') AS url,
       COALESCE(file_name, '') AS file_name,
       COALESCE(file_size, '') AS file_size,
       COALESCE(description, '') AS description,
       COALESCE(allow_download, TRUE) AS allow_download,
       created_at
     FROM school_study_materials
     WHERE ${conds.join(' AND ')}
     ORDER BY created_at DESC`,
    params
  )

  return {
    instituteName,
    teacherBySubject,
    rows: ssmRes.rows.map((row) => ({
      id: row.id,
      subject: row.subject,
      title: row.title,
      description: row.description || '',
      contentType: row.content_type || 'pdf',
      url: row.url || '',
      fileName: row.file_name || '',
      fileSize: row.file_size || '',
      allowDownload: Boolean(row.allow_download),
      chapterTopic: row.chapter_topic || '',
      lessonFolder: row.lesson_folder || '',
      teacherName:
        teacherBySubject.get((row.subject || '').trim().toLowerCase()) ||
        row.institute_name ||
        'Subject Teacher',
      date: row.created_at ? new Date(row.created_at).toISOString().slice(0, 10) : '',
      createdAt: row.created_at ? new Date(row.created_at).toISOString() : '',
    })),
  }
}

export function isVideoMaterial(contentType: string, url: string): boolean {
  const ct = (contentType || '').toLowerCase()
  const u = (url || '').toLowerCase()
  return (
    ct === 'video' ||
    ct === 'youtube' ||
    ct === 'lecture' ||
    u.includes('youtube.com') ||
    u.includes('youtu.be') ||
    u.includes('vimeo.com') ||
    /\.(mp4|webm|mov|mkv)(\?|$)/.test(u)
  )
}
