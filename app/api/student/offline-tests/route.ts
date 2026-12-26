import { NextRequest, NextResponse } from 'next/server'
import { resolveStudentFromRequest } from '@/lib/student-homework'
import { getStudentOfflineTestsList } from '@/lib/student-offline-tests'
import {
  buildTestFilterMetadata,
  filterByDateRange,
  getTimePeriodDateRange,
  TEST_TIME_PERIOD_OPTIONS,
} from '@/lib/test-filters'

/**
 * GET /api/student/offline-tests
 * Step 1: Student Offline Tests (Completed & Scheduled tabs, summary stats, search, timePeriod & subject filters)
 * Query params:
 *   - studentId (optional if Bearer token or student_session cookie is present)
 *   - institutionId (optional)
 *   - tab (optional: all | completed | scheduled, default all)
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
    const tab = (searchParams.get('tab')?.trim() || 'all').toLowerCase()
    const subjectIdParam = searchParams.get('subjectId')?.trim() || ''
    const subjectParam = searchParams.get('subject')?.trim() || ''
    const search = searchParams.get('search')?.trim() || ''
    const timePeriodParam = searchParams.get('timePeriod') || searchParams.get('period') || 'all'
    const dateParam = searchParams.get('date')?.trim() || ''
    const startDateParam = searchParams.get('startDate')?.trim() || ''
    const endDateParam = searchParams.get('endDate')?.trim() || ''

    const baseTests = await getStudentOfflineTestsList(student)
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
          (t.subject || '').toLowerCase().includes(q) ||
          (t.syllabus || '').toLowerCase().includes(q)
      )
    }
    scopedTests = filterByDateRange(scopedTests, (t) => t.testDate, dateRange)

    const enrichedTests = scopedTests.map((t) => ({
      ...t,
      subjectId: filterMeta.subjectMap.get((t.subject || '').trim().toLowerCase())?.id || null,
      studentId: student.id,
      classId: student.class_id,
      sectionId: student.section_id,
    }))

    const completedTests = enrichedTests.filter((t) => t.status === 'Completed')
    const scheduledTests = enrichedTests.filter((t) => t.status === 'Scheduled')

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
          : enrichedTests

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
      summary: {
        taken: completedTests.length,
        avgScore,
        scheduled: scheduledTests.length,
        completedCount: completedTests.length,
        scheduledCount: scheduledTests.length,
        total: enrichedTests.length,
      },
      tests: filteredTests,
    })
  } catch (err: any) {
    console.error('GET /api/student/offline-tests error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to load student offline tests' }, { status: 500 })
  }
}
