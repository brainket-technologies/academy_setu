import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'
import { resolveClassAndSection } from '@/lib/class-section-resolver'

async function ensureStudentAttendanceTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS institute_student_attendance (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id VARCHAR(255) NOT NULL,
      student_id UUID NOT NULL,
      class_name VARCHAR(100) NOT NULL,
      section_name VARCHAR(50) DEFAULT 'A',
      attendance_date DATE NOT NULL DEFAULT CURRENT_DATE,
      status VARCHAR(30) NOT NULL DEFAULT 'Present',
      remark TEXT DEFAULT '',
      marked_by VARCHAR(255) DEFAULT '',
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE (institution_id, student_id, attendance_date)
    );
    CREATE INDEX IF NOT EXISTS idx_stu_att_inst_date ON institute_student_attendance(institution_id, attendance_date);
  `)
}

async function resolveInstitutionId(req: NextRequest, bodyInstId?: string): Promise<{ institutionId: string; teacherName: string }> {
  let institutionId = bodyInstId || req.nextUrl.searchParams.get('institutionId') || ''
  let teacherName = ''

  const authHeader = req.headers.get('authorization') || ''
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  const token = bearer || req.cookies.get('teacher_session')?.value || ''
  if (token) {
    const payload = await decrypt(token)
    if (payload?.userId) {
      teacherName = payload.name || ''
      if (!institutionId) {
        const tRes = await pool.query(
          `SELECT institution_id, name FROM institute_teachers WHERE id = $1 LIMIT 1`,
          [payload.userId]
        )
        if (tRes.rows.length > 0) {
          institutionId = tRes.rows[0].institution_id
          teacherName = tRes.rows[0].name || teacherName
        }
      }
    }
  }
  return { institutionId, teacherName }
}

export async function GET(req: NextRequest) {
  try {
    await ensureStudentAttendanceTable()
    const { institutionId } = await resolveInstitutionId(req)
    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId is required (or pass Teacher Bearer token)' },
        { status: 400 }
      )
    }

    const date = (req.nextUrl.searchParams.get('date') || new Date().toISOString().split('T')[0]).trim()
    const resolvedCS = await resolveClassAndSection(institutionId, {
      classId: req.nextUrl.searchParams.get('classId'),
      sectionId: req.nextUrl.searchParams.get('sectionId'),
      className: req.nextUrl.searchParams.get('className'),
      sectionName: req.nextUrl.searchParams.get('sectionName'),
    })
    const className = resolvedCS.className
    const sectionName = resolvedCS.sectionName

    const params: any[] = [institutionId, date]
    const conditions: string[] = ['s.institution_id::text = $1']

    if (className && className.toLowerCase() !== 'all classes') {
      params.push(className)
      conditions.push(`LOWER(COALESCE(s.class_name, '')) = LOWER($${params.length})`)
    }
    if (sectionName && sectionName.toLowerCase() !== 'all sections') {
      params.push(sectionName)
      conditions.push(`LOWER(COALESCE(s.section_name, '')) = LOWER($${params.length})`)
    }

    const stuRes = await pool.query(
      `SELECT
        s.id,
        s.id::text as "studentId",
        COALESCE(s.name, '') as name,
        s.roll_no as "rollNo",
        s.admission_no as "admissionNo",
        c.id::text as "classId",
        sec.id::text as "sectionId",
        COALESCE(s.class_name, 'Unassigned') as "className",
        COALESCE(s.section_name, 'A') as "sectionName",
        s.avatar,
        COALESCE(a.status, 'Not Marked') as status,
        COALESCE(a.remark, '') as remark,
        COALESCE(a.marked_by, '') as "markedBy"
       FROM institute_students s
       LEFT JOIN institute_classes c
         ON c.institution_id = s.institution_id::text
        AND LOWER(TRIM(c.name)) = LOWER(TRIM(s.class_name))
       LEFT JOIN institute_sections sec
         ON sec.institution_id = s.institution_id::text
        AND sec.class_id = c.id
        AND LOWER(TRIM(sec.name)) = LOWER(TRIM(COALESCE(NULLIF(s.section_name, ''), 'A')))
       LEFT JOIN institute_student_attendance a
         ON a.student_id = s.id
         AND a.institution_id = $1
         AND a.attendance_date = $2::date
       WHERE ${conditions.join(' AND ')}
       ORDER BY s.class_name ASC, s.section_name ASC, s.roll_no ASC, s.name ASC`,
      params
    )

    const classMap = new Map<
      string,
      {
        classId: string | null
        sectionId: string | null
        className: string
        sectionName: string
        totalStudents: number
        presentCount: number
        absentCount: number
        leaveCount: number
        isMarked: boolean
        markedBy: string
      }
    >()

    for (const row of stuRes.rows) {
      const key = `${row.className}__${row.sectionName}`
      let entry = classMap.get(key)
      if (!entry) {
        entry = {
          classId: row.classId || null,
          sectionId: row.sectionId || null,
          className: row.className,
          sectionName: row.sectionName,
          totalStudents: 0,
          presentCount: 0,
          absentCount: 0,
          leaveCount: 0,
          isMarked: false,
          markedBy: row.markedBy || '',
        }
        classMap.set(key, entry)
      }
      entry.totalStudents += 1
      const st = String(row.status).toLowerCase()
      if (st === 'present') {
        entry.presentCount += 1
        entry.isMarked = true
      } else if (st === 'absent') {
        entry.absentCount += 1
        entry.isMarked = true
      } else if (st === 'leave') {
        entry.leaveCount += 1
        entry.isMarked = true
      }
      if (!entry.markedBy && row.markedBy) entry.markedBy = row.markedBy
    }

    const classes = Array.from(classMap.values())
    const markedClasses = classes.filter(c => c.isMarked).length

    return NextResponse.json({
      success: true,
      date,
      summary: {
        totalClasses: classes.length,
        markedClasses,
        notMarkedClasses: classes.length - markedClasses,
      },
      classes,
      students: stuRes.rows,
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
    await ensureStudentAttendanceTable()
    const body = await req.json()
    const { institutionId, teacherName } = await resolveInstitutionId(req, body.institutionId)

    const date = String(body.date || new Date().toISOString().split('T')[0]).trim()
    const resolvedCS = await resolveClassAndSection(institutionId, {
      classId: body.classId,
      sectionId: body.sectionId,
      className: body.className,
      sectionName: body.sectionName,
    })
    const className = resolvedCS.className
    const sectionName = resolvedCS.sectionName || 'A'
    const markedBy = String(body.markedBy || teacherName || 'Teacher').trim()
    const records = Array.isArray(body.records) ? body.records : []

    if (!institutionId || !className || records.length === 0) {
      return NextResponse.json(
        { success: false, error: 'institutionId, classId (or className), and non-empty records array are required' },
        { status: 400 }
      )
    }

    for (const rec of records) {
      if (!rec.studentId) continue
      await pool.query(
        `INSERT INTO institute_student_attendance (
          institution_id, student_id, class_name, section_name, attendance_date, status, remark, marked_by
        ) VALUES ($1, $2, $3, $4, $5::date, $6, $7, $8)
        ON CONFLICT (institution_id, student_id, attendance_date)
        DO UPDATE SET
          status = EXCLUDED.status,
          remark = EXCLUDED.remark,
          marked_by = EXCLUDED.marked_by,
          updated_at = NOW()`,
        [
          institutionId,
          rec.studentId,
          className,
          sectionName,
          date,
          String(rec.status || 'Present'),
          String(rec.remark || ''),
          markedBy,
        ]
      )
    }

    return NextResponse.json({
      success: true,
      message: `Attendance marked for ${records.length} student(s)`,
      date,
      classId: resolvedCS.classId || null,
      sectionId: resolvedCS.sectionId || null,
      className,
      sectionName,
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
