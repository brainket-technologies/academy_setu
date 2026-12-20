import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'
import { ensureComplaintsTable } from '@/lib/complaints-db'

async function resolveInstitutionId(req: NextRequest, bodyInstId?: string): Promise<string> {
  if (bodyInstId) return bodyInstId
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

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureComplaintsTable()
    const { id } = await context.params
    const institutionId = await resolveInstitutionId(req)

    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId is required (or pass Teacher Bearer token)' },
        { status: 400 }
      )
    }

    const res = await pool.query(
      `SELECT
        id,
        institution_id as "institutionId",
        complaint_code as "complaintCode",
        complaint_about as "complaintAbout",
        class_name as "className",
        section_name as "sectionName",
        student_id as "studentId",
        student_name as "studentName",
        roll_no as "rollNo",
        department_role as "departmentRole",
        involved_person as "involvedPerson",
        subject,
        details,
        attachment_name as "attachmentName",
        attachment_url as "attachmentUrl",
        status,
        resolution_notes as "resolutionNotes",
        reported_by as "reportedBy",
        TO_CHAR(created_at, 'YYYY-MM-DD') as "createdDate",
        created_at as "createdAt",
        updated_at as "updatedAt"
       FROM institute_complaints
       WHERE id = $1 AND institution_id = $2
       LIMIT 1`,
      [id, institutionId]
    )

    if (res.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Complaint not found' },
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
    await ensureComplaintsTable()
    const { id } = await context.params
    const body = await req.json()
    const institutionId = await resolveInstitutionId(req, body.institutionId)

    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId is required (or pass Teacher Bearer token)' },
        { status: 400 }
      )
    }

    const res = await pool.query(
      `UPDATE institute_complaints
       SET
         status = COALESCE($1, status),
         resolution_notes = COALESCE($2, resolution_notes),
         updated_at = NOW()
       WHERE id = $3 AND institution_id = $4
       RETURNING
         id,
         complaint_code as "complaintCode",
         status,
         resolution_notes as "resolutionNotes",
         updated_at as "updatedAt"`,
      [
        body.status ?? null,
        body.resolutionNotes ?? null,
        id,
        institutionId,
      ]
    )

    if (res.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Complaint not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Complaint updated successfully',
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
    await ensureComplaintsTable()
    const { id } = await context.params
    const institutionId = await resolveInstitutionId(req)

    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId is required (or pass Teacher Bearer token)' },
        { status: 400 }
      )
    }

    const res = await pool.query(
      `DELETE FROM institute_complaints
       WHERE id = $1 AND institution_id = $2
       RETURNING id`,
      [id, institutionId]
    )

    if (res.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Complaint not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Complaint deleted successfully',
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
