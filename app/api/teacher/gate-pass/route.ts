import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'

async function ensureGatePassTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS institute_gate_passes (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id VARCHAR(255) NOT NULL,
      pass_code VARCHAR(50) NOT NULL,
      pass_category VARCHAR(30) NOT NULL DEFAULT 'one_time',
      visitor_type VARCHAR(30) NOT NULL DEFAULT 'student_relative',
      student_id UUID,
      student_name VARCHAR(255),
      roll_no VARCHAR(50),
      class_name VARCHAR(100),
      section_name VARCHAR(50),
      parents_mobile VARCHAR(30),
      receiver_name VARCHAR(255) NOT NULL,
      receiver_mobile VARCHAR(30) NOT NULL,
      relation VARCHAR(100),
      vehicle_no VARCHAR(50),
      entry_gate VARCHAR(100) DEFAULT 'Entry Gate - 1',
      exit_gate VARCHAR(100),
      purpose TEXT,
      photo_url TEXT,
      otp_verified BOOLEAN DEFAULT FALSE,
      status VARCHAR(30) DEFAULT 'Active',
      valid_from TIMESTAMPTZ DEFAULT NOW(),
      valid_until TIMESTAMPTZ,
      created_by UUID,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_gate_passes_inst ON institute_gate_passes(institution_id);
  `)
}

async function resolveInstitutionId(req: NextRequest, bodyInstId?: string): Promise<{ institutionId: string; teacherId: string | null }> {
  const authHeader = req.headers.get('authorization') || ''
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  const token = bearer || req.cookies.get('teacher_session')?.value || ''

  let teacherId: string | null = null
  let institutionId = bodyInstId || req.nextUrl.searchParams.get('institutionId') || ''

  if (token) {
    const payload = await decrypt(token)
    if (payload?.userId) {
      teacherId = payload.userId
      if (!institutionId) {
        const tRes = await pool.query(
          `SELECT institution_id FROM institute_teachers WHERE id = $1 LIMIT 1`,
          [payload.userId]
        )
        if (tRes.rows.length > 0) {
          institutionId = tRes.rows[0].institution_id
        }
      }
    }
  }

  return { institutionId, teacherId }
}

export async function GET(req: NextRequest) {
  try {
    await ensureGatePassTable()
    const { institutionId } = await resolveInstitutionId(req)

    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId is required (or pass Teacher Bearer token)' },
        { status: 400 }
      )
    }

    const passCategory = req.nextUrl.searchParams.get('passCategory') || ''
    const visitorType = req.nextUrl.searchParams.get('visitorType') || ''
    const search = (req.nextUrl.searchParams.get('search') || '').trim()
    const date = (req.nextUrl.searchParams.get('date') || '').trim()

    const params: any[] = [institutionId]
    const conditions: string[] = ['institution_id = $1']

    if (passCategory) {
      params.push(passCategory)
      conditions.push(`pass_category = $${params.length}`)
    }
    if (visitorType) {
      params.push(visitorType)
      conditions.push(`visitor_type = $${params.length}`)
    }
    if (search) {
      params.push(`%${search}%`)
      const idx = params.length
      conditions.push(
        `(COALESCE(student_name, '') ILIKE $${idx} OR receiver_name ILIKE $${idx} OR pass_code ILIKE $${idx} OR receiver_mobile ILIKE $${idx})`
      )
    }
    if (date) {
      params.push(date)
      conditions.push(`DATE(created_at) = $${params.length}::date`)
    }

    const res = await pool.query(
      `SELECT
        id,
        institution_id as "institutionId",
        pass_code as "passCode",
        pass_category as "passCategory",
        visitor_type as "visitorType",
        student_id as "studentId",
        student_name as "studentName",
        roll_no as "rollNo",
        class_name as "className",
        section_name as "sectionName",
        parents_mobile as "parentsMobile",
        receiver_name as "receiverName",
        receiver_mobile as "receiverMobile",
        relation,
        vehicle_no as "vehicleNo",
        entry_gate as "entryGate",
        exit_gate as "exitGate",
        purpose,
        photo_url as "photoUrl",
        otp_verified as "otpVerified",
        status,
        valid_from as "validFrom",
        valid_until as "validUntil",
        created_at as "createdAt"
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

export async function POST(req: NextRequest) {
  try {
    await ensureGatePassTable()
    const body = await req.json()
    const { institutionId, teacherId } = await resolveInstitutionId(req, body.institutionId)

    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId is required (or pass Teacher Bearer token)' },
        { status: 400 }
      )
    }

    const passCategory = body.passCategory === 'permanent' ? 'permanent' : 'one_time'
    const visitorType = body.visitorType === 'visitor' ? 'visitor' : 'student_relative'
    const receiverName = String(body.receiverName || '').trim()
    const receiverMobile = String(body.receiverMobile || '').trim()

    if (!receiverName || !receiverMobile) {
      return NextResponse.json(
        { success: false, error: 'receiverName and receiverMobile are required' },
        { status: 400 }
      )
    }

    if (visitorType === 'student_relative' && !body.studentName && !body.studentId) {
      return NextResponse.json(
        { success: false, error: 'studentId or studentName is required for student_relative pass' },
        { status: 400 }
      )
    }

    const passCode = `GP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`

    const res = await pool.query(
      `INSERT INTO institute_gate_passes (
        institution_id, pass_code, pass_category, visitor_type,
        student_id, student_name, roll_no, class_name, section_name,
        parents_mobile, receiver_name, receiver_mobile, relation,
        vehicle_no, entry_gate, exit_gate, purpose, photo_url,
        otp_verified, status, valid_from, valid_until, created_by
      ) VALUES (
        $1, $2, $3, $4,
        $5, $6, $7, $8, $9,
        $10, $11, $12, $13,
        $14, $15, $16, $17, $18,
        $19, 'Active', COALESCE($20::timestamptz, NOW()), $21::timestamptz, $22
      )
      RETURNING
        id,
        institution_id as "institutionId",
        pass_code as "passCode",
        pass_category as "passCategory",
        visitor_type as "visitorType",
        student_id as "studentId",
        student_name as "studentName",
        roll_no as "rollNo",
        class_name as "className",
        section_name as "sectionName",
        parents_mobile as "parentsMobile",
        receiver_name as "receiverName",
        receiver_mobile as "receiverMobile",
        relation,
        vehicle_no as "vehicleNo",
        entry_gate as "entryGate",
        exit_gate as "exitGate",
        purpose,
        photo_url as "photoUrl",
        otp_verified as "otpVerified",
        status,
        created_at as "createdAt"`,
      [
        institutionId,
        passCode,
        passCategory,
        visitorType,
        body.studentId || null,
        body.studentName || null,
        body.rollNo ? String(body.rollNo) : null,
        body.className || null,
        body.sectionName || null,
        body.parentsMobile || null,
        receiverName,
        receiverMobile,
        body.relation || null,
        body.vehicleNo || null,
        body.entryGate || 'Entry Gate - 1',
        body.exitGate || null,
        body.purpose || null,
        body.photoUrl || null,
        Boolean(body.otpVerified),
        body.validFrom || null,
        body.validUntil || null,
        teacherId,
      ]
    )

    return NextResponse.json({
      success: true,
      message: 'Gate pass created successfully',
      data: res.rows[0],
    }, { status: 201 })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
