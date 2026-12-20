import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { ensureNoticeDb } from '@/lib/notice-db'

async function ensurePinnedColumn() {
  await ensureNoticeDb()
  await pool.query(`ALTER TABLE school_notices ADD COLUMN IF NOT EXISTS is_pinned BOOLEAN DEFAULT FALSE`)
}

export async function GET(req: NextRequest) {
  try {
    await ensurePinnedColumn()

    const category = (req.nextUrl.searchParams.get('category') || '').trim()
    const className = (req.nextUrl.searchParams.get('className') || '').trim()
    const date = (req.nextUrl.searchParams.get('date') || '').trim()
    const search = (req.nextUrl.searchParams.get('search') || '').trim()

    const params: any[] = []
    const conditions: string[] = ['1=1']

    if (category && category.toLowerCase() !== 'all') {
      if (category.toLowerCase() === 'urgent') {
        conditions.push(`(LOWER(subject_category) = 'urgent' OR LOWER(priority) = 'urgent')`)
      } else {
        params.push(category)
        conditions.push(`LOWER(subject_category) = LOWER($${params.length})`)
      }
    }

    if (className && className.toLowerCase() !== 'all classes') {
      params.push(`%${className}%`)
      conditions.push(`(recipients_type ILIKE '%All%' OR target_audience::text ILIKE $${params.length})`)
    }

    if (date) {
      params.push(date)
      conditions.push(`DATE(created_at) = $${params.length}::date`)
    }

    if (search) {
      params.push(`%${search}%`)
      const idx = params.length
      conditions.push(`(subject_title ILIKE $${idx} OR message ILIKE $${idx})`)
    }

    const res = await pool.query(
      `SELECT
        id,
        institute_name as "instituteName",
        subject_title as "title",
        subject_category as "category",
        message,
        priority,
        COALESCE(is_pinned, FALSE) as "isPinned",
        recipients_type as "recipientsType",
        target_audience as "targetAudience",
        sent_to_user as "sentToUser",
        has_file as "hasFile",
        file_name as "fileName",
        file_url as "fileUrl",
        is_scheduled as "isScheduled",
        TO_CHAR(schedule_date, 'YYYY-MM-DD') as "scheduleDate",
        schedule_time as "scheduleTime",
        created_at as "createdAt"
       FROM school_notices
       WHERE ${conditions.join(' AND ')}
       ORDER BY COALESCE(is_pinned, FALSE) DESC, created_at DESC`,
      params
    )

    const totalNotices = res.rows.length
    const pinnedCount = res.rows.filter(r => r.isPinned).length
    const urgentCount = res.rows.filter(
      r => (r.category || '').toLowerCase() === 'urgent' || (r.priority || '').toLowerCase() === 'urgent'
    ).length

    return NextResponse.json({
      success: true,
      stats: {
        totalNotices,
        pinnedCount,
        urgentCount,
      },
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
    await ensurePinnedColumn()
    const body = await req.json()

    const title = String(body.title || body.subjectTitle || '').trim()
    const message = String(body.message || '').trim()
    const category = String(body.category || body.subjectCategory || 'Academic').trim()
    const priority = category.toLowerCase() === 'urgent' ? 'Urgent' : String(body.priority || 'Normal')

    if (!title || !message) {
      return NextResponse.json(
        { success: false, error: 'title and message are required' },
        { status: 400 }
      )
    }

    const recipientsType = String(body.recipientsType || body.targetAudienceType || 'All Students')
    const targetAudience = body.targetAudience || {
      type: recipientsType,
      className: body.className || 'All Classes',
      studentIds: Array.isArray(body.studentIds) ? body.studentIds : [],
    }
    const hasFile = Boolean(body.fileUrl || body.fileName)

    const res = await pool.query(
      `INSERT INTO school_notices (
        institute_name, subject_title, subject_category, message, priority,
        is_pinned, recipients_type, target_audience, sent_to_user,
        has_file, file_name, file_url, is_scheduled, schedule_date, schedule_time
      ) VALUES (
        $1, $2, $3, $4, $5,
        $6, $7, $8::jsonb, $9,
        $10, $11, $12, $13, $14::date, $15
      )
      RETURNING
        id,
        institute_name as "instituteName",
        subject_title as "title",
        subject_category as "category",
        message,
        priority,
        is_pinned as "isPinned",
        recipients_type as "recipientsType",
        target_audience as "targetAudience",
        has_file as "hasFile",
        file_name as "fileName",
        file_url as "fileUrl",
        is_scheduled as "isScheduled",
        created_at as "createdAt"`,
      [
        body.instituteName || 'Cosmopolitan Inter',
        title,
        category,
        message,
        priority,
        Boolean(body.isPinned),
        recipientsType,
        JSON.stringify(targetAudience),
        Number(body.sentToUser || 0),
        hasFile,
        body.fileName || '',
        body.fileUrl || '',
        Boolean(body.isScheduled),
        body.scheduleDate || null,
        body.scheduleTime || '',
      ]
    )

    return NextResponse.json(
      {
        success: true,
        message: 'Notice published successfully',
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
