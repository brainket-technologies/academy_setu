import pool from '@/lib/db'
import { decrypt } from '@/lib/session'
import { NextRequest } from 'next/server'
import { getSubjectMap, resolveClassAndSection, resolveSubjectByIdOrName } from '@/lib/class-section-resolver'

export interface ResolvedStudent {
  id: string
  institution_id: string
  name: string
  admission_no: string | null
  roll_no: string | null
  class_id: string
  section_id: string
  class_name: string
  section_name: string
  contact: string | null
  email: string | null
}

export function formatStudentIdentity(student: ResolvedStudent) {
  return {
    id: student.id,
    studentId: student.id,
    name: student.name,
    classId: student.class_id,
    sectionId: student.section_id,
    rollNo: student.roll_no,
    admissionNo: student.admission_no,
    institutionId: student.institution_id,
  }
}

export async function ensureStudentHomeworkTables() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS institute_homework_tasks (
      id TEXT PRIMARY KEY,
      institution_id VARCHAR(255) NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      subject VARCHAR(255) NOT NULL,
      classes VARCHAR(255) NOT NULL,
      section VARCHAR(50) NOT NULL,
      assigned_by VARCHAR(255),
      assign_date VARCHAR(50),
      submission_date VARCHAR(50),
      has_attachment BOOLEAN DEFAULT FALSE,
      attachment_name TEXT,
      status VARCHAR(50) DEFAULT 'Active',
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS institute_homework_submissions (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id VARCHAR(255) NOT NULL,
      task_id TEXT NOT NULL,
      student_id TEXT NOT NULL,
      student_name TEXT,
      admission_no TEXT,
      roll_no TEXT,
      status VARCHAR(50) DEFAULT 'Pending',
      remark TEXT,
      rating INT DEFAULT 5,
      rescheduled_date VARCHAR(50),
      attachment_name TEXT,
      submitted_at TIMESTAMPTZ,
      updated_at TIMESTAMPTZ DEFAULT NOW(),
      CONSTRAINT uq_inst_task_student UNIQUE (institution_id, task_id, student_id)
    );

    CREATE TABLE IF NOT EXISTS institute_homeworks (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id VARCHAR(255) NOT NULL,
      class_name VARCHAR(100) NOT NULL,
      section_name VARCHAR(50) DEFAULT '',
      subject VARCHAR(100) NOT NULL,
      title VARCHAR(255) NOT NULL,
      description TEXT DEFAULT '',
      homework_date DATE NOT NULL DEFAULT CURRENT_DATE,
      due_date DATE,
      attachment_url TEXT DEFAULT '',
      created_by UUID,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS institute_homework_remarks (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id VARCHAR(255) NOT NULL,
      homework_id UUID NOT NULL,
      student_id UUID NOT NULL,
      status VARCHAR(50) DEFAULT 'Assigned',
      remark TEXT DEFAULT '',
      rating INT DEFAULT 5,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE(homework_id, student_id)
    );

    ALTER TABLE institute_students ADD COLUMN IF NOT EXISTS class_name VARCHAR(100) DEFAULT '';
    ALTER TABLE institute_students ADD COLUMN IF NOT EXISTS section_name VARCHAR(50) DEFAULT '';
    ALTER TABLE institute_students ADD COLUMN IF NOT EXISTS contact VARCHAR(50) DEFAULT '';
    ALTER TABLE institute_students ADD COLUMN IF NOT EXISTS email VARCHAR(255) DEFAULT '';
  `)
}

function getClassAliases(className: string): string[] {
  const clean = (className || '').trim()
  if (!clean) return []
  const aliases = new Set<string>([clean.toLowerCase()])
  const romanToNum: Record<string, string> = {
    i: '1', ii: '2', iii: '3', iv: '4', v: '5', vi: '6',
    vii: '7', viii: '8', ix: '9', x: '10', xi: '11', xii: '12',
  }
  const numToRoman: Record<string, string> = Object.fromEntries(
    Object.entries(romanToNum).map(([r, n]) => [n, r])
  )
  const m = clean.match(/^(class\s+)?([ivxlcdm]+|\d+)$/i)
  if (m) {
    const prefix = m[1] ? 'class ' : ''
    const token = m[2].toLowerCase()
    if (romanToNum[token]) {
      aliases.add(`${prefix}${romanToNum[token]}`)
      aliases.add(romanToNum[token])
    }
    if (numToRoman[token]) {
      aliases.add(`${prefix}${numToRoman[token]}`)
      aliases.add(numToRoman[token])
    }
  }
  return Array.from(aliases)
}

export async function resolveStudentFromRequest(req: NextRequest): Promise<{
  student: ResolvedStudent | null
  error?: string
  status?: number
}> {
  const { searchParams } = new URL(req.url)
  let studentId = searchParams.get('studentId')?.trim() || ''
  const institutionIdParam = searchParams.get('institutionId')?.trim() || ''

  const authHeader = req.headers.get('authorization')
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null
  const cookieToken = req.cookies.get('student_session')?.value || null
  const token = bearerToken || cookieToken

  if (token) {
    const payload = await decrypt(token)
    if (payload?.userId && payload.role === 'student') {
      studentId = String(payload.userId)
    }
  }

  if (!studentId) {
    return {
      student: null,
      error: 'Student authentication required (Bearer token, student_session cookie, or studentId query param)',
      status: 401,
    }
  }

  await ensureStudentHomeworkTables()

  const query = institutionIdParam
    ? `SELECT id::text AS id, institution_id::text AS institution_id, name, admission_no, roll_no,
              COALESCE(class_name, '') AS class_name, COALESCE(section_name, '') AS section_name,
              contact, email
       FROM institute_students
       WHERE id::text = $1 AND institution_id::text = $2
       LIMIT 1`
    : `SELECT id::text AS id, institution_id::text AS institution_id, name, admission_no, roll_no,
              COALESCE(class_name, '') AS class_name, COALESCE(section_name, '') AS section_name,
              contact, email
       FROM institute_students
       WHERE id::text = $1
       LIMIT 1`

  const params = institutionIdParam ? [studentId, institutionIdParam] : [studentId]
  const res = await pool.query(query, params)

  if (res.rows.length === 0) {
    return { student: null, error: 'Student not found', status: 404 }
  }

  const row = res.rows[0]
  const resolvedCS = await resolveClassAndSection(row.institution_id, {
    className: row.class_name,
    sectionName: row.section_name,
  })

  return {
    student: {
      ...row,
      class_id: resolvedCS.classId,
      section_id: resolvedCS.sectionId,
    },
  }
}

export function getDayNameFromDate(dateStr?: string | null): string {
  if (!dateStr) {
    return new Date().toLocaleDateString('en-US', { weekday: 'long' })
  }
  const parsed = new Date(dateStr)
  if (Number.isNaN(parsed.getTime())) {
    return new Date().toLocaleDateString('en-US', { weekday: 'long' })
  }
  return parsed.toLocaleDateString('en-US', { weekday: 'long' })
}

export function normalizeHomeworkStatus(rawStatus?: string | null): {
  homeworkStatus: 'Assigned' | 'Reschedule' | 'Completed'
  remarkStatus: 'Complete' | 'Not Completed' | 'Rescheduled' | 'Pending'
} {
  const s = (rawStatus || '').trim().toLowerCase()
  if (s === 'complete' || s === 'completed' || s === 'checked' || s === 'done') {
    return { homeworkStatus: 'Completed', remarkStatus: 'Complete' }
  }
  if (s === 'reschedule' || s === 'rescheduled') {
    return { homeworkStatus: 'Reschedule', remarkStatus: 'Rescheduled' }
  }
  if (s === 'not completed' || s === 'incomplete' || s === 'not_completed') {
    return { homeworkStatus: 'Assigned', remarkStatus: 'Not Completed' }
  }
  return { homeworkStatus: 'Assigned', remarkStatus: 'Pending' }
}

export function getRatingGradeLabel(rating: number | null, remarkStatus: string): string {
  if (remarkStatus === 'Rescheduled') return 'B (Rescheduled)'
  if (remarkStatus === 'Not Completed') return 'C (Not Completed)'
  if (!rating) return 'Evaluated'
  if (rating >= 5) return 'A+ (Excellent)'
  if (rating >= 4) return 'A (Very Good)'
  if (rating >= 3) return 'B (Good)'
  return 'C (Needs Improvement)'
}

export function buildFullAttachmentUrl(rawPath?: string | null, origin?: string): string | null {
  const clean = (rawPath || '').trim()
  if (!clean) return null
  if (/^https?:\/\//i.test(clean)) return clean
  const base = (origin || process.env.NEXT_PUBLIC_APP_URL || 'https://academy-setu.vercel.app').replace(/\/+$/, '')
  if (clean.startsWith('/')) return `${base}${clean}`
  return `${base}/uploads/homework/${encodeURIComponent(clean)}`
}

export interface StudentHomeworkItem {
  id: string
  homeworkId: string
  source: 'web' | 'mobile'
  studentId: string
  classId: string
  sectionId: string
  subjectId: string
  subject: string
  title: string
  description: string
  teacherName: string
  assignedDate: string
  submissionDate: string
  rescheduledDate: string | null
  hasAttachment: boolean
  attachmentName: string | null
  attachmentUrl: string | null
  homeworkStatus: 'Assigned' | 'Reschedule' | 'Completed'
  remarkStatus: 'Complete' | 'Not Completed' | 'Rescheduled' | 'Pending'
  status: 'Pending' | 'Rescheduled' | 'Completed'
  isCompleted: boolean
  isPending: boolean
  isRescheduled: boolean
  hasRemark: boolean
  rawStatus: string
  remark: string | null
  rating: number | null
  gradeLabel: string
  evaluatedAt: string | null
  createdAt: string
}

export async function getStudentTimetableSubjects(
  institutionId: string,
  className: string,
  sectionName: string,
  dayOfWeek?: string
): Promise<Array<{ subject: string; teacherName: string; fromTimetable: boolean }>> {
  const subjectMap = new Map<string, { subject: string; teacherName: string; fromTimetable: boolean }>()

  // 1. Primary website timetable table: institute_timetable (row per period: day, subject, teacher_name)
  try {
    let ttRows: any[] = []
    if (dayOfWeek) {
      const dayRes = await pool.query(
        `SELECT subject, COALESCE(teacher_name, '') AS teacher_name
         FROM institute_timetable
         WHERE institution_id::text = $1
           AND LOWER(TRIM(class_name)) = LOWER(TRIM($2))
           AND (LOWER(TRIM(COALESCE(section, ''))) = LOWER(TRIM($3)) OR LOWER(TRIM(COALESCE(section, ''))) IN ('all', 'all sections', ''))
           AND LOWER(TRIM(COALESCE(day, ''))) = LOWER(TRIM($4))
         ORDER BY start_time ASC NULLS LAST, created_at ASC`,
        [institutionId, className, sectionName, dayOfWeek]
      )
      ttRows = dayRes.rows
    }

    if (ttRows.length === 0) {
      const allDaysRes = await pool.query(
        `SELECT subject, COALESCE(teacher_name, '') AS teacher_name
         FROM institute_timetable
         WHERE institution_id::text = $1
           AND LOWER(TRIM(class_name)) = LOWER(TRIM($2))
           AND (LOWER(TRIM(COALESCE(section, ''))) = LOWER(TRIM($3)) OR LOWER(TRIM(COALESCE(section, ''))) IN ('all', 'all sections', ''))
         ORDER BY start_time ASC NULLS LAST, created_at ASC`,
        [institutionId, className, sectionName]
      )
      ttRows = allDaysRes.rows
    }

    for (const row of ttRows) {
      const subj = (row.subject || '').trim()
      if (!subj || subj.toLowerCase().includes('lunch')) continue
      const key = subj.toLowerCase()
      const teacher = (row.teacher_name || '').trim()
      if (!subjectMap.has(key)) {
        subjectMap.set(key, { subject: subj, teacherName: teacher, fromTimetable: true })
      } else if (!subjectMap.get(key)!.teacherName && teacher) {
        subjectMap.get(key)!.teacherName = teacher
      }
    }
  } catch {
    // institute_timetable may not exist yet in fresh DBs
  }

  // 2. Fallback: institute_timetables (JSONB periods) if used
  try {
    let rows: any[] = []
    if (dayOfWeek) {
      const dayRes = await pool.query(
        `SELECT periods, is_weekly_off
         FROM institute_timetables
         WHERE institution_id::text = $1
           AND LOWER(TRIM(class_name)) = LOWER(TRIM($2))
           AND (LOWER(TRIM(COALESCE(section, ''))) = LOWER(TRIM($3)) OR LOWER(TRIM(COALESCE(section, ''))) IN ('all', 'all sections', ''))
           AND LOWER(TRIM(day_of_week)) = LOWER(TRIM($4))`,
        [institutionId, className, sectionName, dayOfWeek]
      )
      rows = dayRes.rows
    }

    if (rows.length === 0) {
      const allDaysRes = await pool.query(
        `SELECT periods, is_weekly_off
         FROM institute_timetables
         WHERE institution_id::text = $1
           AND LOWER(TRIM(class_name)) = LOWER(TRIM($2))
           AND (LOWER(TRIM(COALESCE(section, ''))) = LOWER(TRIM($3)) OR LOWER(TRIM(COALESCE(section, ''))) IN ('all', 'all sections', ''))`,
        [institutionId, className, sectionName]
      )
      rows = allDaysRes.rows
    }

    for (const row of rows) {
      if (row.is_weekly_off) continue
      const periods = Array.isArray(row.periods) ? row.periods : []
      for (const p of periods) {
        if (p?.isLunchBreak) continue
        const subj = (p?.subject || '').trim()
        if (!subj) continue
        const key = subj.toLowerCase()
        const teacher = (p?.teacherName || '').trim()
        if (!subjectMap.has(key)) {
          subjectMap.set(key, { subject: subj, teacherName: teacher, fromTimetable: true })
        } else if (!subjectMap.get(key)!.teacherName && teacher) {
          subjectMap.get(key)!.teacherName = teacher
        }
      }
    }
  } catch {
    // institute_timetables may not exist
  }

  return Array.from(subjectMap.values())
}

export async function getStudentHomeworksMerged(
  student: ResolvedStudent,
  filters?: { subjectId?: string; subject?: string; date?: string; origin?: string }
): Promise<StudentHomeworkItem[]> {
  await ensureStudentHomeworkTables()

  const items: StudentHomeworkItem[] = []
  let subjectFilter = filters?.subject?.trim() || ''
  if (filters?.subjectId && !subjectFilter) {
    const resolvedSub = await resolveSubjectByIdOrName(student.institution_id, { subjectId: filters.subjectId })
    if (resolvedSub.subjectName) subjectFilter = resolvedSub.subjectName
  }
  const subjectMap = await getSubjectMap(student.institution_id)

  // 1. Primary website tables: institute_homework_tasks + institute_homework_submissions
  const classAliases = getClassAliases(student.class_name)
  const webParams: any[] = [
    student.institution_id,
    classAliases.length > 0 ? classAliases : [student.class_name.toLowerCase()],
    student.section_name,
    student.id,
  ]
  let webSubjectClause = ''
  if (subjectFilter) {
    webParams.push(subjectFilter)
    webSubjectClause = ` AND LOWER(TRIM(t.subject)) = LOWER(TRIM($${webParams.length}))`
  }

  const webRes = await pool.query(
    `SELECT
       t.id::text AS id,
       t.subject,
       t.title,
       COALESCE(t.description, '') AS description,
       COALESCE(t.assigned_by, '') AS teacher_name,
       COALESCE(t.assign_date, TO_CHAR(t.created_at, 'YYYY-MM-DD')) AS assigned_date,
       COALESCE(t.submission_date, '') AS submission_date,
       COALESCE(t.has_attachment, FALSE) AS has_attachment,
       t.attachment_name,
       t.status AS task_status,
       t.created_at,
       s.status AS sub_status,
       s.remark AS sub_remark,
       s.rating AS sub_rating,
       s.rescheduled_date,
       s.updated_at AS sub_updated_at
     FROM institute_homework_tasks t
     LEFT JOIN institute_homework_submissions s
       ON s.task_id = t.id
      AND s.institution_id::text = t.institution_id::text
      AND s.student_id::text = $4
     WHERE t.institution_id::text = $1
       AND LOWER(TRIM(t.classes)) = ANY($2::text[])
       AND (LOWER(TRIM(t.section)) = LOWER(TRIM($3)) OR LOWER(TRIM(t.section)) IN ('all', 'all sections', ''))
       ${webSubjectClause}
     ORDER BY t.created_at DESC`,
    webParams
  )

  for (const row of webRes.rows) {
    const rawStatus = row.sub_status || 'Assigned'
    const normalized = normalizeHomeworkStatus(rawStatus)
    const hasEvaluation = Boolean(row.sub_remark || (row.sub_status && row.sub_status !== 'Pending'))
    const ratingVal = hasEvaluation && row.sub_rating != null ? Number(row.sub_rating) : null
    const isCompleted = normalized.homeworkStatus === 'Completed'
    const isRescheduled = normalized.homeworkStatus === 'Reschedule'
    const isPending = !isCompleted && !isRescheduled
    const unifiedStatus: 'Pending' | 'Rescheduled' | 'Completed' = isCompleted
      ? 'Completed'
      : isRescheduled
        ? 'Rescheduled'
        : 'Pending'

    const subMeta = subjectMap.get((row.subject || '').trim().toLowerCase())

    items.push({
      id: row.id,
      homeworkId: row.id,
      source: 'web',
      studentId: student.id,
      classId: student.class_id,
      sectionId: student.section_id,
      subjectId: subMeta?.id || '',
      subject: row.subject,
      title: row.title,
      description: row.description,
      teacherName: row.teacher_name || 'Class Teacher',
      assignedDate: row.assigned_date || '',
      submissionDate: row.submission_date || '',
      rescheduledDate: row.rescheduled_date || null,
      hasAttachment: Boolean(row.has_attachment || row.attachment_name),
      attachmentName: row.attachment_name || null,
      attachmentUrl: buildFullAttachmentUrl(row.attachment_name, filters?.origin),
      homeworkStatus: normalized.homeworkStatus,
      remarkStatus: normalized.remarkStatus,
      status: unifiedStatus,
      isCompleted,
      isPending,
      isRescheduled,
      hasRemark: Boolean(row.sub_remark && String(row.sub_remark).trim()),
      rawStatus,
      remark: row.sub_remark || null,
      rating: ratingVal,
      gradeLabel: getRatingGradeLabel(ratingVal, normalized.remarkStatus),
      evaluatedAt: hasEvaluation && row.sub_updated_at ? new Date(row.sub_updated_at).toISOString() : null,
      createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    })
  }

  // 2. Teacher mobile tables: institute_homeworks + institute_homework_remarks
  const mobParams: any[] = [student.institution_id, student.class_name, student.section_name, student.id]
  let mobSubjectClause = ''
  if (subjectFilter) {
    mobParams.push(subjectFilter)
    mobSubjectClause = ` AND LOWER(TRIM(h.subject)) = LOWER(TRIM($${mobParams.length}))`
  }

  const mobRes = await pool.query(
    `SELECT
       h.id::text AS id,
       h.subject,
       h.title,
       COALESCE(h.description, '') AS description,
       COALESCE(t.name, 'Subject Teacher') AS teacher_name,
       TO_CHAR(h.homework_date, 'YYYY-MM-DD') AS assigned_date,
       COALESCE(TO_CHAR(h.due_date, 'YYYY-MM-DD'), '') AS submission_date,
       h.attachment_url,
       h.created_at,
       r.status AS rem_status,
       r.remark AS rem_remark,
       r.rating AS rem_rating,
       r.updated_at AS rem_updated_at
     FROM institute_homeworks h
     LEFT JOIN institute_teachers t ON t.id::text = h.created_by::text
     LEFT JOIN institute_homework_remarks r
       ON r.homework_id = h.id
      AND r.student_id::text = $4
     WHERE h.institution_id::text = $1
       AND LOWER(TRIM(h.class_name)) = LOWER(TRIM($2))
       AND (LOWER(TRIM(COALESCE(h.section_name, ''))) = LOWER(TRIM($3)) OR LOWER(TRIM(COALESCE(h.section_name, ''))) IN ('all', 'all sections', ''))
       ${mobSubjectClause}
     ORDER BY h.created_at DESC`,
    mobParams
  )

  for (const row of mobRes.rows) {
    if (items.some((existing) => existing.id === row.id)) continue
    const rawStatus = row.rem_status || 'Assigned'
    const normalized = normalizeHomeworkStatus(rawStatus)
    const hasEvaluation = Boolean(row.rem_remark || row.rem_status)
    const ratingVal = hasEvaluation && row.rem_rating != null ? Number(row.rem_rating) : null
    const isCompleted = normalized.homeworkStatus === 'Completed'
    const isRescheduled = normalized.homeworkStatus === 'Reschedule'
    const isPending = !isCompleted && !isRescheduled
    const unifiedStatus: 'Pending' | 'Rescheduled' | 'Completed' = isCompleted
      ? 'Completed'
      : isRescheduled
        ? 'Rescheduled'
        : 'Pending'

    const subMeta = subjectMap.get((row.subject || '').trim().toLowerCase())

    items.push({
      id: row.id,
      homeworkId: row.id,
      source: 'mobile',
      studentId: student.id,
      classId: student.class_id,
      sectionId: student.section_id,
      subjectId: subMeta?.id || '',
      subject: row.subject,
      title: row.title,
      description: row.description,
      teacherName: row.teacher_name || 'Subject Teacher',
      assignedDate: row.assigned_date || '',
      submissionDate: row.submission_date || '',
      rescheduledDate: null,
      hasAttachment: Boolean(row.attachment_url),
      attachmentName: row.attachment_url ? row.attachment_url.split('/').pop() || row.attachment_url : null,
      attachmentUrl: buildFullAttachmentUrl(row.attachment_url, filters?.origin),
      homeworkStatus: normalized.homeworkStatus,
      remarkStatus: normalized.remarkStatus,
      status: unifiedStatus,
      isCompleted,
      isPending,
      isRescheduled,
      hasRemark: Boolean(row.rem_remark && String(row.rem_remark).trim()),
      rawStatus,
      remark: row.rem_remark || null,
      rating: ratingVal,
      gradeLabel: getRatingGradeLabel(ratingVal, normalized.remarkStatus),
      evaluatedAt: hasEvaluation && row.rem_updated_at ? new Date(row.rem_updated_at).toISOString() : null,
      createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    })
  }

  return items
}

export function formatAssignedHomework(item: StudentHomeworkItem) {
  return {
    id: item.id,
    homeworkId: item.homeworkId,
    source: item.source,
    studentId: item.studentId,
    classId: item.classId,
    sectionId: item.sectionId,
    subjectId: item.subjectId,
    subject: item.subject,
    title: item.title,
    description: item.description,
    teacherName: item.teacherName,
    assignedDate: item.assignedDate,
    submissionDate: item.submissionDate,
    rescheduledDate: item.rescheduledDate,
    hasAttachment: item.hasAttachment,
    attachmentName: item.attachmentName,
    attachmentUrl: item.attachmentUrl,
    submissionInstruction: 'Complete work in your notebook and submit to teacher.',
    homeworkStatus: item.homeworkStatus,
    status: item.status,
    isCompleted: item.isCompleted,
    isPending: item.isPending,
    isRescheduled: item.isRescheduled,
    createdAt: item.createdAt,
  }
}

export function formatTeacherRemark(item: StudentHomeworkItem) {
  return {
    homeworkId: item.homeworkId,
    studentId: item.studentId,
    classId: item.classId,
    sectionId: item.sectionId,
    subjectId: item.subjectId,
    subject: item.subject,
    title: item.title,
    teacherName: item.teacherName,
    checkedBy: item.teacherName,
    assignedDate: item.assignedDate,
    submissionDate: item.submissionDate,
    rescheduledDate: item.rescheduledDate,
    hasRemark: item.hasRemark,
    remarkStatus: item.remarkStatus,
    remark: item.remark,
    rating: item.rating,
    maxRating: 5.0,
    gradeLabel: item.gradeLabel,
    verified: item.remarkStatus !== 'Pending',
    evaluatedAt: item.evaluatedAt,
  }
}
