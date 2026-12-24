import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { resolveStudentFromRequest } from '@/lib/student-homework'
import {
  fetchClassStudyMaterials,
  isVideoMaterial,
  normalizeSectionValue,
} from '@/lib/student-study-material'

/**
 * GET /api/student/study-material/subjects
 * Study Material - Subjects Overview (filtered strictly to student's class & section)
 */
export async function GET(req: NextRequest) {
  try {
    const resolved = await resolveStudentFromRequest(req)
    if (!resolved.student) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    const { searchParams } = new URL(req.url)
    const search = searchParams.get('search')?.trim() || ''

    const { instituteName, teacherBySubject, rows } = await fetchClassStudyMaterials(student)
    const normSec = normalizeSectionValue(student.section_name)

    const subjectMap = new Map<
      string,
      {
        subject: string
        initial: string
        subjectCode: string
        bookName: string
        description: string
        teacherName: string
        videoCount: number
        notesCount: number
        lessonCount: number
        totalMaterials: number
      }
    >()

    const ensureEntry = (subjName: string, desc = '') => {
      const clean = subjName.trim()
      const key = clean.toLowerCase()
      if (!subjectMap.has(key)) {
        const prefix = clean.replace(/[^a-zA-Z]/g, '').slice(0, 3) || 'SUB'
        const idx = String(subjectMap.size + 1).padStart(3, '0')
        subjectMap.set(key, {
          subject: clean,
          initial: clean.charAt(0).toUpperCase(),
          subjectCode: `${prefix.charAt(0).toUpperCase()}${prefix.slice(1).toLowerCase()}${idx}`,
          bookName: `${clean} Book`,
          description: desc || `${clean} study materials, notes, and chapters for ${student.class_name}.`,
          teacherName: teacherBySubject.get(key) || 'Subject Teacher',
          videoCount: 0,
          notesCount: 0,
          lessonCount: 0,
          totalMaterials: 0,
        })
      }
      return subjectMap.get(key)!
    }

    for (const r of rows) {
      const entry = ensureEntry(r.subject, r.description)
      if (isVideoMaterial(r.contentType, r.url)) entry.videoCount += 1
      else entry.notesCount += 1
      entry.totalMaterials += 1
    }

    // Also include lessons from school_study_material_lessons for the student's class & section
    try {
      const lessonParams: any[] = [student.class_name, normSec]
      let instClause = ''
      if (instituteName) {
        lessonParams.push(instituteName)
        instClause = ` AND LOWER(TRIM(institute_name)) = LOWER(TRIM($${lessonParams.length}))`
      }
      const lRes = await pool.query(
        `SELECT subject, description
         FROM school_study_material_lessons
         WHERE LOWER(TRIM(class_name)) = LOWER(TRIM($1))
           AND (
             REPLACE(LOWER(TRIM(COALESCE(section, ''))), 'section ', '') = $2
             OR LOWER(TRIM(COALESCE(section, ''))) IN ('all', 'all sections', '')
           )
           ${instClause}`,
        lessonParams
      )
      for (const l of lRes.rows) {
        if (!l.subject) continue
        const entry = ensureEntry(l.subject, l.description)
        entry.lessonCount += 1
        if (l.description && entry.description.endsWith('chapters for ' + student.class_name + '.')) {
          entry.description = l.description
        }
      }
    } catch {
      // ignore if lessons table doesn't exist
    }

    let subjects = Array.from(subjectMap.values())
    if (search) {
      const q = search.toLowerCase()
      subjects = subjects.filter(
        (s) =>
          s.subject.toLowerCase().includes(q) ||
          s.subjectCode.toLowerCase().includes(q) ||
          s.bookName.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q)
      )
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
      totalSubjects: subjects.length,
      subjects,
    })
  } catch (err: any) {
    console.error('GET /api/student/study-material/subjects error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to load student study subjects' }, { status: 500 })
  }
}
