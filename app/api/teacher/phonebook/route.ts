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

    const sp = req.nextUrl.searchParams
    const resolvedCS = await resolveClassAndSection(institutionId, {
      classId: sp.get('classId'),
      sectionId: sp.get('sectionId'),
      className: sp.get('className'),
      sectionName: sp.get('sectionName'),
    })
    const className = resolvedCS.className
    const sectionName = resolvedCS.sectionName
    const search = (sp.get('search') || '').trim()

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
    if (search) {
      params.push(`%${search}%`)
      const idx = params.length
      conditions.push(
        `(COALESCE(s.name, '') ILIKE $${idx} OR COALESCE(s.admission_no, '') ILIKE $${idx} OR COALESCE(s.roll_no::text, '') ILIKE $${idx} OR COALESCE(s.contact, '') ILIKE $${idx})`
      )
    }

    const [res, teacherRes] = await Promise.all([
      pool.query(
        `SELECT
          s.id,
          s.id::text as "studentId",
          s.admission_no as "admissionNo",
          s.roll_no as "rollNo",
          COALESCE(s.name, '') as name,
          c.id::text as "classId",
          sec.id::text as "sectionId",
          COALESCE(s.class_name, '') as "className",
          COALESCE(s.section_name, '') as "sectionName",
          COALESCE(s.contact, '') as "primaryMobile",
          '' as "fatherName",
          COALESCE(s.contact, '') as "fatherMobile",
          '' as "motherName",
          '' as "motherMobile",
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
      ),
      pool.query(
        `SELECT COALESCE(name, '') as name, COALESCE(assigned_classes::text, '') as "assignedClasses"
         FROM institute_teachers
         WHERE institution_id::text = $1
         ORDER BY created_at ASC`,
        [institutionId]
      ).catch(() => ({ rows: [] as any[] })),
    ])

    const findClassTeacher = (cls: string, sec: string): string => {
      if (!cls) return ''
      const clsLower = cls.toLowerCase()
      const secLower = (sec || 'A').toLowerCase()
      const exact = teacherRes.rows.find(t => {
        const ac = String(t.assignedClasses || '').toLowerCase()
        return ac.includes(clsLower) && (ac.includes(`section ${secLower}`) || ac.includes(`${clsLower} ${secLower}`) || ac.includes(`${clsLower}-${secLower}`))
      })
      if (exact) return exact.name
      const byClass = teacherRes.rows.find(t => String(t.assignedClasses || '').toLowerCase().includes(clsLower))
      if (byClass) return byClass.name
      return teacherRes.rows[0]?.name || ''
    }

    const classMap = new Map<
      string,
      {
        classId: string | null
        sectionId: string | null
        className: string
        sectionName: string
        classTeacherName: string
        studentCount: number
      }
    >()

    for (const row of res.rows) {
      const key = `${row.className}__${row.sectionName}`
      const existing = classMap.get(key)
      if (existing) {
        existing.studentCount += 1
      } else {
        classMap.set(key, {
          classId: row.classId || null,
          sectionId: row.sectionId || null,
          className: row.className,
          sectionName: row.sectionName,
          classTeacherName: findClassTeacher(row.className, row.sectionName),
          studentCount: 1,
        })
      }
    }

    const classes = Array.from(classMap.values())

    return NextResponse.json({
      success: true,
      summary: {
        totalClasses: classes.length,
        totalStudents: res.rows.length,
      },
      classes,
      students: res.rows,
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
