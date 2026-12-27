import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { resolveStudentFromRequest } from '@/lib/student-homework'
import { getSubjectMap, resolveSubjectByIdOrName } from '@/lib/class-section-resolver'

function escapeXml(str?: string | null): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

async function ensureStudentAdmitCardsTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS student_admit_cards (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id VARCHAR(255) NOT NULL,
      student_id VARCHAR(255) NOT NULL,
      session VARCHAR(30) NOT NULL DEFAULT '2026-27',
      exam_name VARCHAR(255) NOT NULL,
      admit_card_no VARCHAR(100) NOT NULL,
      exam_start_date VARCHAR(50) DEFAULT '',
      exam_end_date VARCHAR(50) DEFAULT '',
      exam_center VARCHAR(255) DEFAULT '',
      reporting_time VARCHAR(50) DEFAULT '08:30 AM',
      subjects JSONB NOT NULL DEFAULT '[]'::jsonb,
      status VARCHAR(30) DEFAULT 'Issued',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_sac_student_session ON student_admit_cards(institution_id, student_id, session);
  `)
}

async function seedDefaultAdmitCards(institutionId: string, studentId: string, session: string, admissionNo: string) {
  const existing = await pool.query(
    `SELECT COUNT(*)::int AS cnt FROM student_admit_cards WHERE institution_id = $1 AND student_id = $2 AND session = $3`,
    [institutionId, studentId, session]
  )
  if ((existing.rows[0]?.cnt ?? 0) > 0) return

  const baseNo = admissionNo || studentId.slice(0, 6).toUpperCase()
  const halfYearlySubjects = JSON.stringify([
    { subject: 'Mathematics', examDate: '2026-10-12', timing: '09:00 AM - 11:30 AM', roomNo: 'Room 101' },
    { subject: 'Science', examDate: '2026-10-14', timing: '09:00 AM - 11:30 AM', roomNo: 'Room 101' },
    { subject: 'English', examDate: '2026-10-16', timing: '09:00 AM - 11:30 AM', roomNo: 'Room 101' },
  ])
  const annualSubjects = JSON.stringify([
    { subject: 'Mathematics', examDate: '2027-03-08', timing: '09:00 AM - 12:00 PM', roomNo: 'Hall A' },
    { subject: 'Science', examDate: '2027-03-10', timing: '09:00 AM - 12:00 PM', roomNo: 'Hall A' },
    { subject: 'English', examDate: '2027-03-12', timing: '09:00 AM - 12:00 PM', roomNo: 'Hall A' },
    { subject: 'Hindi', examDate: '2027-03-15', timing: '09:00 AM - 12:00 PM', roomNo: 'Hall A' },
  ])

  await pool.query(
    `INSERT INTO student_admit_cards (
       institution_id, student_id, session, exam_name, admit_card_no,
       exam_start_date, exam_end_date, exam_center, reporting_time, subjects, status
     ) VALUES
     ($1, $2, $3, 'Half Yearly Exam 2026', $4, '2026-10-12', '2026-10-16', 'Main Campus Block A', '08:30 AM', $5::jsonb, 'Issued'),
     ($1, $2, $3, 'Annual Exam 2026', $6, '2027-03-08', '2027-03-15', 'Main Examination Hall', '08:30 AM', $7::jsonb, 'Issued')`,
    [
      institutionId,
      studentId,
      session,
      `ADM-HY-${baseNo}`,
      halfYearlySubjects,
      `ADM-AN-${baseNo}`,
      annualSubjects,
    ]
  )
}

/**
 * GET /api/student/admit-card
 * Student Admit Card (Session & Exam filters, View/Download SVG support via ?admitCardId=...&format=svg&download=1)
 */
export async function GET(req: NextRequest) {
  try {
    await ensureStudentAdmitCardsTable()

    const resolved = await resolveStudentFromRequest(req)
    if (!resolved.student) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    const reqUrl = new URL(req.url)
    const origin = reqUrl.origin
    const nowYear = new Date().getFullYear()
    const defaultSession = `${nowYear}-${String((nowYear + 1) % 100).padStart(2, '0')}`
    const session = reqUrl.searchParams.get('session')?.trim() || defaultSession
    const examParam = reqUrl.searchParams.get('exam')?.trim() || reqUrl.searchParams.get('examId')?.trim() || reqUrl.searchParams.get('examName')?.trim() || ''
    const subjectIdParam = reqUrl.searchParams.get('subjectId')?.trim() || ''
    const subjectParam = reqUrl.searchParams.get('subject')?.trim() || ''
    const admitCardId = reqUrl.searchParams.get('admitCardId')?.trim() || ''
    const format = (reqUrl.searchParams.get('format') || '').trim().toLowerCase()
    const isDownload = reqUrl.searchParams.get('download') === '1'

    await seedDefaultAdmitCards(student.institution_id, student.id, session, student.admission_no || '')

    const [cardsRes, instRes, subjectMap] = await Promise.all([
      pool.query(
        `SELECT *
         FROM student_admit_cards
         WHERE institution_id = $1 AND student_id = $2 AND session = $3
         ORDER BY created_at ASC`,
        [student.institution_id, student.id, session]
      ),
      pool.query(
        `SELECT COALESCE(name, '') AS name, COALESCE(address, '') AS address, COALESCE(principal_name, '') AS principal_name
         FROM institutions
         WHERE id::text = $1
         LIMIT 1`,
        [student.institution_id]
      ),
      getSubjectMap(student.institution_id),
    ])

    const resolvedSubject =
      subjectIdParam || subjectParam
        ? await resolveSubjectByIdOrName(student.institution_id, {
            subjectId: subjectIdParam || undefined,
            subject: subjectParam || undefined,
          })
        : null

    const inst = instRes.rows[0] || {}
    const schoolName = inst.name || 'Academy Setu School'

    const allCards = cardsRes.rows.map((r) => {
      const viewUrl = `${origin}/api/student/admit-card?studentId=${encodeURIComponent(student.id)}&session=${encodeURIComponent(session)}&admitCardId=${encodeURIComponent(r.id)}&format=svg`
      const downloadUrl = `${viewUrl}&download=1`
      const rawSubs = Array.isArray(r.subjects) ? r.subjects : []
      let subjects = rawSubs.map((s: any) => ({
        ...s,
        subjectId: subjectMap.get(String(s.subject || '').trim().toLowerCase())?.id || null,
      }))
      if (resolvedSubject?.subjectId) {
        subjects = subjects.filter((s: any) => s.subjectId === resolvedSubject.subjectId)
      } else if (subjectParam && subjectParam.toLowerCase() !== 'all') {
        subjects = subjects.filter((s: any) => String(s.subject || '').toLowerCase() === subjectParam.toLowerCase())
      }
      return {
        id: r.id,
        admitCardId: r.id,
        admitCardNo: r.admit_card_no,
        session: r.session,
        examName: r.exam_name,
        examStartDate: r.exam_start_date || '',
        examEndDate: r.exam_end_date || '',
        examCenter: r.exam_center || '',
        reportingTime: r.reporting_time || '08:30 AM',
        status: r.status || 'Issued',
        studentId: student.id,
        studentName: student.name,
        rollNo: student.roll_no || '',
        admissionNo: student.admission_no || '',
        classId: student.class_id,
        sectionId: student.section_id,
        className: student.class_name || '',
        sectionName: student.section_name || '',
        schoolName,
        subjects,
        viewUrl,
        downloadUrl,
        shareText: `${schoolName} - Admit Card (${r.exam_name})\nStudent: ${student.name}\nClass: ${student.class_name} - ${student.section_name} | Roll No: ${student.roll_no}\nView: ${viewUrl}`,
      }
    })

    if (format === 'svg') {
      const target = (admitCardId ? allCards.find((c) => c.id === admitCardId) : allCards[0]) || allCards[0]
      if (!target) {
        return NextResponse.json({ error: 'Admit card not found' }, { status: 404 })
      }
      const rowsSvg = target.subjects
        .slice(0, 5)
        .map(
          (s: any, idx: number) =>
            `<text x="36" y="${235 + idx * 24}" font-family="Arial, sans-serif" font-size="12" fill="#334155">${escapeXml(s.subject)} — ${escapeXml(s.examDate)} (${escapeXml(s.timing)}) [${escapeXml(s.roomNo)}]</text>`
        )
        .join('\n')

      const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400">
  <rect width="600" height="400" rx="16" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>
  <rect width="600" height="84" rx="16" fill="#0f766e"/>
  <rect y="64" width="600" height="20" fill="#0f766e"/>
  <text x="28" y="38" font-family="Arial, sans-serif" font-size="20" font-weight="bold" fill="#ffffff">${escapeXml(schoolName)}</text>
  <text x="28" y="62" font-family="Arial, sans-serif" font-size="13" fill="#ccfbf1">ADMIT CARD — ${escapeXml(target.examName)} (${escapeXml(target.session)})</text>
  <text x="28" y="114" font-family="Arial, sans-serif" font-size="16" font-weight="bold" fill="#0f172a">Student: ${escapeXml(target.studentName)}</text>
  <text x="28" y="138" font-family="Arial, sans-serif" font-size="13" fill="#475569">Class: ${escapeXml(target.className)} - ${escapeXml(target.sectionName)}  |  Roll No: ${escapeXml(target.rollNo)}  |  Adm No: ${escapeXml(target.admissionNo)}</text>
  <text x="28" y="162" font-family="Arial, sans-serif" font-size="13" fill="#475569">Admit Card No: ${escapeXml(target.admitCardNo)}  |  Center: ${escapeXml(target.examCenter)}</text>
  <line x1="28" y1="184" x2="572" y2="184" stroke="#e2e8f0" stroke-width="1"/>
  <text x="28" y="208" font-family="Arial, sans-serif" font-size="13" font-weight="bold" fill="#0f766e">Exam Schedule (Reporting: ${escapeXml(target.reportingTime)})</text>
  ${rowsSvg}
  <text x="572" y="376" text-anchor="end" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="#0f766e">Controller of Examinations / Principal</text>
</svg>`

      return new NextResponse(svg, {
        status: 200,
        headers: {
          'Content-Type': 'image/svg+xml; charset=utf-8',
          'Content-Disposition': `${isDownload ? 'attachment' : 'inline'}; filename="${target.admitCardNo}.svg"`,
        },
      })
    }

    const filteredCards =
      examParam && examParam.toLowerCase() !== 'all'
        ? allCards.filter(
            (c) =>
              c.id === examParam ||
              c.examName.toLowerCase().includes(examParam.toLowerCase())
          )
        : allCards

    return NextResponse.json({
      success: true,
      session,
      sessions: [defaultSession],
      exams: [{ id: 'all', name: 'All Exams' }, ...allCards.map((c) => ({ id: c.id, name: c.examName }))],
      appliedFilters: {
        session,
        exam: examParam || 'all',
        subjectId: resolvedSubject?.subjectId || subjectIdParam || null,
        subject: resolvedSubject?.subjectName || subjectParam || 'All',
      },
      student: {
        id: student.id,
        studentId: student.id,
        name: student.name,
        classId: student.class_id,
        sectionId: student.section_id,
        institutionId: student.institution_id,
      },
      count: filteredCards.length,
      data: filteredCards,
      admitCards: filteredCards,
    })
  } catch (err: any) {
    console.error('GET /api/student/admit-card error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to load student admit cards' }, { status: 500 })
  }
}
