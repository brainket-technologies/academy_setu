import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { ensureNoticeDb } from '@/lib/notice-db'

async function ensureNoticeColumns() {
  await ensureNoticeDb()
  await pool.query(`ALTER TABLE school_notices ADD COLUMN IF NOT EXISTS is_pinned BOOLEAN DEFAULT FALSE`)
  await pool.query(`ALTER TABLE school_notices ADD COLUMN IF NOT EXISTS institution_id VARCHAR(255) DEFAULT ''`)
  await pool.query(`ALTER TABLE school_notices ADD COLUMN IF NOT EXISTS teacher_id VARCHAR(255) DEFAULT ''`)
  await pool.query(`ALTER TABLE school_notices ADD COLUMN IF NOT EXISTS class_id VARCHAR(255) DEFAULT ''`)
  await pool.query(`ALTER TABLE school_notices ADD COLUMN IF NOT EXISTS section_id VARCHAR(255) DEFAULT ''`)
  await pool.query(`ALTER TABLE school_notices ADD COLUMN IF NOT EXISTS student_ids JSONB DEFAULT '[]'::jsonb`)
}

function normalizeStudentIds(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return Array.from(new Set(raw.map(v => String(v ?? '').trim()).filter(Boolean)))
  }
  if (typeof raw === 'string' && raw.trim()) {
    return Array.from(new Set(raw.split(',').map(v => v.trim()).filter(Boolean)))
  }
  return []
}

