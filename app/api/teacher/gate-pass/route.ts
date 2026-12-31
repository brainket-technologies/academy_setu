import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'
import { resolveClassAndSection } from '@/lib/class-section-resolver'

async function ensureGatePassColumns() {
  await pool.query(`
    ALTER TABLE institute_gate_passes ADD COLUMN IF NOT EXISTS pass_type VARCHAR(50) DEFAULT 'one-time';
    ALTER TABLE institute_gate_passes ADD COLUMN IF NOT EXISTS user_type VARCHAR(50) DEFAULT 'Student';
    ALTER TABLE institute_gate_passes ADD COLUMN IF NOT EXISTS visitor_name VARCHAR(255);
    ALTER TABLE institute_gate_passes ADD COLUMN IF NOT EXISTS contact VARCHAR(50);
    ALTER TABLE institute_gate_passes ADD COLUMN IF NOT EXISTS purpose TEXT;
    ALTER TABLE institute_gate_passes ADD COLUMN IF NOT EXISTS to_meet VARCHAR(255);
    ALTER TABLE institute_gate_passes ADD COLUMN IF NOT EXISTS student_name VARCHAR(255);
    ALTER TABLE institute_gate_passes ADD COLUMN IF NOT EXISTS class_name VARCHAR(100);
    ALTER TABLE institute_gate_passes ADD COLUMN IF NOT EXISTS section_name VARCHAR(50);
    ALTER TABLE institute_gate_passes ADD COLUMN IF NOT EXISTS roll_no VARCHAR(100);
    ALTER TABLE institute_gate_passes ADD COLUMN IF NOT EXISTS parent_name VARCHAR(255);
    ALTER TABLE institute_gate_passes ADD COLUMN IF NOT EXISTS parents_mobile VARCHAR(50);
    ALTER TABLE institute_gate_passes ADD COLUMN IF NOT EXISTS receiver_name VARCHAR(255);
    ALTER TABLE institute_gate_passes ADD COLUMN IF NOT EXISTS receiver_mobile VARCHAR(50);
    ALTER TABLE institute_gate_passes ADD COLUMN IF NOT EXISTS receiver_relation VARCHAR(100);
    ALTER TABLE institute_gate_passes ADD COLUMN IF NOT EXISTS aadhar_no VARCHAR(50);
    ALTER TABLE institute_gate_passes ADD COLUMN IF NOT EXISTS aadhar_front_url TEXT;
    ALTER TABLE institute_gate_passes ADD COLUMN IF NOT EXISTS aadhar_back_url TEXT;
    ALTER TABLE institute_gate_passes ADD COLUMN IF NOT EXISTS valid_from VARCHAR(50);
    ALTER TABLE institute_gate_passes ADD COLUMN IF NOT EXISTS valid_to VARCHAR(50);
    ALTER TABLE institute_gate_passes ADD COLUMN IF NOT EXISTS vehicle_no VARCHAR(50);
    ALTER TABLE institute_gate_passes ADD COLUMN IF NOT EXISTS entry_gate VARCHAR(100);
    ALTER TABLE institute_gate_passes ADD COLUMN IF NOT EXISTS exit_gate VARCHAR(100);
    ALTER TABLE institute_gate_passes ADD COLUMN IF NOT EXISTS reason TEXT;
    ALTER TABLE institute_gate_passes ADD COLUMN IF NOT EXISTS remarks TEXT;
    ALTER TABLE institute_gate_passes ADD COLUMN IF NOT EXISTS visit_date VARCHAR(50);
    ALTER TABLE institute_gate_passes ADD COLUMN IF NOT EXISTS visit_time VARCHAR(50);
    ALTER TABLE institute_gate_passes ADD COLUMN IF NOT EXISTS photo_url TEXT;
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

export async function GET(req: NextRequest) {
  try {
    await ensureGatePassColumns()
    const institutionId = await resolveInstitutionId(req)

    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId is required (or pass Teacher Bearer token)' },
        { status: 400 }
      )
    }

    const passType = (req.nextUrl.searchParams.get('passType') || req.nextUrl.searchParams.get('passCategory') || '').trim()
    const userType = (req.nextUrl.searchParams.get('userType') || req.nextUrl.searchParams.get('visitorType') || '').trim()
    const search = (req.nextUrl.searchParams.get('search') || '').trim()
    const fromDate = (req.nextUrl.searchParams.get('fromDate') || '').trim()
    const toDate = (req.nextUrl.searchParams.get('toDate') || '').trim()

    const params: any[] = [institutionId]
    const conditions: string[] = ['institution_id = $1']

    if (passType) {
      const norm = passType === 'one_time' ? 'one-time' : passType
      params.push(norm)
      conditions.push(`LOWER(COALESCE(pass_type, 'one-time')) = LOWER($${params.length})`)
    }
    if (userType && userType.toLowerCase() !== 'all') {
      const norm = userType === 'student_relative' ? 'Student' : userType === 'visitor' ? 'Visitor' : userType
      params.push(norm)
      conditions.push(`LOWER(COALESCE(user_type, 'Student')) = LOWER($${params.length})`)
    }
    if (search) {
      params.push(`%${search}%`)
      const idx = params.length
      conditions.push(
        `(COALESCE(student_name, '') ILIKE $${idx} OR COALESCE(visitor_name, '') ILIKE $${idx} OR COALESCE(receiver_name, '') ILIKE $${idx} OR COALESCE(contact, '') ILIKE $${idx})`
      )
    }
    if (fromDate) {
      params.push(fromDate)
      conditions.push(`DATE(COALESCE(check_in, created_at)) >= $${params.length}::date`)
    }
    if (toDate) {
      params.push(toDate)
      conditions.push(`DATE(COALESCE(check_in, created_at)) <= $${params.length}::date`)
    }

    const res = await pool.query(
      `SELECT
        id,
        institution_id as "institutionId",
        COALESCE(pass_type, 'one-time') as "passType",
        COALESCE(user_type, 'Student') as "userType",
        visitor_name as "visitorName",
        contact,
        purpose,
        to_meet as "toMeet",
        student_name as "studentName",
        class_name as "className",
        section_name as "sectionName",
        roll_no as "rollNo",
        parent_name as "parentName",
        parents_mobile as "parentsMobile",
        receiver_name as "receiverName",
        receiver_mobile as "receiverMobile",
        receiver_relation as "receiverRelation",
        aadhar_no as "aadharNo",
        aadhar_front_url as "aadharFrontUrl",
        aadhar_back_url as "aadharBackUrl",
        valid_from as "validFrom",
        valid_to as "validTo",
        vehicle_no as "vehicleNo",
        entry_gate as "entryGate",
        exit_gate as "exitGate",
        reason,
        remarks,
        visit_date as "visitDate",
        visit_time as "visitTime",
        photo_url as "photoUrl",
        status,
        check_in as "checkIn"
       FROM institute_gate_passes
       WHERE ${conditions.join(' AND ')}
       ORDER BY COALESCE(check_in, created_at) DESC`,
      params
    )

    const all = res.rows
    const todayStr = new Date().toISOString().split('T')[0]
    const todayPasses = all.filter(r => r.checkIn && new Date(r.checkIn).toISOString().split('T')[0] === todayStr).length
    const studentPasses = all.filter(r => String(r.userType).toLowerCase() === 'student').length
    const visitorPasses = all.filter(r => String(r.userType).toLowerCase() === 'visitor').length

    return NextResponse.json({
      success: true,
      summary: {
        totalPasses: all.length,
        todayPasses,
        studentPasses,
        visitorPasses,
      },
      count: all.length,
      data: all,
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
    await ensureGatePassColumns()
    const body = await req.json()
    const institutionId = await resolveInstitutionId(req, body.institutionId)

    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId is required (or pass Teacher Bearer token)' },
        { status: 400 }
      )
    }

    const rawPassType = body.passType || body.passCategory || 'one-time'
    const passType = rawPassType === 'permanent' ? 'permanent' : 'one-time'
    const rawUserType = body.userType || body.visitorType || 'Student'
    const isStudent = rawUserType === 'Student' || rawUserType === 'student_relative'
    const userType = isStudent ? 'Student' : 'Visitor'

    const resolvedCS = await resolveClassAndSection(institutionId, {
      classId: body.classId,
      sectionId: body.sectionId,
      className: body.className,
      sectionName: body.sectionName,
    })

    let resolvedStudentName = String(body.studentName || '').trim()
    let resolvedRollNo = String(body.rollNo || '')
    if (isStudent && body.studentId && !resolvedStudentName) {
      const stRes = await pool.query(
        `SELECT COALESCE(name, '') as name, COALESCE(roll_no::text, '') as "rollNo" FROM institute_students WHERE id::text = $1 LIMIT 1`,
        [String(body.studentId)]
      ).catch(() => ({ rows: [] as any[] }))
      if (stRes.rows.length > 0) {
        resolvedStudentName = stRes.rows[0].name || ''
        if (!resolvedRollNo) resolvedRollNo = stRes.rows[0].rollNo || ''
      }
    }

    const visitorName = isStudent
      ? resolvedStudentName
      : String(body.visitorName || body.receiverName || '').trim()
    const contact = isStudent
      ? String(body.parentsMobile || body.receiverMobile || '').trim()
      : String(body.visitorMobile || body.mobileNo || body.receiverMobile || '').trim()

    if (!visitorName) {
      return NextResponse.json(
        { success: false, error: isStudent ? 'studentId or studentName is required' : 'visitorName is required' },
        { status: 400 }
      )
    }

    const res = await pool.query(
      `INSERT INTO institute_gate_passes (
        institution_id, pass_type, user_type,
        visitor_name, contact, purpose, to_meet,
        student_name, class_name, section_name, roll_no, parent_name, parents_mobile,
        receiver_name, receiver_mobile, receiver_relation,
        aadhar_no, aadhar_front_url, aadhar_back_url,
        valid_from, valid_to,
        vehicle_no, entry_gate, exit_gate, reason, remarks,
        visit_date, visit_time, photo_url,
        status, check_in
      ) VALUES (
        $1, $2, $3,
        $4, $5, $6, $7,
        $8, $9, $10, $11, $12, $13,
        $14, $15, $16,
        $17, $18, $19,
        $20, $21,
        $22, $23, $24, $25, $26,
        $27, $28, $29,
        'Active', NOW()
      )
      RETURNING
        id,
        institution_id as "institutionId",
        pass_type as "passType",
        user_type as "userType",
        visitor_name as "visitorName",
        student_name as "studentName",
        class_name as "className",
        section_name as "sectionName",
        roll_no as "rollNo",
        parent_name as "parentName",
        parents_mobile as "parentsMobile",
        receiver_name as "receiverName",
        receiver_mobile as "receiverMobile",
        receiver_relation as "receiverRelation",
        aadhar_no as "aadharNo",
        aadhar_front_url as "aadharFrontUrl",
        aadhar_back_url as "aadharBackUrl",
        valid_from as "validFrom",
        valid_to as "validTo",
        vehicle_no as "vehicleNo",
        entry_gate as "entryGate",
        exit_gate as "exitGate",
        reason,
        remarks,
        visit_date as "visitDate",
        visit_time as "visitTime",
        photo_url as "photoUrl",
        status`,
      [
        institutionId,
        passType,
        userType,
        visitorName,
        contact,
        body.reason || body.purpose || '',
        isStudent ? (body.receiverName || '') : '',
        resolvedStudentName || null,
        resolvedCS.className || null,
        resolvedCS.sectionName || null,
        resolvedRollNo || null,
        body.parentName || null,
        body.parentsMobile || null,
        body.receiverName || (isStudent ? null : visitorName),
        body.receiverMobile || (isStudent ? null : contact),
        body.receiverRelation || body.relation || null,
        body.aadharNo || null,
        body.aadharFrontUrl || null,
        body.aadharBackUrl || null,
        body.validFrom || null,
        body.validTo || body.validUntil || null,
        body.vehicleNo || null,
        body.entryGate || 'Gate 1',
        body.exitGate || null,
        body.reason || body.purpose || null,
        body.remarks || null,
        body.visitDate || null,
        body.visitTime || null,
        body.photoUrl || body.receiverPhotoUrl || body.visitorPhotoUrl || null,
      ]
    )

    return NextResponse.json(
      {
        success: true,
        message: 'Gate pass created successfully',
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
