import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'
import { resolveClassAndSection } from '@/lib/class-section-resolver'

async function ensureAttendanceColumns() {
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
    ALTER TABLE institute_student_attendance ADD COLUMN IF NOT EXISTS class_id VARCHAR(255) DEFAULT '';
    ALTER TABLE institute_student_attendance ADD COLUMN IF NOT EXISTS section_id VARCHAR(255) DEFAULT '';
    ALTER TABLE institute_student_attendance ADD COLUMN IF NOT EXISTS teacher_id VARCHAR(255) DEFAULT '';
  `)
}

async function resolveTeacherAuth(req: NextRequest, body: any) {
  let institutionId = String(body.institutionId || req.nextUrl.searchParams.get('institutionId') || '').trim()
  let teacherId = String(body.teacherId || '').trim()
  let teacherName = String(body.markedBy || '').trim()

  const authHeader = req.headers.get('authorization') || ''
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  const token = bearer || req.cookies.get('teacher_session')?.value || ''
  if (token) {
    const payload = await decrypt(token)
    if (payload?.userId) {
      if (!teacherId) teacherId = String(payload.userId)
      if (!teacherName) teacherName = String(payload.name || '')
    }
  }

  if (teacherId) {
    const tRes = await pool.query(
      `SELECT institution_id, COALESCE(name, '') AS name FROM institute_teachers WHERE id::text = $1 LIMIT 1`,
      [teacherId]
    ).catch(() => ({ rows: [] as any[] }))
    if (tRes.rows.length > 0) {
      if (!institutionId) institutionId = tRes.rows[0].institution_id
      if (!teacherName) teacherName = tRes.rows[0].name || ''
    }
  }

  return { institutionId, teacherId, teacherName: teacherName || 'Manual' }
}

function normalizeAttendanceStatus(raw: unknown): 'Present' | 'Absent' | 'Leave' {
  const v = String(raw || '').trim().toLowerCase()
  if (v === 'a' || v === 'absent') return 'Absent'
  if (v === 'l' || v === 'leave') return 'Leave'
  return 'Present'
}

export async function POST(req: NextRequest) {
  try {
    await ensureAttendanceColumns()
    const body = await req.json()
    const { institutionId, teacherId, teacherName } = await resolveTeacherAuth(req, body)

    const date = String(body.date || new Date().toISOString().split('T')[0]).trim()
    const records = Array.isArray(body.records) ? body.records : []

    if (!institutionId || (!body.classId && !body.className) || records.length === 0) {
      return NextResponse.json(
        { success: false, error: 'institutionId, classId, and non-empty records[] (with studentId and status) are required' },
        { status: 400 }
      )
    }

    const resolvedCS = await resolveClassAndSection(institutionId, {
      classId: body.classId,
      sectionId: body.sectionId,
      className: body.className,
      sectionName: body.sectionName,
    })

    if (!resolvedCS.className) {
      return NextResponse.json(
        { success: false, error: 'Invalid classId' },
        { status: 400 }
      )
    }

    let presentCount = 0
    let absentCount = 0
    let leaveCount = 0
    let submittedCount = 0

    for (const rec of records) {
      const studentId = String(rec?.studentId || rec?.id || '').trim()
      if (!studentId) continue

      const status = normalizeAttendanceStatus(rec.status)
      if (status === 'Present') presentCount += 1
      else if (status === 'Absent') absentCount += 1
      else if (status === 'Leave') leaveCount += 1

      await pool.query(
        `INSERT INTO institute_student_attendance (
           institution_id, student_id, class_id, section_id, teacher_id,
           class_name, section_name, attendance_date, status, remark, marked_by
         ) VALUES (
           $1, $2::uuid, $3, $4, $5,
           $6, $7, $8::date, $9, $10, $11
         )
         ON CONFLICT (institution_id, student_id, attendance_date)
         DO UPDATE SET
           class_id = EXCLUDED.class_id,
           section_id = EXCLUDED.section_id,
           teacher_id = EXCLUDED.teacher_id,
           class_name = EXCLUDED.class_name,
           section_name = EXCLUDED.section_name,
           status = EXCLUDED.status,
           remark = EXCLUDED.remark,
           marked_by = EXCLUDED.marked_by,
           updated_at = NOW()`,
        [
          institutionId,
          studentId,
          resolvedCS.classId || '',
          resolvedCS.sectionId || '',
          teacherId,
          resolvedCS.className,
          resolvedCS.sectionName || 'A',
          date,
          status,
          String(rec.remark || '').trim(),
          teacherName,
        ]
      )
      submittedCount += 1
    }

    return NextResponse.json({
      success: true,
      message: `Manual attendance submitted for ${submittedCount} student(s)`,
      date,
      classId: resolvedCS.classId || null,
      sectionId: resolvedCS.sectionId || null,
      className: resolvedCS.className,
      sectionName: resolvedCS.sectionName || 'A',
      markedBy: teacherName,
      summary: {
        totalSubmitted: submittedCount,
        presentCount,
        absentCount,
        leaveCount,
      },
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
