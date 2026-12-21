import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { decrypt } from '@/lib/session'

async function resolveTeacherId(req: NextRequest): Promise<string> {
  const qTeacherId = req.nextUrl.searchParams.get('teacherId')
  if (qTeacherId) return qTeacherId

  const authHeader = req.headers.get('authorization') || ''
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  const token = bearer || req.cookies.get('teacher_session')?.value || ''
  if (token) {
    const payload = await decrypt(token)
    if (payload?.userId) return payload.userId
  }
  return ''
}

export async function GET(req: NextRequest) {
  try {
    const teacherId = await resolveTeacherId(req)
    if (!teacherId) {
      return NextResponse.json(
        { success: false, error: 'Teacher Bearer token (or teacherId query param) is required' },
        { status: 401 }
      )
    }

    const tRes = await pool.query(
      `SELECT
        id,
        institution_id as "institutionId",
        username,
        name,
        contact,
        email,
        assigned_classes as "assignedClasses",
        status,
        TO_CHAR(joining_date, 'YYYY-MM-DD') as "joiningDate",
        avatar,
        details
       FROM institute_teachers
       WHERE id = $1
       LIMIT 1`,
      [teacherId]
    )

    if (tRes.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Teacher not found' },
        { status: 404 }
      )
    }

    const t = tRes.rows[0]
    const d = (t.details || {}) as Record<string, any>

    // Attendance summary
    const attRes = await pool.query(
      `SELECT status FROM institute_staff_attendance WHERE staff_id = $1`,
      [teacherId]
    ).catch(() => ({ rows: [] as any[] }))

    let present = 0
    let absent = 0
    let leave = 0
    let halfDay = 0
    for (const r of attRes.rows) {
      const st = String(r.status || '').toLowerCase()
      if (st === 'present') present += 1
      else if (st === 'absent') absent += 1
      else if (st === 'leave') leave += 1
      else if (st === 'half day' || st === 'half_day') halfDay += 1
    }
    const totalRecords = present + absent + leave + halfDay
    const attendancePercentage =
      totalRecords > 0 ? Number((((present + halfDay * 0.5) / totalRecords) * 100).toFixed(1)) : 100

    // Leave summary
    const leaveRes = await pool.query(
      `SELECT leave_type as "leaveType", COALESCE(duration, 1)::float as duration, status
       FROM institute_leave_requests
       WHERE institution_id = $1 AND staff_id = $2`,
      [t.institutionId, teacherId]
    ).catch(() => ({ rows: [] as any[] }))

    const usedByType: Record<string, number> = {}
    for (const l of leaveRes.rows) {
      if (String(l.status || '').toLowerCase() !== 'rejected') {
        const key = String(l.leaveType || '').toLowerCase()
        usedByType[key] = (usedByType[key] || 0) + Number(l.duration || 1)
      }
    }

    const clUsed = usedByType['casual leave'] || usedByType['cl'] || 0
    const mlUsed = usedByType['medical leave'] || usedByType['ml'] || 0
    const slUsed = usedByType['sick leave'] || usedByType['sl'] || 0

    return NextResponse.json({
      success: true,
      data: {
        id: t.id,
        institutionId: t.institutionId,
        name: t.name,
        idNo: d.employeeId || d.teacherCode || t.username || t.id,
        avatar: t.avatar || null,
        gender: d.gender || '',
        religion: d.religion || '',
        category: d.category || '',
        assignedClasses: t.assignedClasses || [],
        status: t.status,
        joiningDate: t.joiningDate,
        attendanceRecord: {
          percentage: attendancePercentage,
          totalPresent: present,
          present,
          absent,
          leave,
          halfDay,
          leaveQuota: {
            casualLeave: { remaining: Math.max(0, 12 - clUsed), allowed: 12 },
            medicalLeave: { remaining: Math.max(0, 12 - mlUsed), allowed: 12 },
            sickLeave: { remaining: Math.max(0, 12 - slUsed), allowed: 12 },
            totalRemaining: Math.max(0, 36 - (clUsed + mlUsed + slUsed)),
            totalAllowed: 36,
          },
        },
        personal: {
          basicInfo: {
            name: t.name,
            email: t.email || '',
            mobile: t.contact || '',
            gender: d.gender || '',
            dob: d.dob || '',
          },
          backgroundDetails: {
            nationality: d.nationality || 'Indian',
            religion: d.religion || '',
            category: d.category || '',
            biometricId: d.biometricId || '',
          },
          addressInfo: {
            address: d.address || d.presentAddress || '',
            city: d.city || '',
            state: d.state || '',
            pincode: d.pincode || '',
            country: d.country || 'India',
          },
        },
        documents: {
          experienceLetterUrl: d.experienceLetterUrl || '',
          profilePhotoUrl: t.avatar || d.profilePhotoUrl || '',
          items: Array.isArray(d.documents) ? d.documents : [],
        },
      },
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
