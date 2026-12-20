import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { ensureLessonPlanDb } from '@/lib/lesson-plan-db'

export async function GET(req: NextRequest) {
  try {
    await ensureLessonPlanDb()

    const date = (req.nextUrl.searchParams.get('date') || '').trim()
    const className = (req.nextUrl.searchParams.get('className') || '').trim()
    const section = (req.nextUrl.searchParams.get('section') || '').trim()
    const subject = (req.nextUrl.searchParams.get('subject') || '').trim()
    const search = (req.nextUrl.searchParams.get('search') || '').trim()

    const params: any[] = []
    const conditions: string[] = ['1=1']

    if (date) {
      params.push(date)
      conditions.push(`date = $${params.length}`)
    }
    if (className && className.toLowerCase() !== 'all classes') {
      params.push(className)
      conditions.push(`LOWER(class_name) = LOWER($${params.length})`)
    }
    if (section && section.toLowerCase() !== 'all sections') {
      params.push(section)
      conditions.push(`LOWER(section) = LOWER($${params.length})`)
    }
    if (subject) {
      params.push(subject)
      conditions.push(`LOWER(subject) = LOWER($${params.length})`)
    }
    if (search) {
      params.push(`%${search}%`)
      const idx = params.length
      conditions.push(
        `(title ILIKE $${idx} OR subject ILIKE $${idx} OR methodology ILIKE $${idx} OR COALESCE(description, '') ILIKE $${idx})`
      )
    }

    const res = await pool.query(
      `SELECT
        id,
        institute_name as "instituteName",
        class_name as "className",
        section,
        title,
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
    await ensureLessonPlanDb()
    const body = await req.json()

    const className = String(body.className || '').trim()
    const section = String(body.section || 'A').trim()
    const subject = String(body.subject || '').trim()
    const title = String(body.title || '').trim()
    const methodology = String(body.methodology || 'Interactive Lecture').trim()

    if (!className || !subject || !title) {
      return NextResponse.json(
        { success: false, error: 'className, subject, and title are required' },
        { status: 400 }
      )
    }

    const milestones = Array.isArray(body.milestones) ? body.milestones : []

    const res = await pool.query(
      `INSERT INTO school_lesson_plans (
        institute_name, class_name, section, title, chapter_folder,
        subject, methodology, description, date, start_date, end_date,
        total_milestones, progress, milestones, attachment_name
      ) VALUES (
        $1, $2, $3, $4, $5,
        $6, $7, $8, $9, $10, $11,
        $12, $13, $14::jsonb, $15
      )
      RETURNING
        id,
        institute_name as "instituteName",
        class_name as "className",
        section,
        title,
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
        created_at as "createdAt"`,
      [
        body.instituteName || 'Cosmopolitan Inter',
        className,
        section,
        title,
        body.chapterFolder || '',
        subject,
        methodology,
        body.description || '',
        body.date || '',
        body.startDate || '',
        body.endDate || '',
        milestones.length || Number(body.totalMilestones || 1),
        Number(body.progress || 0),
        JSON.stringify(milestones),
        body.attachmentName || '',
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
