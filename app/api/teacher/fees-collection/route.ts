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

    const className = (req.nextUrl.searchParams.get('className') || '').trim()
    const sectionName = (req.nextUrl.searchParams.get('sectionName') || '').trim()
    const status = (req.nextUrl.searchParams.get('status') || '').trim().toLowerCase()
    const search = (req.nextUrl.searchParams.get('search') || '').trim()

    const params: any[] = [institutionId]
    const conditions: string[] = ['institution_id::text = $1']

    if (className && className.toLowerCase() !== 'all classes') {
      params.push(className)
      conditions.push(`LOWER(COALESCE(class_name, '')) = LOWER($${params.length})`)
    }
    if (sectionName && sectionName.toLowerCase() !== 'all sections') {
      params.push(sectionName)
      conditions.push(`LOWER(COALESCE(section_name, '')) = LOWER($${params.length})`)
    }
    if (status === 'paid') {
      conditions.push(`LOWER(COALESCE(fees_status, '')) = 'paid'`)
    } else if (status === 'unpaid' || status === 'pending') {
      conditions.push(`LOWER(COALESCE(fees_status, '')) <> 'paid'`)
    }
    if (search) {
      params.push(`%${search}%`)
      const idx = params.length
      conditions.push(
        `(COALESCE(name, '') ILIKE $${idx} OR COALESCE(admission_no, '') ILIKE $${idx} OR COALESCE(roll_no::text, '') ILIKE $${idx} OR COALESCE(contact, '') ILIKE $${idx})`
      )
    }

    const res = await pool.query(
      `SELECT
        id,
        institution_id as "institutionId",
        admission_no as "admissionNo",
        roll_no as "rollNo",
        COALESCE(NULLIF(name, ''), TRIM(CONCAT(COALESCE(first_name, ''), ' ', COALESCE(last_name, '')))) as name,
        COALESCE(class_name, '') as "className",
        COALESCE(section_name, '') as "sectionName",
        COALESCE(contact, '') as contact,
        COALESCE(fees_status, 'Pending') as "feesStatus",
        COALESCE(fee, 0) as fee,
        avatar
       FROM institute_students
       WHERE ${conditions.join(' AND ')}
       ORDER BY class_name ASC, section_name ASC, roll_no ASC, name ASC`,
      params
    )

    const classMap = new Map<
      string,
      { className: string; sectionName: string; totalStudents: number; paidCount: number; unpaidCount: number }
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
