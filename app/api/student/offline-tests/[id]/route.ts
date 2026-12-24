import { NextRequest, NextResponse } from 'next/server'
import { resolveStudentFromRequest } from '@/lib/student-homework'
import { getStudentOfflineTestsList } from '@/lib/student-offline-tests'

/**
 * GET /api/student/offline-tests/[id]
 * Step 2: Offline Test Detail (Completed Result Modal & Scheduled Test Modal)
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
    const testId = (id || '').trim()

    if (!testId) {
      return NextResponse.json({ error: 'Offline test ID is required' }, { status: 400 })
    }

    const tests = await getStudentOfflineTestsList(student)
    const test = tests.find((t) => t.id === testId)

    if (!test) {
      return NextResponse.json({ error: 'Offline test not found for this student class/section' }, { status: 404 })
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
      test,
    })
  } catch (err: any) {
    console.error('GET /api/student/offline-tests/[id] error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to load offline test detail' }, { status: 500 })
  }
}
