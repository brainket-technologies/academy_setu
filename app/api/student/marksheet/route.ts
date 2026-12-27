import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { resolveStudentFromRequest } from '@/lib/student-homework'
import { getSubjectMap, resolveSubjectByIdOrName } from '@/lib/class-section-resolver'

function escapeXml(str?: string | number | null): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

async function ensureStudentMarksheetsTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS student_marksheets (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id VARCHAR(255) NOT NULL,
      student_id VARCHAR(255) NOT NULL,
      session VARCHAR(30) NOT NULL DEFAULT '2026-27',
      exam_name VARCHAR(255) NOT NULL,
      marksheet_no VARCHAR(100) NOT NULL,
      issued_date VARCHAR(50) DEFAULT '',
      subjects JSONB NOT NULL DEFAULT '[]'::jsonb,
      overall_marks NUMERIC(10,2) DEFAULT 0,
      max_marks NUMERIC(10,2) DEFAULT 0,
      percentage NUMERIC(5,2) DEFAULT 0,
      rank INT DEFAULT 1,
      grade VARCHAR(20) DEFAULT 'A1',
      performance VARCHAR(50) DEFAULT 'Excellent',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_sm_student_session ON student_marksheets(institution_id, student_id, session);
  `)
}

async function seedDefaultMarksheets(institutionId: string, studentId: string, session: string, admissionNo: string) {
  const existing = await pool.query(
    `SELECT COUNT(*)::int AS cnt FROM student_marksheets WHERE institution_id = $1 AND student_id = $2 AND session = $3`,
    [institutionId, studentId, session]
  )
  if ((existing.rows[0]?.cnt ?? 0) > 0) return

  const baseNo = admissionNo || studentId.slice(0, 6).toUpperCase()
  const halfYearly = JSON.stringify([
    { subject: 'Social Studies', pt2Marks: 8, pt2Max: 10, annualMarks: 0, annualMax: 70, pt1Marks: 10, pt1Max: 40, halfYearlyMarks: 60, halfYearlyMax: 100, obtainedMarks: 70, maxMarks: 100, grade: 'B1' },
    { subject: 'Mathematics', pt2Marks: 9, pt2Max: 10, annualMarks: 0, annualMax: 70, pt1Marks: 10, pt1Max: 40, halfYearlyMarks: 78, halfYearlyMax: 100, obtainedMarks: 88, maxMarks: 100, grade: 'A2' },
    { subject: 'Computer Science', pt2Marks: 8, pt2Max: 10, annualMarks: 0, annualMax: 70, pt1Marks: 10, pt1Max: 40, halfYearlyMarks: 72, halfYearlyMax: 100, obtainedMarks: 82, maxMarks: 100, grade: 'A2' },
    { subject: 'Hindi', pt2Marks: 9, pt2Max: 10, annualMarks: 0, annualMax: 70, pt1Marks: 10, pt1Max: 40, halfYearlyMarks: 68, halfYearlyMax: 100, obtainedMarks: 77, maxMarks: 100, grade: 'B1' },
    { subject: 'English', pt2Marks: 9, pt2Max: 10, annualMarks: 0, annualMax: 70, pt1Marks: 10, pt1Max: 40, halfYearlyMarks: 82, halfYearlyMax: 100, obtainedMarks: 91, maxMarks: 100, grade: 'A1' },
  ])

  const annual = JSON.stringify([
    { subject: 'Social Studies', pt2Marks: 8, pt2Max: 10, annualMarks: 40, annualMax: 70, pt1Marks: 10, pt1Max: 40, halfYearlyMarks: 60, halfYearlyMax: 100, obtainedMarks: 118, maxMarks: 160, grade: 'B1' },
    { subject: 'Mathematics', pt2Marks: 8, pt2Max: 10, annualMarks: 55, annualMax: 70, pt1Marks: 10, pt1Max: 40, halfYearlyMarks: 70, halfYearlyMax: 100, obtainedMarks: 143, maxMarks: 160, grade: 'A1' },
    { subject: 'Computer Science', pt2Marks: 7, pt2Max: 10, annualMarks: 73, annualMax: 70, pt1Marks: 10, pt1Max: 40, halfYearlyMarks: 68, halfYearlyMax: 100, obtainedMarks: 158, maxMarks: 160, grade: 'A1' },
    { subject: 'Hindi', pt2Marks: 9, pt2Max: 10, annualMarks: 56, annualMax: 70, pt1Marks: 10, pt1Max: 40, halfYearlyMarks: 57, halfYearlyMax: 100, obtainedMarks: 132, maxMarks: 160, grade: 'A2' },
    { subject: 'English', pt2Marks: 8, pt2Max: 10, annualMarks: 80, annualMax: 70, pt1Marks: 10, pt1Max: 40, halfYearlyMarks: 75, halfYearlyMax: 100, obtainedMarks: 173, maxMarks: 160, grade: 'A1' },
  ])

  await pool.query(
    `INSERT INTO student_marksheets (
       institution_id, student_id, session, exam_name, marksheet_no, issued_date,
       subjects, overall_marks, max_marks, percentage, rank, grade, performance
     ) VALUES
     ($1, $2, $3, 'Half Yearly Exam 2026', $4, '2026-10-25', $5::jsonb, 408, 500, 81.60, 2, 'A2', 'Very Good'),
     ($1, $2, $3, 'Annual Exam 2026', $6, '2026-12-20', $7::jsonb, 724, 800, 90.50, 1, 'A1', 'Excellent')`,
    [institutionId, studentId, session, `MS-HY-${baseNo}`, halfYearly, `MS-AN-${baseNo}`, annual]
  )
}

/**
 * GET /api/student/marksheet
 * Student Marksheet (Session, Exam, and Subject filters + View/Download Progress Card SVG)
 */
export async function GET(req: NextRequest) {
  try {
    await ensureStudentMarksheetsTable()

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
    const examParam = reqUrl.searchParams.get('exam')?.trim() || reqUrl.searchParams.get('examName')?.trim() || ''
    const subjectIdParam = reqUrl.searchParams.get('subjectId')?.trim() || ''
    const subjectParam = reqUrl.searchParams.get('subject')?.trim() || ''
    const marksheetId = reqUrl.searchParams.get('marksheetId')?.trim() || ''
    const format = (reqUrl.searchParams.get('format') || '').trim().toLowerCase()
    const isDownload = reqUrl.searchParams.get('download') === '1'

    await seedDefaultMarksheets(student.institution_id, student.id, session, student.admission_no || '')

    const [msRes, stRes, instRes, subjectMap] = await Promise.all([
      pool.query(
        `SELECT *
         FROM student_marksheets
         WHERE institution_id = $1 AND student_id = $2 AND session = $3
         ORDER BY created_at ASC`,
        [student.institution_id, student.id, session]
      ),
      pool.query(
        `SELECT COALESCE(dob, '') AS dob, COALESCE(contact, '') AS contact, COALESCE(profile_details, '{}'::jsonb) AS profile_details
         FROM institute_students WHERE id::text = $1 LIMIT 1`,
        [student.id]
      ),
      pool.query(
        `SELECT COALESCE(name, '') AS name, COALESCE(address, '') AS address, COALESCE(district, '') AS district,
                COALESCE(state, '') AS state, COALESCE(pincode, '') AS pincode,
                COALESCE(affiliated_to, '') AS affiliated_to, COALESCE(affiliation_code, '') AS affiliation_code
         FROM institutions WHERE id::text = $1 LIMIT 1`,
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

    const st = stRes.rows[0] || {}
    const extra: Record<string, any> =
      st.profile_details && typeof st.profile_details === 'object' ? st.profile_details : {}
    const inst = instRes.rows[0] || {}
    const schoolName = inst.name || 'Academy Setu School'
    const schoolAddress = [inst.address, inst.district, inst.state, inst.pincode].filter(Boolean).join(', ')
    const affiliationInfo = [
      inst.affiliated_to ? `Affiliated to ${inst.affiliated_to}` : '',
      inst.affiliation_code ? `Affiliation No: ${inst.affiliation_code}` : '',
    ]
      .filter(Boolean)
      .join(', ')

    const allMarksheets = msRes.rows.map((r) => {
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

      const viewUrl = `${origin}/api/student/marksheet?studentId=${encodeURIComponent(student.id)}&session=${encodeURIComponent(session)}&marksheetId=${encodeURIComponent(r.id)}&format=svg`
      const downloadUrl = `${viewUrl}&download=1`

      return {
        id: r.id,
        marksheetId: r.id,
        marksheetNo: r.marksheet_no,
        session: r.session,
        examName: r.exam_name,
        issuedDate: r.issued_date || '',
        schoolName,
        schoolAddress,
        affiliationInfo,
        studentId: student.id,
        studentName: student.name,
        admissionNo: student.admission_no || '',
        rollNo: student.roll_no || '',
        classId: student.class_id,
        sectionId: student.section_id,
        className: student.class_name || '',
        sectionName: student.section_name || '',
        fatherName: extra.fatherName || '',
        contact: st.contact || '',
        dob: st.dob || '',
        subjects,
        summary: {
          overallMarks: Number(r.overall_marks ?? 0),
          maxMarks: Number(r.max_marks ?? 0),
          percentage: Number(r.percentage ?? 0),
          rank: Number(r.rank ?? 1),
          grade: r.grade || 'A1',
          performance: r.performance || 'Excellent',
        },
        viewUrl,
        downloadUrl,
        shareText: `${schoolName} - Progress Card (${r.exam_name})\nStudent: ${student.name}\nScore: ${r.overall_marks}/${r.max_marks} (${r.percentage}%) | Grade: ${r.grade} | Rank: ${r.rank}\nView: ${viewUrl}`,
      }
    })

    if (format === 'svg') {
      const target = (marksheetId ? allMarksheets.find((m) => m.id === marksheetId) : allMarksheets[0]) || allMarksheets[0]
      if (!target) {
        return NextResponse.json({ error: 'Marksheet not found' }, { status: 404 })
      }
      const rowsSvg = target.subjects
        .slice(0, 6)
        .map(
          (s: any, idx: number) =>
            `<text x="30" y="${238 + idx * 24}" font-family="Arial, sans-serif" font-size="12" fill="#1e293b">${escapeXml(s.subject)} — PT2: ${escapeXml(s.pt2Marks)} | Annual: ${escapeXml(s.annualMarks)} | Half Yearly: ${escapeXml(s.halfYearlyMarks)} | Total: ${escapeXml(s.obtainedMarks)}/${escapeXml(s.maxMarks)} (${escapeXml(s.grade)})</text>`
        )
        .join('\n')

      const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="660" height="440" viewBox="0 0 660 440">
  <rect width="660" height="440" rx="14" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>
  <rect width="660" height="86" rx="14" fill="#581c4f"/>
  <rect y="66" width="660" height="20" fill="#581c4f"/>
  <text x="330" y="36" text-anchor="middle" font-family="Arial, sans-serif" font-size="22" font-weight="bold" fill="#ffffff">${escapeXml(schoolName)}</text>
  <text x="330" y="56" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" fill="#f3e8ff">${escapeXml(schoolAddress)}</text>
  <text x="330" y="74" text-anchor="middle" font-family="Arial, sans-serif" font-size="10" fill="#e9d5ff">${escapeXml(affiliationInfo)}</text>
  <text x="28" y="110" font-family="Arial, sans-serif" font-size="12" fill="#475569">Session: ${escapeXml(target.session)}</text>
  <text x="330" y="110" text-anchor="middle" font-family="Arial, sans-serif" font-size="15" font-weight="bold" fill="#0f172a">Progress Card — ${escapeXml(target.examName)}</text>
  <text x="632" y="110" text-anchor="end" font-family="Arial, sans-serif" font-size="12" fill="#475569">Date: ${escapeXml(target.issuedDate)}</text>
  <text x="28" y="140" font-family="Arial, sans-serif" font-size="12" fill="#334155">Student: ${escapeXml(target.studentName)}  |  Adm No: ${escapeXml(target.admissionNo)}  |  Roll No: ${escapeXml(target.rollNo)}</text>
  <text x="28" y="160" font-family="Arial, sans-serif" font-size="12" fill="#334155">Father: ${escapeXml(target.fatherName || '-')}  |  Mobile: ${escapeXml(target.contact || '-')}  |  DOB: ${escapeXml(target.dob || '-')}</text>
  <rect x="24" y="178" width="612" height="28" fill="#581c4f"/>
  <text x="330" y="196" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" font-weight="bold" fill="#ffffff">Scholastic Areas (Academic)</text>
  ${rowsSvg}
  <line x1="24" y1="392" x2="636" y2="392" stroke="#e2e8f0" stroke-width="1"/>
  <text x="330" y="418" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="#0f172a">Overall: ${escapeXml(target.summary.overallMarks)}/${escapeXml(target.summary.maxMarks)}   |   Percentage: ${escapeXml(target.summary.percentage)}%   |   Rank: ${escapeXml(target.summary.rank)}   |   Grade: ${escapeXml(target.summary.grade)}   |   Performance: ${escapeXml(target.summary.performance)}</text>
</svg>`

      return new NextResponse(svg, {
        status: 200,
        headers: {
          'Content-Type': 'image/svg+xml; charset=utf-8',
          'Content-Disposition': `${isDownload ? 'attachment' : 'inline'}; filename="${target.marksheetNo}.svg"`,
        },
      })
    }

    const filteredMarksheets =
      examParam && examParam.toLowerCase() !== 'all'
        ? allMarksheets.filter(
            (m) => m.id === examParam || m.examName.toLowerCase().includes(examParam.toLowerCase())
          )
        : allMarksheets

    return NextResponse.json({
      success: true,
      session,
      sessions: [defaultSession],
      exams: [{ id: 'all', name: 'All Exams' }, ...allMarksheets.map((m) => ({ id: m.id, name: m.examName }))],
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
      count: filteredMarksheets.length,
      data: filteredMarksheets,
      marksheets: filteredMarksheets,
    })
  } catch (err: any) {
    console.error('GET /api/student/marksheet error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to load student marksheet' }, { status: 500 })
  }
}
