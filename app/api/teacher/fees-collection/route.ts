import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'
import { resolveClassAndSection } from '@/lib/class-section-resolver'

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

    const resolvedCS = await resolveClassAndSection(institutionId, {
      classId: req.nextUrl.searchParams.get('classId'),
      sectionId: req.nextUrl.searchParams.get('sectionId'),
      className: req.nextUrl.searchParams.get('className'),
      sectionName: req.nextUrl.searchParams.get('sectionName'),
    })
    const className = resolvedCS.className
    const sectionName = resolvedCS.sectionName
    const status = (req.nextUrl.searchParams.get('status') || '').trim().toLowerCase()
    const search = (req.nextUrl.searchParams.get('search') || '').trim()

    const params: any[] = [institutionId]
    const conditions: string[] = ['s.institution_id::text = $1']

    if (className && className.toLowerCase() !== 'all classes') {
      params.push(className)
      conditions.push(`LOWER(COALESCE(s.class_name, '')) = LOWER($${params.length})`)
    }
    if (sectionName && sectionName.toLowerCase() !== 'all sections') {
      params.push(sectionName)
      conditions.push(`LOWER(COALESCE(s.section_name, '')) = LOWER($${params.length})`)
    }
    if (status === 'paid') {
      conditions.push(`LOWER(COALESCE(s.fees_status, '')) = 'paid'`)
    } else if (status === 'unpaid' || status === 'pending') {
      conditions.push(`LOWER(COALESCE(s.fees_status, '')) <> 'paid'`)
    }
    if (search) {
      params.push(`%${search}%`)
      const idx = params.length
      conditions.push(
        `(COALESCE(s.name, '') ILIKE $${idx} OR COALESCE(s.admission_no, '') ILIKE $${idx} OR COALESCE(s.roll_no::text, '') ILIKE $${idx} OR COALESCE(s.contact, '') ILIKE $${idx})`
      )
    }

    const res = await pool.query(
      `SELECT
        s.id,
        s.id::text as "studentId",
        s.institution_id as "institutionId",
        s.admission_no as "admissionNo",
        s.roll_no as "rollNo",
        COALESCE(s.name, '') as name,
        c.id::text as "classId",
        sec.id::text as "sectionId",
        COALESCE(s.class_name, '') as "className",
        COALESCE(s.section_name, '') as "sectionName",
        COALESCE(s.contact, '') as contact,
        CASE WHEN COALESCE(s.fee, 0) > 0 THEN 'Paid' ELSE 'Pending' END as "feesStatus",
        COALESCE(s.fee, 0) as fee,
        s.avatar
       FROM institute_students s
       LEFT JOIN institute_classes c
         ON c.institution_id = s.institution_id::text
        AND LOWER(TRIM(c.name)) = LOWER(TRIM(s.class_name))
       LEFT JOIN institute_sections sec
         ON sec.institution_id = s.institution_id::text
        AND sec.class_id = c.id
        AND LOWER(TRIM(sec.name)) = LOWER(TRIM(COALESCE(NULLIF(s.section_name, ''), 'A')))
       WHERE ${conditions.join(' AND ')}
       ORDER BY s.class_name ASC, s.section_name ASC, s.roll_no ASC, s.name ASC`,
      params
    )

    const classMap = new Map<
      string,
      { classId: string | null; sectionId: string | null; className: string; sectionName: string; totalStudents: number; paidCount: number; unpaidCount: number }
    >()

    let paidCount = 0
    let unpaidCount = 0

    for (const row of res.rows) {
      const isPaid = String(row.feesStatus || '').toLowerCase() === 'paid'
      if (isPaid) paidCount += 1
      else unpaidCount += 1

      const key = `${row.className}__${row.sectionName}`
      const existing = classMap.get(key)
      if (existing) {
        existing.totalStudents += 1
        if (isPaid) existing.paidCount += 1
        else existing.unpaidCount += 1
      } else {
        classMap.set(key, {
          classId: row.classId || null,
          sectionId: row.sectionId || null,
          className: row.className,
          sectionName: row.sectionName,
          totalStudents: 1,
          paidCount: isPaid ? 1 : 0,
          unpaidCount: isPaid ? 0 : 1,
        })
      }
    }

    return NextResponse.json({
      success: true,
      summary: {
        totalStudents: res.rows.length,
        paidCount,
        unpaidCount,
      },
      classes: Array.from(classMap.values()),
      students: res.rows,
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
