import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'

async function resolveInstitutionId(req: NextRequest): Promise<string> {
  const qInst = req.nextUrl.searchParams.get('institutionId')
  if (qInst) return qInst

  const authHeader = req.headers.get('authorization') || ''
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  const token = bearer || req.cookies.get('teacher_session')?.value || ''
  if (token) {
    const payload = await decrypt(token)
    if (payload?.userId) {
      const tRes = await pool.query(
        `SELECT institution_id FROM institute_teachers WHERE id = $1 LIMIT 1`,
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

    const search = (req.nextUrl.searchParams.get('search') || '').trim()
    const params: any[] = [institutionId]
    const conditions: string[] = ['institution_id::text = $1']

    if (search) {
      params.push(`%${search}%`)
      const idx = params.length
      conditions.push(`(COALESCE(class_name, '') ILIKE $${idx} OR COALESCE(section_name, '') ILIKE $${idx})`)
    }

    const res = await pool.query(
      `SELECT
        COALESCE(class_name, 'Unassigned') as "className",
        COALESCE(section_name, 'A') as "sectionName",
        COUNT(*)::int as "studentCount"
       FROM institute_students
       WHERE ${conditions.join(' AND ')}
       GROUP BY COALESCE(class_name, 'Unassigned'), COALESCE(section_name, 'A')
       ORDER BY "className" ASC, "sectionName" ASC`,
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
