import { NextRequest, NextResponse } from 'next/server'
import { resolveStudentFromRequest } from '@/lib/student-homework'
import { getStudentOnlineTestsList } from '@/lib/student-online-tests'

/**
 * GET /api/student/online-tests
 * Step 1: Online Test & Practice Test list for the student's class & section
 * Query params:
 *   - studentId (optional if Bearer token or student_session cookie is present)
 *   - institutionId (optional)
 *   - testType (optional: all | online | practice, default all)
 *   - subject (optional)
 *   - search (optional)
 */
export async function GET(req: NextRequest) {
  try {
    const resolved = await resolveStudentFromRequest(req)
    if (!resolved.student) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    const { searchParams } = new URL(req.url)
    const testType = (searchParams.get('testType')?.trim() || 'all').toLowerCase()
    const subject = searchParams.get('subject')?.trim() || ''
    const search = searchParams.get('search')?.trim() || ''

    const tests = await getStudentOnlineTestsList(student, {
      testType,
      subject: subject || undefined,
      search: search || undefined,
    })

    return NextResponse.json({
      success: true,
      student: {
        id: student.id,
        studentId: student.id,
        name: student.name,
        classId: student.class_id,
        sectionId: student.section_id,
        rollNo: student.roll_no,
        admissionNo: student.admission_no,
        institutionId: student.institution_id,
      },
      testType,
      totalTests: tests.length,
      onlineCount: tests.filter((t) => t.testType === 'online').length,
      practiceCount: tests.filter((t) => t.testType === 'practice').length,
      tests,
    })
  } catch (err: any) {
    console.error('GET /api/student/online-tests error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to load online tests' }, { status: 500 })
  }
}
