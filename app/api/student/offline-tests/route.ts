import { NextRequest, NextResponse } from 'next/server'
import { resolveStudentFromRequest } from '@/lib/student-homework'
import { getStudentOfflineTestsList } from '@/lib/student-offline-tests'

/**
 * GET /api/student/offline-tests
 * Step 1: Student Offline Tests (Completed & Scheduled tabs, summary stats, search & subject filter)
 * Query params:
 *   - studentId (optional if Bearer token or student_session cookie is present)
 *   - institutionId (optional)
 *   - tab (optional: all | completed | scheduled, default all)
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
    const tab = (searchParams.get('tab')?.trim() || 'all').toLowerCase()
    const subject = searchParams.get('subject')?.trim() || ''
    const search = searchParams.get('search')?.trim() || ''

    const allTests = await getStudentOfflineTestsList(student, {
      subject: subject || undefined,
      search: search || undefined,
    })

    const completedTests = allTests.filter((t) => t.status === 'Completed')
    const scheduledTests = allTests.filter((t) => t.status === 'Scheduled')

    const scored = completedTests.filter((t) => t.percentage !== null)
    const avgScore =
      scored.length > 0
        ? Number((scored.reduce((acc, t) => acc + (t.percentage || 0), 0) / scored.length).toFixed(1))
        : 0

    const filteredTests =
      tab === 'completed'
        ? completedTests
        : tab === 'scheduled'
          ? scheduledTests
          : allTests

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
      tab,
      summary: {
        taken: completedTests.length,
        avgScore,
        scheduled: scheduledTests.length,
        completedCount: completedTests.length,
        scheduledCount: scheduledTests.length,
        total: allTests.length,
      },
      tests: filteredTests,
    })
  } catch (err: any) {
    console.error('GET /api/student/offline-tests error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to load student offline tests' }, { status: 500 })
  }
}