export async function GET(req: NextRequest) {
  try {
    await ensureNoticeColumns()

    const sp = req.nextUrl.searchParams
    const institutionId = (sp.get('institutionId') || '').trim()
    const category = (sp.get('category') || '').trim()
    const classId = (sp.get('classId') || '').trim()
    const sectionId = (sp.get('sectionId') || '').trim()
    const studentId = (sp.get('studentId') || '').trim()
    const className = (sp.get('className') || '').trim()
    const date = (sp.get('date') || '').trim()
    const search = (sp.get('search') || '').trim()
    const isScheduledParam = (sp.get('isScheduled') || '').trim().toLowerCase()

    const params: any[] = []
    const conditions: string[] = ['1=1']

    if (institutionId) {
      params.push(institutionId)
      conditions.push(`(institution_id = $${params.length} OR COALESCE(institution_id, '') = '')`)
    }

    if (category && category.toLowerCase() !== 'all') {
      if (category.toLowerCase() === 'urgent') {
        conditions.push(`(LOWER(subject_category) = 'urgent' OR LOWER(priority) = 'urgent')`)
      } else {
        params.push(category)
        conditions.push(`LOWER(subject_category) = LOWER($${params.length})`)
      }
    }

    if (classId) {
      params.push(classId)
      const idx = params.length
      conditions.push(
        `(recipients_type ILIKE '%All%' OR recipients_type ILIKE '%Everyone%' OR class_id = $${idx} OR target_audience->>'classId' = $${idx})`
      )
    } else if (className && className.toLowerCase() !== 'all classes') {
      params.push(`%${className}%`)
      conditions.push(`(recipients_type ILIKE '%All%' OR target_audience::text ILIKE $${params.length})`)
    }

    if (sectionId) {
      params.push(sectionId)
      const idx = params.length
      conditions.push(
        `(recipients_type ILIKE '%All%' OR recipients_type ILIKE '%Everyone%' OR COALESCE(section_id, '') = '' OR section_id = $${idx} OR target_audience->>'sectionId' = $${idx})`
      )
    }

    if (studentId) {
      params.push(studentId)
      const idx = params.length
      conditions.push(
        `(recipients_type ILIKE '%All%' OR recipients_type ILIKE '%Everyone%' OR COALESCE(student_ids, '[]'::jsonb) ? $${idx} OR COALESCE(target_audience->'studentIds', '[]'::jsonb) ? $${idx})`
      )
    }

    if (date) {
      params.push(date)
      conditions.push(`(DATE(created_at) = $${params.length}::date OR schedule_date = $${params.length}::date)`)
    }

    if (isScheduledParam === 'true' || isScheduledParam === 'false') {
      params.push(isScheduledParam === 'true')
      conditions.push(`COALESCE(is_scheduled, FALSE) = $${params.length}`)
    }

    if (search) {
      params.push(`%${search}%`)
      const idx = params.length
      conditions.push(`(subject_title ILIKE $${idx} OR message ILIKE $${idx})`)
    }

    const res = await pool.query(
      `SELECT
        id,
        COALESCE(institution_id, '') as "institutionId",
        COALESCE(teacher_id, '') as "teacherId",
        institute_name as "instituteName",
        subject_title as "title",
        subject_category as "category",
        message,
        priority,
        COALESCE(is_pinned, FALSE) as "isPinned",
        recipients_type as "recipientsType",
        NULLIF(COALESCE(NULLIF(class_id, ''), target_audience->>'classId'), '') as "classId",
        NULLIF(COALESCE(NULLIF(section_id, ''), target_audience->>'sectionId'), '') as "sectionId",
        COALESCE(NULLIF(target_audience->>'className', ''), '') as "className",
        COALESCE(NULLIF(target_audience->>'sectionName', ''), '') as "sectionName",
        COALESCE(student_ids, target_audience->'studentIds', '[]'::jsonb) as "studentIds",
        target_audience as "targetAudience",
        sent_to_user as "sentToUser",
        has_file as "hasFile",
        file_name as "fileName",
        file_url as "fileUrl",
        COALESCE(is_scheduled, FALSE) as "isScheduled",
        TO_CHAR(schedule_date, 'YYYY-MM-DD') as "scheduleDate",
        COALESCE(schedule_time, '') as "scheduleTime",
        COALESCE(schedule_at, '') as "scheduleAt",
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
    const scheduledCount = res.rows.filter(r => r.isScheduled).length

    return NextResponse.json({
      success: true,
      stats: {
        totalNotices,
        pinnedCount,
        urgentCount,
        scheduledCount,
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
    await ensureNoticeColumns()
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

    const isScheduled = Boolean(body.isScheduled)
    const rawScheduleDate = String(body.scheduleDate || body.scheduledDate || '').trim()
    const rawScheduleTime = String(body.scheduleTime || body.scheduledTime || '').trim()

    if (isScheduled && (!rawScheduleDate || !rawScheduleTime)) {
      return NextResponse.json(
        { success: false, error: 'scheduleDate and scheduleTime are required when isScheduled is true' },
        { status: 400 }
      )
    }

    const scheduleDate = isScheduled ? rawScheduleDate : (rawScheduleDate || null)
    const scheduleTime = isScheduled ? rawScheduleTime : rawScheduleTime
    const scheduleAt = scheduleDate ? `${scheduleDate}${scheduleTime ? ` ${scheduleTime}` : ''}` : ''

    const institutionId = String(body.institutionId || '').trim()
    const teacherId = String(body.teacherId || '').trim()
    const classId = String(body.classId || body.targetAudience?.classId || '').trim()
    const sectionId = String(body.sectionId || body.targetAudience?.sectionId || '').trim()
    const studentIds = normalizeStudentIds(
      body.studentIds ?? body.targetAudience?.studentIds ?? body.selectedStudentIds
    )

    let className = String(body.className || body.targetAudience?.className || '').trim()
    let sectionName = String(body.sectionName || body.targetAudience?.sectionName || '').trim()

    if (classId && !className) {
      try {
        const clsRes = await pool.query(`SELECT name FROM institute_classes WHERE id::text = $1 LIMIT 1`, [classId])
        if (clsRes.rows.length > 0) className = clsRes.rows[0].name || ''
      } catch {
        // ignore lookup failure
      }
    }
    if (sectionId && !sectionName) {
      try {
        const secRes = await pool.query(`SELECT name FROM institute_sections WHERE id::text = $1 LIMIT 1`, [sectionId])
        if (secRes.rows.length > 0) sectionName = secRes.rows[0].name || ''
      } catch {
        // ignore lookup failure
      }
    }

    const recipientsType = String(body.recipientsType || body.targetAudienceType || 'All Students')
    const baseAudience =
      body.targetAudience && typeof body.targetAudience === 'object' ? body.targetAudience : {}
    const targetAudience = {
      ...baseAudience,
      type: recipientsType,
      classId: classId || null,
      sectionId: sectionId || null,
      className: className || (classId ? '' : 'All Classes'),
      sectionName: sectionName || '',
      studentIds,
    }

    const hasFile = Boolean(body.fileUrl || body.fileName)
    const sentToUser =
      body.sentToUser !== undefined && body.sentToUser !== null
        ? Number(body.sentToUser)
        : studentIds.length

    const res = await pool.query(
      `INSERT INTO school_notices (
        institution_id, teacher_id, institute_name, subject_title, subject_category, message, priority,
        is_pinned, recipients_type, class_id, section_id, student_ids, target_audience, sent_to_user,
        has_file, file_name, file_url, is_scheduled, schedule_date, schedule_time, schedule_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7,
        $8, $9, $10, $11, $12::jsonb, $13::jsonb, $14,
        $15, $16, $17, $18, $19::date, $20, $21
      )
      RETURNING
        id,
        COALESCE(institution_id, '') as "institutionId",
        COALESCE(teacher_id, '') as "teacherId",
        institute_name as "instituteName",
        subject_title as "title",
        subject_category as "category",
        message,
        priority,
        is_pinned as "isPinned",
        recipients_type as "recipientsType",
        NULLIF(class_id, '') as "classId",
        NULLIF(section_id, '') as "sectionId",
        COALESCE(target_audience->>'className', '') as "className",
        COALESCE(target_audience->>'sectionName', '') as "sectionName",
        COALESCE(student_ids, '[]'::jsonb) as "studentIds",
        target_audience as "targetAudience",
        sent_to_user as "sentToUser",
        has_file as "hasFile",
        file_name as "fileName",
        file_url as "fileUrl",
        is_scheduled as "isScheduled",
        TO_CHAR(schedule_date, 'YYYY-MM-DD') as "scheduleDate",
        COALESCE(schedule_time, '') as "scheduleTime",
        COALESCE(schedule_at, '') as "scheduleAt",
        created_at as "createdAt"`,
      [
        institutionId,
        teacherId,
        body.instituteName || 'Cosmopolitan Inter',
        title,
        category,
        message,
        priority,
        Boolean(body.isPinned),
        recipientsType,
        classId,
        sectionId,
        JSON.stringify(studentIds),
        JSON.stringify(targetAudience),
        sentToUser,
        hasFile,
        body.fileName || '',
        body.fileUrl || '',
        isScheduled,
        scheduleDate || null,
        scheduleTime || '',
        scheduleAt,
      ]
    )

    return NextResponse.json(
      {
        success: true,
        message: isScheduled ? 'Notice scheduled successfully' : 'Notice published successfully',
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
