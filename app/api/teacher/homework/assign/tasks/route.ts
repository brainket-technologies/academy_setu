import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'
import { resolveClassAndSection, resolveSubjectByIdOrName } from '@/lib/class-section-resolver'

async function resolveInstitutionId(req: NextRequest): Promise<string> {
  const qInst = req.nextUrl.searchParams.get('institutionId')
  if (qInst) return qInst.trim()

  const authHeader = req.headers.get('authorization') || ''
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  const token = bearer || req.cookies.get('teacher_session')?.value || ''
  if (token) {
    const payload = await decrypt(token)
    if (payload?.userId) {
      const tRes = await pool.query(
        `SELECT institution_id FROM institute_teachers WHERE id::text = $1 LIMIT 1`,
        [payload.userId]
      )
      if (tRes.rows.length > 0) return tRes.rows[0].institution_id
    }
  }
  return ''
}

export async function GET(req: NextRequest) {
  try {
    const institutionId = await resolveInstitutionId(req)
    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId is required (or pass Teacher Bearer token)' },
        { status: 400 }
      )
    }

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
      ALTER TABLE institute_homeworks ADD COLUMN IF NOT EXISTS class_id VARCHAR(255) DEFAULT '';
      ALTER TABLE institute_homeworks ADD COLUMN IF NOT EXISTS section_id VARCHAR(255) DEFAULT '';
      ALTER TABLE institute_homeworks ADD COLUMN IF NOT EXISTS subject_id VARCHAR(255) DEFAULT '';
      ALTER TABLE institute_homeworks ADD COLUMN IF NOT EXISTS teacher_id VARCHAR(255) DEFAULT '';
      ALTER TABLE institute_homeworks ADD COLUMN IF NOT EXISTS assigned_by_name VARCHAR(255) DEFAULT '';
      ALTER TABLE institute_homeworks ADD COLUMN IF NOT EXISTS attachment_name VARCHAR(255) DEFAULT '';
      ALTER TABLE institute_homeworks ADD COLUMN IF NOT EXISTS assign_to VARCHAR(50) DEFAULT 'Entire Class';
      ALTER TABLE institute_homeworks ADD COLUMN IF NOT EXISTS student_ids JSONB DEFAULT '[]'::jsonb;
    `)

    const sp = req.nextUrl.searchParams
    const resolvedCS = await resolveClassAndSection(institutionId, {
      classId: sp.get('classId'),
      sectionId: sp.get('sectionId'),
      className: sp.get('className'),
      sectionName: sp.get('sectionName'),
    })
    const resolvedSub = await resolveSubjectByIdOrName(institutionId, {
      subjectId: sp.get('subjectId'),
      subject: sp.get('subject'),
    })

    const params: any[] = [institutionId]
    const conditions: string[] = ['h.institution_id = $1']

    if (resolvedCS.className && resolvedCS.className.toLowerCase() !== 'all classes') {
      params.push(resolvedCS.className)
      conditions.push(`LOWER(TRIM(h.class_name)) = LOWER(TRIM($${params.length}))`)
    }
    if (resolvedCS.sectionName && resolvedCS.sectionName.toLowerCase() !== 'all sections') {
      params.push(resolvedCS.sectionName)
      conditions.push(`LOWER(TRIM(COALESCE(h.section_name, 'A'))) = LOWER(TRIM($${params.length}))`)
    }
    if (resolvedSub.subjectName) {
      params.push(resolvedSub.subjectName)
      conditions.push(`LOWER(TRIM(h.subject)) = LOWER(TRIM($${params.length}))`)
    }
    const rawDate = (sp.get('date') || '').trim()
    if (/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
      params.push(rawDate)
      conditions.push(`h.homework_date = $${params.length}::date`)
    }

    const stuCntRes = await pool.query(
      `SELECT COUNT(*)::int AS cnt
       FROM institute_students
       WHERE institution_id::text = $1
         AND ($2 = '' OR LOWER(TRIM(COALESCE(class_name, ''))) = LOWER(TRIM($2)))
         AND ($3 = '' OR LOWER(TRIM(COALESCE(section_name, 'A'))) = LOWER(TRIM($3)))`,
      [institutionId, resolvedCS.className || '', resolvedCS.sectionName || '']
    ).catch(() => ({ rows: [{ cnt: 0 }] }))
    const classStudentCount = stuCntRes.rows[0]?.cnt ?? 0

    const res = await pool.query(
      `SELECT
        h.id::text AS id,
        h.id::text AS "homeworkId",
        COALESCE(NULLIF(h.class_id, ''), c.id::text) AS "classId",
        COALESCE(NULLIF(h.section_id, ''), sec.id::text) AS "sectionId",
        COALESCE(NULLIF(h.subject_id, ''), sub.id::text) AS "subjectId",
        h.class_name AS "className",
        COALESCE(h.section_name, 'A') AS "sectionName",
        h.subject AS "subjectName",
        h.title,
        COALESCE(h.description, '') AS description,
        COALESCE(NULLIF(h.assigned_by_name, ''), t.name, 'Class Teacher') AS "assignedBy",
        COALESCE(h.attachment_name, '') AS "attachmentName",
        COALESCE(h.attachment_url, '') AS "attachmentUrl",
        TO_CHAR(h.homework_date, 'YYYY-MM-DD') AS "assignDate",
        TO_CHAR(COALESCE(h.due_date, h.homework_date), 'YYYY-MM-DD') AS "submissionDate",
        COALESCE(h.assign_to, 'Entire Class') AS "assignTo",
        COALESCE(h.student_ids, '[]'::jsonb) AS "studentIds",
        CASE
          WHEN COALESCE(h.due_date, h.homework_date) >= CURRENT_DATE THEN 'Active'
          ELSE 'Closed'
        END AS status,
        h.created_at AS "createdAt"
       FROM institute_homeworks h
       LEFT JOIN institute_classes c
         ON c.institution_id = h.institution_id
        AND LOWER(TRIM(c.name)) = LOWER(TRIM(h.class_name))
       LEFT JOIN institute_sections sec
         ON sec.institution_id = h.institution_id
        AND sec.class_id = c.id
        AND LOWER(TRIM(sec.name)) = LOWER(TRIM(COALESCE(NULLIF(h.section_name, ''), 'A')))
       LEFT JOIN institute_subjects sub
         ON sub.institution_id = h.institution_id
        AND LOWER(TRIM(sub.name)) = LOWER(TRIM(h.subject))
       LEFT JOIN institute_teachers t
         ON t.id::text = COALESCE(NULLIF(h.teacher_id, ''), h.created_by::text, '')
       WHERE ${conditions.join(' AND ')}
       ORDER BY h.homework_date DESC, h.created_at DESC`,
      params
    )

    const data = res.rows.map(r => {
      const sIds = Array.isArray(r.studentIds) ? r.studentIds : []
      return {
        ...r,
        assignedStudentsCount:
          r.assignTo === 'Specific Students' && sIds.length > 0 ? sIds.length : classStudentCount,
      }
    })

    return NextResponse.json({
      success: true,
      classId: resolvedCS.classId || null,
      sectionId: resolvedCS.sectionId || null,
      subjectId: resolvedSub.subjectId || null,
      className: resolvedCS.className || '',
      sectionName: resolvedCS.sectionName || 'A',
      subjectName: resolvedSub.subjectName || '',
      academicYear: '2026-27',
      count: data.length,
      data,
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
