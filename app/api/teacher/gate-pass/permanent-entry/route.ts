import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'
import { resolveClassAndSection } from '@/lib/class-section-resolver'

async function ensurePermanentEntryColumns() {
  await pool.query(`
    ALTER TABLE institute_gate_passes ADD COLUMN IF NOT EXISTS live_check_photo_url TEXT;
    ALTER TABLE institute_gate_passes ADD COLUMN IF NOT EXISTS face_verified BOOLEAN DEFAULT FALSE;
    ALTER TABLE institute_gate_passes ADD COLUMN IF NOT EXISTS parent_pass_id UUID;
  `).catch(() => {})
}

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

// GET: Fetch registered permanent receivers for a student/class (for Receiver dropdown & registered photo)
export async function GET(req: NextRequest) {
  try {
    await ensurePermanentEntryColumns()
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
    const studentName = (req.nextUrl.searchParams.get('studentName') || '').trim()
    const rollNo = (req.nextUrl.searchParams.get('rollNo') || '').trim()

    const params: any[] = [institutionId]
    const conditions: string[] = [
      `institution_id::text = $1`,
      `LOWER(COALESCE(pass_type, '')) = 'permanent'`,
    ]

    if (className && className.toLowerCase() !== 'all classes') {
      params.push(className)
      conditions.push(`LOWER(COALESCE(class_name, '')) = LOWER($${params.length})`)
    }
    if (sectionName && sectionName.toLowerCase() !== 'all sections') {
      params.push(sectionName)
      conditions.push(`LOWER(COALESCE(section_name, '')) = LOWER($${params.length})`)
    }
    if (studentName) {
      params.push(studentName)
      conditions.push(`LOWER(COALESCE(student_name, '')) = LOWER($${params.length})`)
    }
    if (rollNo) {
      params.push(rollNo)
      conditions.push(`COALESCE(roll_no::text, '') = $${params.length}`)
    }

    const res = await pool.query(
      `SELECT
        id,
        user_type as "userType",
        student_name as "studentName",
        class_name as "className",
        section_name as "sectionName",
        roll_no as "rollNo",
        receiver_name as "receiverName",
        receiver_mobile as "receiverMobile",
        receiver_relation as "receiverRelation",
        photo_url as "photoUrl",
        aadhar_no as "aadharNo",
        valid_from as "validFrom",
        valid_to as "validTo",
        status
       FROM institute_gate_passes
       WHERE ${conditions.join(' AND ')}
       ORDER BY created_at DESC`,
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

// POST: Record a Permanent Visitor / Relative Entry with live check photo & verification
export async function POST(req: NextRequest) {
  try {
    await ensurePermanentEntryColumns()
    const body = await req.json()
    const institutionId = await resolveInstitutionId(req, body.institutionId)

    if (!institutionId || !body.receiverName) {
      return NextResponse.json(
        { success: false, error: 'institutionId and receiverName are required' },
        { status: 400 }
      )
    }

    const userType = body.userType === 'Visitor' ? 'Visitor' : 'Student'
    const visitorName = userType === 'Student'
      ? String(body.studentName || body.receiverName).trim()
      : String(body.receiverName || body.visitorName).trim()

    const res = await pool.query(
      `INSERT INTO institute_gate_passes (
        institution_id, pass_type, user_type,
        visitor_name, contact, purpose, to_meet,
        student_name, class_name, section_name, roll_no,
        receiver_name, receiver_mobile, receiver_relation,
        photo_url, live_check_photo_url, face_verified, parent_pass_id,
        vehicle_no, visit_date, visit_time, entry_gate, exit_gate,
        reason, remarks, status, check_in
      ) VALUES (
        $1, 'permanent', $2,
        $3, $4, $5, $6,
        $7, $8, $9, $10,
        $11, $12, $13,
        $14, $15, $16, $17,
        $18, $19, $20, $21, $22,
        $23, $24, 'Active', NOW()
      )
      RETURNING
        id,
        institution_id as "institutionId",
        pass_type as "passType",
        user_type as "userType",
        student_name as "studentName",
        class_name as "className",
        section_name as "sectionName",
        roll_no as "rollNo",
        receiver_name as "receiverName",
        receiver_mobile as "receiverMobile",
        receiver_relation as "receiverRelation",
        photo_url as "photoUrl",
        live_check_photo_url as "liveCheckPhotoUrl",
        face_verified as "faceVerified",
        visit_date as "visitDate",
        visit_time as "visitTime",
        entry_gate as "entryGate",
        exit_gate as "exitGate",
        vehicle_no as "vehicleNo",
        reason,
        remarks,
        status`,
      [
        institutionId,
        userType,
        visitorName,
        String(body.receiverMobile || ''),
        String(body.reason || ''),
        String(body.receiverName || ''),
        body.studentName || null,
        body.className || null,
        body.sectionName || null,
        body.rollNo ? String(body.rollNo) : null,
        String(body.receiverName || '').trim(),
        String(body.receiverMobile || ''),
        String(body.receiverRelation || body.relation || ''),
        body.photoUrl || null,
        body.liveCheckPhotoUrl || null,
        Boolean(body.faceVerified),
        body.parentPassId || null,
        body.vehicleNo || null,
        body.visitDate || null,
        body.visitTime || null,
        body.entryGate || 'Entry Gate - 1',
        body.exitGate || null,
        body.reason || null,
        body.remarks || null,
      ]
    )

    return NextResponse.json(
      {
        success: true,
        message: 'Permanent visitor entry recorded successfully',
        data: res.rows[0],
      },
      { status: 201 }
    )
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
