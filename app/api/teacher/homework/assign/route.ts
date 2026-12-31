import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'
import { resolveClassAndSection } from '@/lib/class-section-resolver'

async function ensureHomeworkTables() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS institute_homeworks (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id VARCHAR(255) NOT NULL,
      class_name VARCHAR(100) NOT NULL,
      section_name VARCHAR(50) DEFAULT 'A',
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
    CREATE INDEX IF NOT EXISTS idx_inst_hw_inst ON institute_homeworks(institution_id);
  `)
}

async function resolveInstitutionId(req: NextRequest, bodyInstId?: string): Promise<{ institutionId: string; teacherId: string | null }> {
  let institutionId = bodyInstId || req.nextUrl.searchParams.get('institutionId') || ''
  let teacherId: string | null = null

  const authHeader = req.headers.get('authorization') || ''
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  const token = bearer || req.cookies.get('teacher_session')?.value || ''
  if (token) {
    const payload = await decrypt(token)
    if (payload?.userId) {
      teacherId = payload.userId
      if (!institutionId) {
        const tRes = await pool.query(
          `SELECT institution_id FROM institute_teachers WHERE id = $1 LIMIT 1`,
          [payload.userId]
        )
        if (tRes.rows.length > 0) institutionId = tRes.rows[0].institution_id
      }
    }
  }
  return { institutionId, teacherId }
}

export async function GET(req: NextRequest) {
  try {
    await ensureHomeworkTables()
    const { institutionId } = await resolveInstitutionId(req)
    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId is required (or pass Teacher Bearer token)' },
        { status: 400 }
      )
    }

    const date = (req.nextUrl.searchParams.get('date') || '').trim()
    const resolvedCS = await resolveClassAndSection(institutionId, {
      classId: req.nextUrl.searchParams.get('classId'),
      sectionId: req.nextUrl.searchParams.get('sectionId'),
      className: req.nextUrl.searchParams.get('className'),
      sectionName: req.nextUrl.searchParams.get('sectionName'),
    })
    const className = resolvedCS.className
    const sectionName = resolvedCS.sectionName
    const subject = (req.nextUrl.searchParams.get('subject') || '').trim()

    const params: any[] = [institutionId]
    const conditions: string[] = ['h.institution_id = $1']

    if (date) {
      params.push(date)
      conditions.push(`h.homework_date = $${params.length}::date`)
    }
    if (className && className.toLowerCase() !== 'all classes') {
      params.push(className)
      conditions.push(`LOWER(h.class_name) = LOWER($${params.length})`)
    }
    if (sectionName && sectionName.toLowerCase() !== 'all sections') {
      params.push(sectionName)
      conditions.push(`LOWER(h.section_name) = LOWER($${params.length})`)
    }
    if (subject) {
      params.push(subject)
      conditions.push(`LOWER(h.subject) = LOWER($${params.length})`)
    }

    const res = await pool.query(
      `SELECT
        h.id,
        h.institution_id as "institutionId",
        c.id::text as "classId",
        sec.id::text as "sectionId",
        h.class_name as "className",
        h.section_name as "sectionName",
        h.subject,
        h.title,
        h.description,
        TO_CHAR(h.homework_date, 'YYYY-MM-DD') as "homeworkDate",
        TO_CHAR(h.due_date, 'YYYY-MM-DD') as "dueDate",
        h.attachment_url as "attachmentUrl",
        h.created_at as "createdAt"
       FROM institute_homeworks h
       LEFT JOIN institute_classes c
         ON c.institution_id = h.institution_id
        AND LOWER(TRIM(c.name)) = LOWER(TRIM(h.class_name))
       LEFT JOIN institute_sections sec
         ON sec.institution_id = h.institution_id
        AND sec.class_id = c.id
        AND LOWER(TRIM(sec.name)) = LOWER(TRIM(COALESCE(NULLIF(h.section_name, ''), 'A')))
       WHERE ${conditions.join(' AND ')}
       ORDER BY h.homework_date DESC, h.created_at DESC`,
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
    await ensureHomeworkTables()
    const body = await req.json()
    const { institutionId, teacherId } = await resolveInstitutionId(req, body.institutionId)

    const resolvedCS = institutionId
      ? await resolveClassAndSection(institutionId, {
          classId: body.classId,
          sectionId: body.sectionId,
          className: body.className,
          sectionName: body.sectionName,
        })
      : { classId: '', sectionId: '', className: String(body.className || '').trim(), sectionName: String(body.sectionName || 'A').trim() }

    if (!institutionId || !resolvedCS.className || !body.subject || !body.title) {
      return NextResponse.json(
        { success: false, error: 'institutionId, classId (or className), subject, and title are required' },
        { status: 400 }
      )
    }

    const res = await pool.query(
      `INSERT INTO institute_homeworks (
        institution_id, class_name, section_name, subject, title,
        description, homework_date, due_date, attachment_url, created_by
      ) VALUES (
        $1, $2, $3, $4, $5,
        $6, COALESCE($7::date, CURRENT_DATE), $8::date, $9, $10
      )
      RETURNING
        id,
        institution_id as "institutionId",
        class_name as "className",
        section_name as "sectionName",
        subject,
        title,
        description,
        TO_CHAR(homework_date, 'YYYY-MM-DD') as "homeworkDate",
        TO_CHAR(due_date, 'YYYY-MM-DD') as "dueDate",
        attachment_url as "attachmentUrl",
        created_at as "createdAt"`,
      [
        institutionId,
        resolvedCS.className,
        resolvedCS.sectionName || 'A',
        String(body.subject).trim(),
        String(body.title).trim(),
        String(body.description || ''),
        body.homeworkDate || null,
        body.dueDate || null,
        body.attachmentUrl || '',
        teacherId,
      ]
    )

    return NextResponse.json(
      {
        success: true,
        message: 'Homework assigned successfully',
        data: {
          ...res.rows[0],
          classId: resolvedCS.classId || null,
          sectionId: resolvedCS.sectionId || null,
        },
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
