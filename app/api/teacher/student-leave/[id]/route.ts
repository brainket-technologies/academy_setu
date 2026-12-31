import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'

async function resolveAuth(req: NextRequest, bodyInstId?: string) {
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
          `SELECT institution_id, name FROM institute_teachers WHERE id::text = $1 LIMIT 1`,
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

async function resolveTargetLeaveId(
  idParam: string,
  institutionId: string,
  leaveIdParam?: string,
  studentIdParam?: string
): Promise<string> {
  if (idParam && idParam !== 'leave-uuid') return idParam
  if (leaveIdParam) return leaveIdParam
  if (studentIdParam) {
    const res = await pool.query(
      `SELECT id::text as id
       FROM institute_leave_requests
       WHERE institution_id::text = $1
         AND staff_id::text = $2
         AND LOWER(COALESCE(user_type, '')) = 'student'
       ORDER BY created_at DESC
       LIMIT 1`,
      [institutionId, studentIdParam]
    )
    if (res.rows.length > 0) return res.rows[0].id
  }
  return idParam
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const { institutionId } = await resolveAuth(req)

    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId is required (or pass Teacher Bearer token)' },
        { status: 400 }
      )
    }

    const targetId = await resolveTargetLeaveId(
      id,
      institutionId,
      req.nextUrl.searchParams.get('leaveId')?.trim(),
      req.nextUrl.searchParams.get('studentId')?.trim()
    )

    const res = await pool.query(
      `SELECT
        l.id,
        l.institution_id as "institutionId",
        l.staff_id as "studentId",
        l.staff_name as "studentName",
        c.id::text as "classId",
        sec.id::text as "sectionId",
        COALESCE(l.class_name, '') as "className",
        COALESCE(l.section_name, '') as "sectionName",
        COALESCE(l.roll_no, '') as "rollNo",
        COALESCE(l.admission_no, '') as "admissionNo",
        l.leave_type as "leaveType",
        COALESCE(l.leave_abbr, '') as "leaveAbbr",
        TO_CHAR(l.apply_date, 'YYYY-MM-DD') as "applyDate",
        TO_CHAR(l.from_date, 'YYYY-MM-DD') as "fromDate",
        TO_CHAR(l.to_date, 'YYYY-MM-DD') as "toDate",
        COALESCE(l.duration, 1)::float as duration,
        l.approved_days::float as "approvedDays",
        COALESCE(l.reason, '') as reason,
        COALESCE(l.attachment_name, '') as "attachmentName",
        COALESCE(l.attachment_url, '') as "attachmentUrl",
        COALESCE(l.status, 'Pending') as status,
        COALESCE(l.approved_by, '') as "approvedBy",
        TO_CHAR(l.action_date, 'YYYY-MM-DD') as "actionDate",
        COALESCE(l.action_notes, '') as "actionNotes",
        l.created_at as "createdAt"
       FROM institute_leave_requests l
       LEFT JOIN institute_classes c
         ON c.institution_id = l.institution_id
        AND LOWER(TRIM(c.name)) = LOWER(TRIM(l.class_name))
       LEFT JOIN institute_sections sec
         ON sec.institution_id = l.institution_id
        AND sec.class_id = c.id
        AND LOWER(TRIM(sec.name)) = LOWER(TRIM(COALESCE(NULLIF(l.section_name, ''), 'A')))
       WHERE l.id::text = $1
         AND l.institution_id::text = $2
         AND LOWER(COALESCE(l.user_type, '')) = 'student'
       LIMIT 1`,
      [targetId, institutionId]
    )

    if (res.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Student leave application not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      data: res.rows[0],
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const body = await req.json()
    const { institutionId, teacherName } = await resolveAuth(req, body.institutionId)

    const status = String(body.status || '').trim()
    if (!institutionId || !['Approved', 'Rejected', 'Pending'].includes(status)) {
      return NextResponse.json(
        { success: false, error: 'institutionId and valid status (Approved | Rejected | Pending) are required' },
        { status: 400 }
      )
    }

    const targetId = await resolveTargetLeaveId(
      id,
      institutionId,
      body.leaveId ? String(body.leaveId).trim() : undefined,
      body.studentId ? String(body.studentId).trim() : undefined
    )

    const approvedDays =
      body.approvedDays !== undefined && body.approvedDays !== null && body.approvedDays !== ''
        ? Number(body.approvedDays)
        : null
    const actionNotes = String(body.actionNotes || body.remarks || '').trim()
    const approvedBy = String(body.approvedBy || teacherName || 'Teacher').trim()

    await pool.query(`ALTER TABLE institute_leave_requests ADD COLUMN IF NOT EXISTS approved_days NUMERIC(4,1);`)

    const res = await pool.query(
      `UPDATE institute_leave_requests
       SET
         status = $1,
         approved_days = COALESCE($2, duration),
         action_notes = $3,
         approved_by = $4,
         action_date = CURRENT_DATE,
         updated_at = NOW()
       WHERE id::text = $5
         AND institution_id::text = $6
         AND LOWER(COALESCE(user_type, '')) = 'student'
       RETURNING
         id,
         institution_id as "institutionId",
         staff_id as "studentId",
         staff_name as "studentName",
         class_name as "className",
         section_name as "sectionName",
         TO_CHAR(from_date, 'YYYY-MM-DD') as "fromDate",
         TO_CHAR(to_date, 'YYYY-MM-DD') as "toDate",
         duration::float as duration,
         approved_days::float as "approvedDays",
         status,
         approved_by as "approvedBy",
         TO_CHAR(action_date, 'YYYY-MM-DD') as "actionDate",
         action_notes as "actionNotes"`,
      [status, approvedDays, actionNotes, approvedBy, targetId, institutionId]
    )

    if (res.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Student leave application not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      message: `Student leave ${status.toLowerCase()} successfully`,
      data: res.rows[0],
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const { institutionId } = await resolveAuth(req)

    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId is required (or pass Teacher Bearer token)' },
        { status: 400 }
      )
    }

    const targetId = await resolveTargetLeaveId(
      id,
      institutionId,
      req.nextUrl.searchParams.get('leaveId')?.trim(),
      req.nextUrl.searchParams.get('studentId')?.trim()
    )

    const res = await pool.query(
      `DELETE FROM institute_leave_requests
       WHERE id::text = $1
         AND institution_id::text = $2
         AND LOWER(COALESCE(user_type, '')) = 'student'
       RETURNING id`,
      [targetId, institutionId]
    )

    if (res.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Student leave application not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Student leave application deleted',
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
