import { NextRequest, NextResponse } from 'next/server'
import {
  getDayNameFromDate,
  getStudentHomeworksMerged,
  getStudentTimetableSubjects,
  resolveStudentFromRequest,
} from '@/lib/student-homework'
import { getSubjectMap } from '@/lib/class-section-resolver'

/**
 * GET /api/student/homework/remarks/subjects
 * Remark Flow Step 1: Select Subject (Today's Remarks Overview + Subject-wise Remark Counts)
 */
export async function GET(req: NextRequest) {
  try {
    const resolved = await resolveStudentFromRequest(req)
    if (!resolved.student) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    const reqUrl = new URL(req.url)
    const dateParam = reqUrl.searchParams.get('date')?.trim() || ''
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

    const dateScoped = dateParam
      ? allHomeworks.filter(
          (hw) =>
            hw.assignedDate === dateParam ||
            hw.submissionDate === dateParam ||
            hw.createdAt.slice(0, 10) === dateParam
        )
      : allHomeworks

    const registry = new Map<
      string,
      {
        subjectId: string | null
        subject: string
        studentId: string
        classId: string | null
        sectionId: string | null
        teacherName: string
        remarkCount: number
        completeRemarks: number
        notCompletedRemarks: number
        rescheduledRemarks: number
      }
    >()

    for (const ts of timetableSubjects) {
      const key = ts.subject.trim().toLowerCase()
      if (!registry.has(key)) {
        registry.set(key, {
          subjectId: subjectMap.get(key)?.id || null,
          subject: ts.subject,
          studentId: student.id,
          classId: student.class_id,
          sectionId: student.section_id,
          teacherName: ts.teacherName || 'Subject Teacher',
          remarkCount: 0,
          completeRemarks: 0,
          notCompletedRemarks: 0,
          rescheduledRemarks: 0,
        })
      }
    }

    for (const hw of dateScoped) {
      if (hw.remarkStatus === 'Pending') continue
      const key = hw.subject.trim().toLowerCase()
      if (!registry.has(key)) {
        registry.set(key, {
          subjectId: hw.subjectId || subjectMap.get(key)?.id || null,
          subject: hw.subject,
          studentId: student.id,
          classId: student.class_id,
          sectionId: student.section_id,
          teacherName: hw.teacherName || 'Subject Teacher',
          remarkCount: 0,
          completeRemarks: 0,
          notCompletedRemarks: 0,
          rescheduledRemarks: 0,
        })
      }
      const entry = registry.get(key)!
      if (!entry.subjectId) entry.subjectId = hw.subjectId || subjectMap.get(key)?.id || null
      if (entry.teacherName === 'Subject Teacher' && hw.teacherName) entry.teacherName = hw.teacherName

      entry.remarkCount += 1
      if (hw.remarkStatus === 'Complete') entry.completeRemarks += 1
      else if (hw.remarkStatus === 'Not Completed') entry.notCompletedRemarks += 1
      else if (hw.remarkStatus === 'Rescheduled') entry.rescheduledRemarks += 1
    }

    const subjects = Array.from(registry.values()).filter((s) => s.remarkCount > 0)
    const complete = subjects.reduce((acc, s) => acc + s.completeRemarks, 0)
    const notCompleted = subjects.reduce((acc, s) => acc + s.notCompletedRemarks, 0)
    const rescheduled = subjects.reduce((acc, s) => acc + s.rescheduledRemarks, 0)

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
      remarkOverview: {
        totalRemarks: complete + notCompleted + rescheduled,
        totalSubjects: subjects.length,
        complete,
        notCompleted,
        rescheduled,
      },
      subjects,
    })
  } catch (err: any) {
    console.error('GET /api/student/homework/remarks/subjects error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to load remark subjects' }, { status: 500 })
  }
}
