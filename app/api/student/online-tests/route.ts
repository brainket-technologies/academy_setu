import { NextRequest, NextResponse } from 'next/server'
import { resolveStudentFromRequest } from '@/lib/student-homework'
import { getStudentOnlineTestsList } from '@/lib/student-online-tests'
import {
  buildTestFilterMetadata,
  filterByDateRange,
  getTimePeriodDateRange,
  TEST_TIME_PERIOD_OPTIONS,
} from '@/lib/test-filters'

/**
 * GET /api/student/online-tests
 * Step 1: Online Test & Practice Test list for the student's class & section
 * Query params:
 *   - studentId (optional if Bearer token or student_session cookie is present)
 *   - institutionId (optional)
 *   - testType (optional: all | online | practice, default all)
 *   - subjectId (optional)
 *   - subject (optional, e.g. Mathematics | All)
 *   - timePeriod / period (optional: all | this_week | this_month | custom)
 *   - date (optional YYYY-MM-DD for custom single date)
 *   - startDate, endDate (optional YYYY-MM-DD range for custom)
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
    const statusParam = (searchParams.get('status')?.trim() || 'all').toLowerCase()
    const subjectIdParam = searchParams.get('subjectId')?.trim() || ''
    const subjectParam = searchParams.get('subject')?.trim() || ''
    const search = searchParams.get('search')?.trim() || ''
    const timePeriodParam = searchParams.get('timePeriod') || searchParams.get('period') || 'all'
    const dateParam = searchParams.get('date')?.trim() || ''
    const startDateParam = searchParams.get('startDate')?.trim() || ''
    const endDateParam = searchParams.get('endDate')?.trim() || ''

    const baseTests = await getStudentOnlineTestsList(student)
    const filterMeta = await buildTestFilterMetadata(student.institution_id, baseTests, {
      subjectId: subjectIdParam,
      subject: subjectParam,
    })

    const dateRange = getTimePeriodDateRange({
      timePeriod: timePeriodParam,
      date: dateParam,
      startDate: startDateParam,
      endDate: endDateParam,
    })

    let scopedTests = baseTests
    if (testType !== 'all') {
      scopedTests = scopedTests.filter((t) => t.testType === testType)
    }
    if (statusParam !== 'all') {
      scopedTests = scopedTests.filter((t) => t.examStatus.toLowerCase() === statusParam)
    }
    if (filterMeta.resolvedSubjectId) {
      scopedTests = scopedTests.filter(
        (t) => filterMeta.subjectMap.get((t.subject || '').trim().toLowerCase())?.id === filterMeta.resolvedSubjectId
      )
    } else if (filterMeta.resolvedSubjectName && filterMeta.resolvedSubjectName !== 'All') {
      const targetSub = filterMeta.resolvedSubjectName.toLowerCase()
      scopedTests = scopedTests.filter((t) => (t.subject || '').trim().toLowerCase() === targetSub)
    }
    if (search) {
      const q = search.toLowerCase()
      scopedTests = scopedTests.filter(
        (t) =>
          (t.title || '').toLowerCase().includes(q) ||
          (t.subject || '').toLowerCase().includes(q)
      )
    }
    scopedTests = filterByDateRange(scopedTests, (t) => t.quizDate, dateRange)

    const enrichedTests = scopedTests.map((t) => ({
      ...t,
      subjectId: filterMeta.subjectMap.get((t.subject || '').trim().toLowerCase())?.id || null,
      studentId: student.id,
      classId: student.class_id,
      sectionId: student.section_id,
    }))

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
      appliedFilters: {
        timePeriod: dateRange.timePeriod,
        date: dateParam || null,
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
        subjectId: filterMeta.resolvedSubjectId,
        subject: filterMeta.resolvedSubjectName,
        search,
      },
      filters: {
        timePeriods: TEST_TIME_PERIOD_OPTIONS,
        subjects: filterMeta.subjectOptions,
      },
      totalTests: enrichedTests.length,
      onlineCount: enrichedTests.filter((t) => t.testType === 'online').length,
      practiceCount: enrichedTests.filter((t) => t.testType === 'practice').length,
      tests: enrichedTests,
    })
  } catch (err: any) {
    console.error('GET /api/student/online-tests error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to load online tests' }, { status: 500 })
  }
}
