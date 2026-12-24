import { NextRequest, NextResponse } from 'next/server'
import { getStudentHomeworksMerged, resolveStudentFromRequest } from '@/lib/student-homework'

/**
 * GET /api/student/homework/[id]
 * Step 3 & 4: Homework Details + Teacher Remark & Evaluation Detail
 * Query params:
 *   - studentId (optional if Bearer token or student_session cookie is present)
 *   - institutionId (optional)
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
    const targetId = (id || '').trim()

    if (!targetId) {
      return NextResponse.json({ error: 'Homework ID is required' }, { status: 400 })
    }

    const items = await getStudentHomeworksMerged(student)
    const item = items.find((hw) => hw.id === targetId)

    if (!item) {
      return NextResponse.json({ error: 'Homework not found for this student class/section' }, { status: 404 })
    }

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
      homework: {
        ...item,
        submissionInstruction: 'Complete work in your notebook and submit to teacher.',
        maxRating: 5.0,
        verified: item.remarkStatus !== 'Pending',
      },
    })
  } catch (err: any) {
    console.error('GET /api/student/homework/[id] error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to load homework details' }, { status: 500 })
  }
}
