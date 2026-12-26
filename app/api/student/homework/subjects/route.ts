import { NextRequest, NextResponse } from 'next/server'
import {
  getDayNameFromDate,
  getStudentHomeworksMerged,
  getStudentTimetableSubjects,
  resolveStudentFromRequest,
} from '@/lib/student-homework'
import { getSubjectMap } from '@/lib/class-section-resolver'

/**
 * GET /api/student/homework/subjects
 * Step 1: Select Subject (Timetable + Homework & Remark Overview for Student's Class & Section)
 * Query params:
 *   - studentId (optional if Bearer token or student_session cookie is present)
 *   - institutionId (optional)
 *   - date (optional YYYY-MM-DD, used for timetable day lookup & date-filtered counts)
 */
export async function GET(req: NextRequest) {
  try {
    const resolved = await resolveStudentFromRequest(req)
    if (!resolved.student) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    const reqUrl = new URL(req.url)
    const { searchParams } = reqUrl
    const dateParam = searchParams.get('date')?.trim() || ''
    const dayOfWeek = getDayNameFromDate(dateParam || null)

    const [timetableSubjects, allHomeworks, subjectMap] = await Promise.all([
      getStudentTimetableSubjects(
        student.institution_id,
        student.class_name,
        student.section_name,
        dayOfWeek
      ),
      getStudentHomeworksMerged(student, { date: dateParam || undefined, origin: reqUrl.origin }),
      getSubjectMap(student.institution_id),
    ])

    // If a specific date was provided, compute both date-matched and overall counts
    const dateHomeworks = dateParam
      ? allHomeworks.filter(
          (hw) =>
            hw.assignedDate === dateParam ||
            hw.submissionDate === dateParam ||
            hw.createdAt.slice(0, 10) === dateParam
        )
      : allHomeworks

    // Merge timetable subjects + any subjects from assigned homeworks
    const subjectRegistry = new Map<
      string,
      {
        subjectId: string | null
        subject: string
        studentId: string
        classId: string | null
        sectionId: string | null
        teacherName: string
        fromTimetable: boolean
        homeworkCount: number
        totalHomeworkCount: number
        pendingCount: number
        assignedCount: number
        rescheduleCount: number
        completedCount: number
        remarkCount: number
        completeRemarks: number
        notCompletedRemarks: number
        rescheduledRemarks: number
      }
    >()

    for (const ts of timetableSubjects) {
      const key = ts.subject.trim().toLowerCase()
      if (!subjectRegistry.has(key)) {
        subjectRegistry.set(key, {
          subjectId: subjectMap.get(key)?.id || null,
          subject: ts.subject,
          studentId: student.id,
          classId: student.class_id,
          sectionId: student.section_id,
          teacherName: ts.teacherName || 'Subject Teacher',
          fromTimetable: true,
          homeworkCount: 0,
          totalHomeworkCount: 0,
          pendingCount: 0,
          assignedCount: 0,
          rescheduleCount: 0,
          completedCount: 0,
          remarkCount: 0,
          completeRemarks: 0,
          notCompletedRemarks: 0,
          rescheduledRemarks: 0,
        })
      }
    }

    for (const hw of allHomeworks) {
      const key = hw.subject.trim().toLowerCase()
      if (!subjectRegistry.has(key)) {
        subjectRegistry.set(key, {
          subjectId: hw.subjectId || subjectMap.get(key)?.id || null,
          subject: hw.subject,
          studentId: student.id,
          classId: student.class_id,
          sectionId: student.section_id,
          teacherName: hw.teacherName || 'Subject Teacher',
          fromTimetable: false,
          homeworkCount: 0,
          totalHomeworkCount: 0,
          pendingCount: 0,
          assignedCount: 0,
          rescheduleCount: 0,
          completedCount: 0,
          remarkCount: 0,
          completeRemarks: 0,
          notCompletedRemarks: 0,
          rescheduledRemarks: 0,
        })
      }

      const entry = subjectRegistry.get(key)!
      if (!entry.subjectId) {
        entry.subjectId = hw.subjectId || subjectMap.get(key)?.id || null
      }
      if (entry.teacherName === 'Subject Teacher' && hw.teacherName) {
        entry.teacherName = hw.teacherName
      }

      entry.totalHomeworkCount += 1
      if (!dateParam || dateHomeworks.some((d) => d.id === hw.id)) {
        entry.homeworkCount += 1
      }

      if (hw.isPending) entry.pendingCount += 1
      if (hw.homeworkStatus === 'Assigned') entry.assignedCount += 1
      else if (hw.homeworkStatus === 'Reschedule') entry.rescheduleCount += 1
      else if (hw.homeworkStatus === 'Completed') entry.completedCount += 1

      if (hw.remarkStatus !== 'Pending') {
        entry.remarkCount += 1
        if (hw.remarkStatus === 'Complete') entry.completeRemarks += 1
        else if (hw.remarkStatus === 'Not Completed') entry.notCompletedRemarks += 1
        else if (hw.remarkStatus === 'Rescheduled') entry.rescheduledRemarks += 1
      }
    }

    const subjects = Array.from(subjectRegistry.values())
    const assignedSubjects = subjects
      .filter((s) => s.totalHomeworkCount > 0 || s.fromTimetable)
      .map((s) => ({
        subjectId: s.subjectId,
        subject: s.subject,
        studentId: s.studentId,
        classId: s.classId,
        sectionId: s.sectionId,
        teacherName: s.teacherName,
        fromTimetable: s.fromTimetable,
        homeworkCount: s.homeworkCount,
        totalHomeworkCount: s.totalHomeworkCount,
        pendingCount: s.pendingCount,
        assignedCount: s.assignedCount,
        rescheduleCount: s.rescheduleCount,
        completedCount: s.completedCount,
      }))
    const remarkSubjects = subjects
      .filter((s) => s.remarkCount > 0)
      .map((s) => ({
        subjectId: s.subjectId,
        subject: s.subject,
        studentId: s.studentId,
        classId: s.classId,
        sectionId: s.sectionId,
        teacherName: s.teacherName,
        remarkCount: s.remarkCount,
        completeRemarks: s.completeRemarks,
        notCompletedRemarks: s.notCompletedRemarks,
        rescheduledRemarks: s.rescheduledRemarks,
      }))

    const totalTasks = subjects.reduce((acc, s) => acc + s.totalHomeworkCount, 0)
    const todayTasks = subjects.reduce((acc, s) => acc + s.homeworkCount, 0)
    const completeRemarks = subjects.reduce((acc, s) => acc + s.completeRemarks, 0)
    const notCompletedRemarks = subjects.reduce((acc, s) => acc + s.notCompletedRemarks, 0)
    const rescheduledRemarks = subjects.reduce((acc, s) => acc + s.rescheduledRemarks, 0)
    const totalRemarks = completeRemarks + notCompletedRemarks + rescheduledRemarks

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
      date: dateParam || new Date().toISOString().slice(0, 10),
      dayOfWeek,
      assignedSummary: {
        totalSubjects: assignedSubjects.length,
        totalTasks,
        dateTasks: todayTasks,
      },
      remarkOverview: {
        totalRemarks,
        totalSubjects: remarkSubjects.length,
        complete: completeRemarks,
        notCompleted: notCompletedRemarks,
        rescheduled: rescheduledRemarks,
      },
      assignedSubjects,
      remarkSubjects,
      subjects,
    })
  } catch (err: any) {
    console.error('GET /api/student/homework/subjects error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to load student homework subjects' }, { status: 500 })
  }
}
