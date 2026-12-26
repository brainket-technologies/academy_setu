import { NextRequest, NextResponse } from 'next/server'
import { resolveStudentFromRequest } from '@/lib/student-homework'
import { getStudentNoticesList } from '@/lib/student-notices'

/**
 * GET /api/student/notices
 * Step 1: Student Notice Board (Institute-wise & Class-specific notices with category & search filters)
 */
export async function GET(req: NextRequest) {
  try {
    const resolved = await resolveStudentFromRequest(req)
    if (!resolved.student) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    const { searchParams } = new URL(req.url)
    const category = searchParams.get('category')?.trim() || 'All'
    const search = searchParams.get('search')?.trim() || ''

    const notices = await getStudentNoticesList(student, { category, search })
    const categories = ['All', ...Array.from(new Set(notices.map((n) => n.category).filter(Boolean)))]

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
      category,
      categories,
      totalFound: notices.length,
      data: notices,
      notices,
    })
  } catch (err: any) {
    console.error('GET /api/student/notices error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to load student notices' }, { status: 500 })
  }
}
