import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { buildFullAttachmentUrl, resolveStudentFromRequest } from '@/lib/student-homework'

function escapeXml(str?: string | null): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

/**
 * GET /api/student/id-card
 * Student Digital ID Card (JSON metadata + View/Download SVG image support via ?format=svg&download=1)
 */
export async function GET(req: NextRequest) {
  try {
    const resolved = await resolveStudentFromRequest(req)
    if (!resolved.student) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    const reqUrl = new URL(req.url)
    const origin = reqUrl.origin
    const format = (reqUrl.searchParams.get('format') || '').trim().toLowerCase()
    const isDownload = reqUrl.searchParams.get('download') === '1'

    const nowYear = new Date().getFullYear()
    const defaultSession = `${nowYear}-${String((nowYear + 1) % 100).padStart(2, '0')}`

    const [stRes, instRes] = await Promise.all([
      pool.query(
        `SELECT
           COALESCE(dob, '') AS dob,
           COALESCE(contact, '') AS contact,
           COALESCE(avatar, '') AS avatar,
           COALESCE(gender, '') AS gender,
           COALESCE(profile_details, '{}'::jsonb) AS profile_details
         FROM institute_students
         WHERE id::text = $1
         LIMIT 1`,
        [student.id]
      ),
      pool.query(
        `SELECT
           COALESCE(name, '') AS name,
           COALESCE(code, '') AS code,
           COALESCE(address, '') AS address,
           COALESCE(district, '') AS district,
           COALESCE(state, '') AS state,
           COALESCE(pincode, '') AS pincode,
           COALESCE(phone_no, mobile_no, '') AS phone,
           COALESCE(principal_name, '') AS principal_name
         FROM institutions
         WHERE id::text = $1
         LIMIT 1`,
        [student.institution_id]
      ),
    ])

    const st = stRes.rows[0] || {}
    const extra: Record<string, any> =
      st.profile_details && typeof st.profile_details === 'object' ? st.profile_details : {}
    const inst = instRes.rows[0] || {}

    const schoolName = inst.name || 'Academy Setu School'
    const schoolAddress = [inst.address, inst.district, inst.state, inst.pincode].filter(Boolean).join(', ')
    const session = extra.academicYear || defaultSession
    const validTill = `31 Mar ${nowYear + 1}`
    const cardNumber = `ID-${student.admission_no || student.id.slice(0, 8).toUpperCase()}`
    const viewUrl = `${origin}/api/student/id-card?studentId=${encodeURIComponent(student.id)}&format=svg`
    const downloadUrl = `${viewUrl}&download=1`

    const idCard = {
      id: student.id,
      studentId: student.id,
      institutionId: student.institution_id,
      classId: student.class_id,
      sectionId: student.section_id,
      cardNumber,
      session,
      validTill,
      studentName: student.name,
      rollNo: student.roll_no || '',
      admissionNo: student.admission_no || '',
      className: student.class_name || '',
      sectionName: student.section_name || '',
      gender: st.gender || '',
      dob: st.dob || '',
      bloodGroup: extra.bloodGroup || '',
      fatherName: extra.fatherName || '',
      contact: st.contact || '',
      address: extra.address || '',
      avatar: st.avatar ? buildFullAttachmentUrl(st.avatar, origin) : null,
      schoolName,
      schoolCode: inst.code || '',
      schoolAddress,
      schoolPhone: inst.phone || '',
      principalName: inst.principal_name || '',
      qrCodeData: JSON.stringify({
        studentId: student.id,
        admissionNo: student.admission_no || '',
        cardNumber,
        institutionId: student.institution_id,
      }),
      viewUrl,
      downloadUrl,
      shareText: `${schoolName} - Student ID Card\nName: ${student.name}\nClass: ${student.class_name} - ${student.section_name}\nRoll No: ${student.roll_no}\nAdmission No: ${student.admission_no}\nView ID Card: ${viewUrl}`,
    }

    if (format === 'svg') {
      const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="600" height="360" viewBox="0 0 600 360">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0f766e"/>
      <stop offset="100%" stop-color="#4f46e5"/>
    </linearGradient>
  </defs>
  <rect width="600" height="360" rx="20" fill="#ffffff" stroke="#e2e8f0" stroke-width="2"/>
  <rect width="600" height="96" rx="20" fill="url(#bg)"/>
  <rect y="76" width="600" height="20" fill="url(#bg)"/>
  <text x="28" y="42" font-family="Arial, sans-serif" font-size="22" font-weight="bold" fill="#ffffff">${escapeXml(schoolName)}</text>
  <text x="28" y="68" font-family="Arial, sans-serif" font-size="12" fill="#ccfbf1">${escapeXml(schoolAddress || inst.code || 'Student Identity Card')}</text>
  <rect x="468" y="24" width="108" height="28" rx="14" fill="#ffffff" fill-opacity="0.2"/>
  <text x="522" y="42" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="#ffffff">${escapeXml(session)}</text>
  <rect x="28" y="120" width="96" height="112" rx="12" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="2"/>
  <text x="76" y="182" text-anchor="middle" font-family="Arial, sans-serif" font-size="28" font-weight="bold" fill="#0f766e">${escapeXml(student.name.charAt(0).toUpperCase())}</text>
  <text x="148" y="142" font-family="Arial, sans-serif" font-size="22" font-weight="bold" fill="#0f172a">${escapeXml(student.name)}</text>
  <text x="148" y="168" font-family="Arial, sans-serif" font-size="14" fill="#0f766e" font-weight="bold">Class: ${escapeXml(student.class_name)} - ${escapeXml(student.section_name)}  |  Roll No: ${escapeXml(student.roll_no)}</text>
  <text x="148" y="196" font-family="Arial, sans-serif" font-size="13" fill="#475569">Admission No: ${escapeXml(student.admission_no)}</text>
  <text x="148" y="218" font-family="Arial, sans-serif" font-size="13" fill="#475569">DOB: ${escapeXml(st.dob || '-')}  |  Blood Group: ${escapeXml(extra.bloodGroup || '-')}</text>
  <text x="148" y="240" font-family="Arial, sans-serif" font-size="13" fill="#475569">Father: ${escapeXml(extra.fatherName || '-')}  |  Phone: ${escapeXml(st.contact || '-')}</text>
  <line x1="28" y1="268" x2="572" y2="268" stroke="#e2e8f0" stroke-width="1"/>
  <text x="28" y="296" font-family="Arial, sans-serif" font-size="12" fill="#64748b">ID Card No: ${escapeXml(cardNumber)}</text>
  <text x="28" y="318" font-family="Arial, sans-serif" font-size="12" fill="#64748b">Valid Till: ${escapeXml(validTill)}</text>
  <text x="572" y="318" text-anchor="end" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="#0f766e">Principal: ${escapeXml(inst.principal_name || 'Authorized Signatory')}</text>
</svg>`

      return new NextResponse(svg, {
        status: 200,
        headers: {
          'Content-Type': 'image/svg+xml; charset=utf-8',
          'Content-Disposition': `${isDownload ? 'attachment' : 'inline'}; filename="${cardNumber}.svg"`,
        },
      })
    }

    return NextResponse.json({
      success: true,
      student: {
        id: student.id,
        studentId: student.id,
        name: student.name,
        classId: student.class_id,
        sectionId: student.section_id,
        institutionId: student.institution_id,
      },
      data: idCard,
      idCard,
    })
  } catch (err: any) {
    console.error('GET /api/student/id-card error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to load student ID card' }, { status: 500 })
  }
}
