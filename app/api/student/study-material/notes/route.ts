import { NextRequest, NextResponse } from 'next/server'
import { resolveStudentFromRequest } from '@/lib/student-homework'
import { fetchClassStudyMaterials, isVideoMaterial } from '@/lib/student-study-material'

/**
 * GET /api/student/study-material/notes
 * Study Material - Notes & PDFs (filtered strictly to student's class & section)
 */
export async function GET(req: NextRequest) {
  try {
    const resolved = await resolveStudentFromRequest(req)
    if (!resolved.student) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    const { searchParams } = new URL(req.url)
    const subject = searchParams.get('subject')?.trim() || ''
    const search = searchParams.get('search')?.trim() || ''

    const { rows } = await fetchClassStudyMaterials(student, { subject, search })
    const notes = rows
      .filter((r) => !isVideoMaterial(r.contentType, r.url))
      .map((r) => ({
        id: r.id,
        subject: r.subject,
        title: r.title,
        description: r.description,
        contentType: r.contentType,
        fileUrl: r.url,
        fileName: r.fileName,
        fileSize: r.fileSize,
        allowDownload: r.allowDownload,
        chapterTopic: r.chapterTopic,
        lessonFolder: r.lessonFolder,
        teacherName: r.teacherName,
        date: r.date,
        createdAt: r.createdAt,
      }))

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
      totalNotes: notes.length,
      notes,
    })
  } catch (err: any) {
    console.error('GET /api/student/study-material/notes error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to load student study notes' }, { status: 500 })
  }
}
