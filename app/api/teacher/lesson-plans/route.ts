import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { ensureLessonPlanDb } from '@/lib/lesson-plan-db'

async function ensureLessonPlanColumns() {
  await ensureLessonPlanDb()
  await pool.query(`
    ALTER TABLE school_lesson_plans ADD COLUMN IF NOT EXISTS institution_id VARCHAR(255) DEFAULT '';
    ALTER TABLE school_lesson_plans ADD COLUMN IF NOT EXISTS teacher_id VARCHAR(255) DEFAULT '';
    ALTER TABLE school_lesson_plans ADD COLUMN IF NOT EXISTS class_id VARCHAR(255) DEFAULT '';
    ALTER TABLE school_lesson_plans ADD COLUMN IF NOT EXISTS section_id VARCHAR(255) DEFAULT '';
    ALTER TABLE school_lesson_plans ADD COLUMN IF NOT EXISTS subject_id VARCHAR(255) DEFAULT '';
    ALTER TABLE school_lesson_plans ADD COLUMN IF NOT EXISTS book_id VARCHAR(255) DEFAULT '';
    ALTER TABLE school_lesson_plans ADD COLUMN IF NOT EXISTS book_name VARCHAR(255) DEFAULT '';
    ALTER TABLE school_lesson_plans ADD COLUMN IF NOT EXISTS subtitle TEXT DEFAULT '';
    ALTER TABLE school_lesson_plans ADD COLUMN IF NOT EXISTS attachment_url TEXT DEFAULT '';
  `)
}

interface NormalizedMilestone {
  id: number
  topicDetails: string
  fromDate: string
  toDate: string
  completed: boolean
}

function normalizeMilestones(raw: unknown): NormalizedMilestone[] {
  if (!Array.isArray(raw)) return []
  return raw
    .map((m: any, idx: number) => ({
      id: idx + 1,
      topicDetails: String(m?.topicDetails || m?.topic || m?.title || m?.description || '').trim(),
      fromDate: String(m?.fromDate || m?.startDate || '').trim(),
      toDate: String(m?.toDate || m?.endDate || '').trim(),
      completed: Boolean(m?.completed),
    }))
    .filter(m => m.topicDetails || m.fromDate || m.toDate)
}

