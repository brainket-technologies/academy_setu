import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'
import { resolveClassAndSection } from '@/lib/class-section-resolver'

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

const DEFAULT_SUBJECTS = [
  'Mathematics',
  'Science',
  'English',
  'Hindi',
  'Social Studies',
  'Computer Science',
]

export async function GET(req: NextRequest) {
  try {
    const institutionId = await resolveInstitutionId(req)
    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId is required (or pass Teacher Bearer token)' },
        { status: 400 }
      )
    }

    const sp = req.nextUrl.searchParams
    const resolvedCS = await resolveClassAndSection(institutionId, {
      classId: sp.get('classId'),
      sectionId: sp.get('sectionId'),
      className: sp.get('className'),
      sectionName: sp.get('sectionName'),
    })

    // Ensure institute_subjects exists and has default subjects if empty
    await pool.query(`
      CREATE TABLE IF NOT EXISTS institute_subjects (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        institution_id VARCHAR(255) NOT NULL,
        name VARCHAR(150) NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        UNIQUE (institution_id, name)
      );
    `)

    for (const subName of DEFAULT_SUBJECTS) {
      await pool.query(
        `INSERT INTO institute_subjects (institution_id, name)
         VALUES ($1, $2)
         ON CONFLICT (institution_id, name) DO NOTHING`,
        [institutionId, subName]
      ).catch(() => {})
    }

    const [subRes, teacherRes] = await Promise.all([
      pool.query(
        `SELECT id::text AS "subjectId", name AS "subjectName"
         FROM institute_subjects
         WHERE institution_id = $1
         ORDER BY name ASC`,
        [institutionId]
      ),
      pool.query(
        `SELECT id::text AS "teacherId", COALESCE(name, '') AS "teacherName"
         FROM institute_teachers
         WHERE institution_id::text = $1
         ORDER BY created_at ASC`,
        [institutionId]
      ).catch(() => ({ rows: [] as any[] })),
    ])

    const teachers = teacherRes.rows
    const data = subRes.rows.map((s, idx) => {
      const t = teachers.length > 0 ? teachers[idx % teachers.length] : { teacherId: null, teacherName: 'Class Teacher' }
      return {
        subjectId: s.subjectId,
        subjectName: s.subjectName,
        teacherId: t.teacherId,
        teacherName: t.teacherName,
      }
    })

    return NextResponse.json({
      success: true,
      classId: resolvedCS.classId || null,
      sectionId: resolvedCS.sectionId || null,
      className: resolvedCS.className || '',
      sectionName: resolvedCS.sectionName || 'A',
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
