import { NextRequest, NextResponse } from 'next/server'
import {
  formatTeacherRemark,
  getStudentHomeworksMerged,
  resolveStudentFromRequest,
} from '@/lib/student-homework'
import { resolveSubjectByIdOrName } from '@/lib/class-section-resolver'

/**
 * GET /api/student/homework/remarks
 * Remark Flow Step 2: Subject Remarks List
 * Query params:
 *   - studentId (optional if Bearer token or student_session cookie is present)
 *   - institutionId (optional)
 *   - subjectId / subject (optional)
 *   - status (optional: All | Complete | Not Completed | Rescheduled)
 *   - date (optional YYYY-MM-DD)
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
    const subjectIdParam = searchParams.get('subjectId')?.trim() || ''
    const subjectParam = searchParams.get('subject')?.trim() || ''
    const statusParam = searchParams.get('status')?.trim() || 'All'
    const dateParam = searchParams.get('date')?.trim() || ''

    const resolvedSubject =
      subjectIdParam || subjectParam
        ? await resolveSubjectByIdOrName(student.institution_id, {
            subjectId: subjectIdParam || undefined,
            subject: subjectParam || undefined,
          })
        : null

    const allItems = await getStudentHomeworksMerged(student, {
      subjectId: resolvedSubject?.subjectId || subjectIdParam || undefined,
      subject: resolvedSubject?.subjectName || subjectParam || undefined,
      date: dateParam || undefined,
      origin: reqUrl.origin,
    })

    const dateScoped = dateParam
      ? allItems.filter(
          (hw) =>
            hw.assignedDate === dateParam ||
            hw.submissionDate === dateParam ||
            hw.createdAt.slice(0, 10) === dateParam
        )
      : allItems

    const baseList = dateScoped.filter((hw) => hw.remarkStatus !== 'Pending')

    const summary = {
      all: baseList.length,
      complete: baseList.filter((h) => h.remarkStatus === 'Complete').length,
      notCompleted: baseList.filter((h) => h.remarkStatus === 'Not Completed').length,
      rescheduled: baseList.filter((h) => h.remarkStatus === 'Rescheduled').length,
    }

    const normalizedFilter = statusParam.toLowerCase()
    const filtered =
      !statusParam || normalizedFilter === 'all'
        ? baseList
        : baseList.filter((h) => {
            if (normalizedFilter === 'complete') return h.remarkStatus === 'Complete'
            if (normalizedFilter === 'not completed' || normalizedFilter === 'not_completed') {
              return h.remarkStatus === 'Not Completed'
            }
            if (normalizedFilter === 'rescheduled') return h.remarkStatus === 'Rescheduled'
            return true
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
      subjectId: resolvedSubject?.subjectId || subjectIdParam || null,
      subject: resolvedSubject?.subjectName || subjectParam || 'All Subjects',
      statusFilter: statusParam,
      summary,
      remarks: filtered.map(formatTeacherRemark),
    })
  } catch (err: any) {
    console.error('GET /api/student/homework/remarks error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to load student homework remarks' }, { status: 500 })
  }
}
