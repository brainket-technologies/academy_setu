import { NextRequest, NextResponse } from 'next/server'
import { resolveStudentFromRequest } from '@/lib/student-homework'
import { getStudentNoticesList } from '@/lib/student-notices'

/**
 * GET /api/student/notices/[id]
 * Step 2: Notice Details (Full message, Ref No, Issued By, Scheduled Date/Time, Attached Documents)
 */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const resolved = await resolveStudentFromRequest(req)
    if (!resolved.student) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    const { id } = await context.params
    const noticeId = (id || '').trim()
    if (!noticeId) {
      return NextResponse.json({ error: 'Notice ID is required' }, { status: 400 })
    }

    const notices = await getStudentNoticesList(student)
    const notice = notices.find((n) => n.id === noticeId)

    if (!notice) {
      return NextResponse.json({ error: 'Notice not found for this student' }, { status: 404 })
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
      data: notice,
      notice,
    })
  } catch (err: any) {
    console.error('GET /api/student/notices/[id] error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to load notice details' }, { status: 500 })
  }
}
