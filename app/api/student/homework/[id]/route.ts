import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import {
  ensureStudentHomeworkTables,
  getStudentHomeworksMerged,
  resolveStudentFromRequest,
  type StudentHomeworkItem,
} from '@/lib/student-homework'

function splitHomeworkDetail(item: StudentHomeworkItem) {
  return {
    assignedHomework: {
      id: item.id,
      homeworkId: item.homeworkId,
      source: item.source,
      studentId: item.studentId,
      classId: item.classId,
      sectionId: item.sectionId,
      subjectId: item.subjectId,
      subject: item.subject,
      title: item.title,
      description: item.description,
      teacherName: item.teacherName,
      assignedDate: item.assignedDate,
      submissionDate: item.submissionDate,
      rescheduledDate: item.rescheduledDate,
      hasAttachment: item.hasAttachment,
      attachmentName: item.attachmentName,
      attachmentUrl: item.attachmentUrl,
      submissionInstruction: 'Complete work in your notebook and submit to teacher.',
      homeworkStatus: item.homeworkStatus,
      status: item.status,
      isCompleted: item.isCompleted,
      isPending: item.isPending,
      isRescheduled: item.isRescheduled,
      createdAt: item.createdAt,
    },
    teacherRemark: {
      homeworkId: item.homeworkId,
      studentId: item.studentId,
      classId: item.classId,
      sectionId: item.sectionId,
      subjectId: item.subjectId,
      subject: item.subject,
      teacherName: item.teacherName,
      hasRemark: item.hasRemark,
      remarkStatus: item.remarkStatus,
      remark: item.remark,
      rating: item.rating,
      maxRating: 5.0,
      gradeLabel: item.gradeLabel,
      verified: item.remarkStatus !== 'Pending',
      rescheduledDate: item.rescheduledDate,
      evaluatedAt: item.evaluatedAt,
    },
  }
}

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
    const reqUrl = new URL(req.url)
    const { id } = await context.params
    const targetId = (id || '').trim()

    if (!targetId) {
      return NextResponse.json({ error: 'Homework ID is required' }, { status: 400 })
    }

    const items = await getStudentHomeworksMerged(student, { origin: reqUrl.origin })
    const item = items.find((hw) => hw.id === targetId)

    if (!item) {
      return NextResponse.json({ error: 'Homework not found for this student class/section' }, { status: 404 })
    }

    const { assignedHomework, teacherRemark } = splitHomeworkDetail(item)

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
      assignedHomework,
      teacherRemark,
    })
  } catch (err: any) {
    console.error('GET /api/student/homework/[id] error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to load homework details' }, { status: 500 })
  }
}

async function handleUpdateHomeworkStatus(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureStudentHomeworkTables()

    const body = await req.json().catch(() => ({}))
    const reqUrl = new URL(req.url)
    if (body.studentId && !reqUrl.searchParams.get('studentId')) {
      reqUrl.searchParams.set('studentId', String(body.studentId))
    }
    if (body.institutionId && !reqUrl.searchParams.get('institutionId')) {
      reqUrl.searchParams.set('institutionId', String(body.institutionId))
    }
    const syntheticReq = new NextRequest(reqUrl.toString(), { headers: req.headers })
    const resolved = await resolveStudentFromRequest(syntheticReq)
    if (!resolved.student) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    const { id } = await context.params
    const targetId = (id || '').trim()
    if (!targetId) {
      return NextResponse.json({ error: 'Homework ID is required' }, { status: 400 })
    }

    const items = await getStudentHomeworksMerged(student, { origin: reqUrl.origin })
    const item = items.find((hw) => hw.id === targetId)
    if (!item) {
      return NextResponse.json({ error: 'Homework not found for this student class/section' }, { status: 404 })
    }

    const rawStatus = String(body.status || '').trim()
    const validStatuses = ['Pending', 'Assigned', 'Completed', 'Complete', 'Not Completed', 'Rescheduled', 'Reschedule']
    const matchedStatus = validStatuses.find((s) => s.toLowerCase() === rawStatus.toLowerCase())
    if (!matchedStatus) {
      return NextResponse.json(
        { error: 'Valid status is required (Pending | Completed | Not Completed | Rescheduled)' },
        { status: 400 }
      )
    }

    const remark = body.remark !== undefined ? String(body.remark) : item.remark
    const rating = body.rating !== undefined && body.rating !== null ? Number(body.rating) : item.rating
    const rescheduledDate = body.rescheduledDate !== undefined ? String(body.rescheduledDate) : item.rescheduledDate
    const attachmentName = body.attachmentName !== undefined ? String(body.attachmentName) : item.attachmentName

    if (item.source === 'web') {
      await pool.query(
        `INSERT INTO institute_homework_submissions (
           institution_id, task_id, student_id, student_name, admission_no, roll_no,
           status, remark, rating, rescheduled_date, attachment_name, submitted_at, updated_at
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW(), NOW())
         ON CONFLICT (institution_id, task_id, student_id)
         DO UPDATE SET
           status = EXCLUDED.status,
           remark = COALESCE(EXCLUDED.remark, institute_homework_submissions.remark),
           rating = COALESCE(EXCLUDED.rating, institute_homework_submissions.rating),
           rescheduled_date = COALESCE(EXCLUDED.rescheduled_date, institute_homework_submissions.rescheduled_date),
           attachment_name = COALESCE(EXCLUDED.attachment_name, institute_homework_submissions.attachment_name),
           submitted_at = COALESCE(institute_homework_submissions.submitted_at, NOW()),
           updated_at = NOW()`,
        [
          student.institution_id,
          targetId,
          student.id,
          student.name,
          student.admission_no || '',
          student.roll_no || '',
          matchedStatus,
          remark,
          rating,
          rescheduledDate,
          attachmentName,
        ]
      )
    } else {
      await pool.query(
        `INSERT INTO institute_homework_remarks (institution_id, homework_id, student_id, status, remark, rating, updated_at)
         VALUES ($1, $2::uuid, $3::uuid, $4, $5, $6, NOW())
         ON CONFLICT (homework_id, student_id)
         DO UPDATE SET
           status = EXCLUDED.status,
           remark = COALESCE(EXCLUDED.remark, institute_homework_remarks.remark),
           rating = COALESCE(EXCLUDED.rating, institute_homework_remarks.rating),
           updated_at = NOW()`,
        [student.institution_id, targetId, student.id, matchedStatus, remark || '', rating ?? 5]
      )
    }

    const updatedItems = await getStudentHomeworksMerged(student, { origin: reqUrl.origin })
    const updatedItem = updatedItems.find((hw) => hw.id === targetId)
    const split = updatedItem ? splitHomeworkDetail(updatedItem) : { assignedHomework: null, teacherRemark: null }

    return NextResponse.json({
      success: true,
      message: `Homework status updated to ${matchedStatus}`,
      student: {
        id: student.id,
        studentId: student.id,
        name: student.name,
        classId: student.class_id,
        sectionId: student.section_id,
      },
      assignedHomework: split.assignedHomework,
      teacherRemark: split.teacherRemark,
    })
  } catch (err: any) {
    console.error('PATCH /api/student/homework/[id] error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to update homework status' }, { status: 500 })
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return handleUpdateHomeworkStatus(req, context)
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return handleUpdateHomeworkStatus(req, context)
}