export async function GET(req: NextRequest) {
  try {
    await ensureLessonPlanColumns()

    const sp = req.nextUrl.searchParams
    const institutionId = (sp.get('institutionId') || '').trim()
    const date = (sp.get('date') || '').trim()
    const classId = (sp.get('classId') || '').trim()
    const sectionId = (sp.get('sectionId') || '').trim()
    const subjectId = (sp.get('subjectId') || '').trim()
    const className = (sp.get('className') || '').trim()
    const section = (sp.get('section') || '').trim()
    const subject = (sp.get('subject') || '').trim()
    const book = (sp.get('book') || sp.get('bookName') || '').trim()
    const search = (sp.get('search') || '').trim()

    const params: any[] = []
    const conditions: string[] = ['1=1']

    if (institutionId) {
      params.push(institutionId)
      conditions.push(`(institution_id = $${params.length} OR COALESCE(institution_id, '') = '')`)
    }
    if (date) {
      params.push(date)
      conditions.push(`date = $${params.length}`)
    }
    if (classId) {
      params.push(classId)
      conditions.push(`class_id = $${params.length}`)
    } else if (className && className.toLowerCase() !== 'all classes') {
      params.push(className)
      conditions.push(`LOWER(class_name) = LOWER($${params.length})`)
    }
    if (sectionId) {
      params.push(sectionId)
      conditions.push(`section_id = $${params.length}`)
    } else if (section && section.toLowerCase() !== 'all sections') {
      params.push(section)
      conditions.push(`LOWER(section) = LOWER($${params.length})`)
    }
    if (subjectId) {
      params.push(subjectId)
      conditions.push(`subject_id = $${params.length}`)
    } else if (subject) {
      params.push(subject)
      conditions.push(`LOWER(subject) = LOWER($${params.length})`)
    }
    if (book) {
      params.push(`%${book}%`)
      conditions.push(`COALESCE(book_name, '') ILIKE $${params.length}`)
    }
    if (search) {
      params.push(`%${search}%`)
      const idx = params.length
      conditions.push(
        `(title ILIKE $${idx} OR COALESCE(subtitle, '') ILIKE $${idx} OR subject ILIKE $${idx} OR COALESCE(book_name, '') ILIKE $${idx} OR methodology ILIKE $${idx} OR COALESCE(description, '') ILIKE $${idx})`
      )
    }

    const res = await pool.query(
      `SELECT
        id,
        COALESCE(institution_id, '') as "institutionId",
        COALESCE(teacher_id, '') as "teacherId",
        institute_name as "instituteName",
        NULLIF(class_id, '') as "classId",
        NULLIF(section_id, '') as "sectionId",
        NULLIF(subject_id, '') as "subjectId",
        class_name as "className",
        section,
        title,
        COALESCE(subtitle, '') as "subtitle",
        COALESCE(book_id, '') as "bookId",
        COALESCE(book_name, '') as "book",
        chapter_folder as "chapterFolder",
        subject,
        methodology,
        description,
        date,
        start_date as "startDate",
        end_date as "endDate",
        total_milestones as "totalMilestones",
        progress,
        milestones,
        attachment_name as "attachmentName",
        COALESCE(attachment_url, '') as "attachmentUrl",
        created_at as "createdAt"
       FROM school_lesson_plans
       WHERE ${conditions.join(' AND ')}
       ORDER BY created_at DESC`,
      params
    )

    return NextResponse.json({
      success: true,
      count: res.rows.length,
      data: res.rows,
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    await ensureLessonPlanColumns()
    const body = await req.json()

    const institutionId = String(body.institutionId || '').trim()
    const teacherId = String(body.teacherId || '').trim()
    const classId = String(body.classId || '').trim()
    const sectionId = String(body.sectionId || '').trim()
    const subjectId = String(body.subjectId || '').trim()

    let className = String(body.className || '').trim()
    let section = String(body.section || body.sectionName || '').trim()
    let subject = String(body.subject || body.subjectName || '').trim()

    if (classId && !className) {
      try {
        const cRes = await pool.query(`SELECT name FROM institute_classes WHERE id::text = $1 LIMIT 1`, [classId])
        if (cRes.rows.length > 0) className = cRes.rows[0].name || ''
      } catch {
        // ignore
      }
    }
    if (sectionId && !section) {
      try {
        const sRes = await pool.query(`SELECT name FROM institute_sections WHERE id::text = $1 LIMIT 1`, [sectionId])
        if (sRes.rows.length > 0) section = sRes.rows[0].name || ''
      } catch {
        // ignore
      }
    }
    if (subjectId && !subject) {
      try {
        const subRes = await pool.query(`SELECT name FROM institute_subjects WHERE id::text = $1 LIMIT 1`, [subjectId])
        if (subRes.rows.length > 0) subject = subRes.rows[0].name || ''
      } catch {
        // ignore
      }
    }

    if (!section) section = 'A'

    const title = String(body.title || '').trim()
    const subtitle = String(body.subtitle || body.subTitle || body.topic || '').trim()
    const bookId = String(body.bookId || '').trim()
    const book = String(body.book || body.bookName || '').trim()
    const methodology = String(body.methodology || 'Interactive Lecture').trim()
    const attachmentName = String(body.attachmentName || body.fileName || '').trim()
    const attachmentUrl = String(body.attachmentUrl || body.fileUrl || '').trim()

    if ((!className && !classId) || (!subject && !subjectId) || !title) {
      return NextResponse.json(
        { success: false, error: 'className (or classId), subject (or subjectId), and title are required' },
        { status: 400 }
      )
    }

    const milestones = normalizeMilestones(body.milestones)
    const startDate =
      String(body.startDate || '').trim() ||
      milestones.find(m => m.fromDate)?.fromDate ||
      String(body.date || '').trim()
    const endDate =
      String(body.endDate || '').trim() ||
      [...milestones].reverse().find(m => m.toDate)?.toDate ||
      ''
    const date = String(body.date || startDate || '').trim()

    const res = await pool.query(
      `INSERT INTO school_lesson_plans (
        institution_id, teacher_id, institute_name,
        class_id, section_id, subject_id,
        class_name, section, title, subtitle,
        book_id, book_name, chapter_folder,
        subject, methodology, description, date, start_date, end_date,
        total_milestones, progress, milestones, attachment_name, attachment_url
      ) VALUES (
        $1, $2, $3,
        $4, $5, $6,
        $7, $8, $9, $10,
        $11, $12, $13,
        $14, $15, $16, $17, $18, $19,
        $20, $21, $22::jsonb, $23, $24
      )
      RETURNING
        id,
        COALESCE(institution_id, '') as "institutionId",
        COALESCE(teacher_id, '') as "teacherId",
        institute_name as "instituteName",
        NULLIF(class_id, '') as "classId",
        NULLIF(section_id, '') as "sectionId",
        NULLIF(subject_id, '') as "subjectId",
        class_name as "className",
        section,
        title,
        COALESCE(subtitle, '') as "subtitle",
        COALESCE(book_id, '') as "bookId",
        COALESCE(book_name, '') as "book",
        chapter_folder as "chapterFolder",
        subject,
        methodology,
        description,
        date,
        start_date as "startDate",
        end_date as "endDate",
        total_milestones as "totalMilestones",
        progress,
        milestones,
        attachment_name as "attachmentName",
        COALESCE(attachment_url, '') as "attachmentUrl",
        created_at as "createdAt"`,
      [
        institutionId,
        teacherId,
        body.instituteName || 'Cosmopolitan Inter',
        classId,
        sectionId,
        subjectId,
        className,
        section,
        title,
        subtitle,
        bookId,
        book,
        body.chapterFolder || '',
        subject,
        methodology,
        body.description || '',
        date,
        startDate,
        endDate,
        milestones.length || Number(body.totalMilestones || 1),
        Number(body.progress || 0),
        JSON.stringify(milestones),
        attachmentName,
        attachmentUrl,
      ]
    )

    return NextResponse.json(
      {
        success: true,
        message: 'Lesson plan created successfully',
        data: res.rows[0],
      },
      { status: 201 }
    )
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
