import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { resolveTeacherInstitutionId, seedDefaultExaminations } from '@/lib/teacher-marksheet'

export async function GET(req: NextRequest) {
  try {
    const { institutionId } = await resolveTeacherInstitutionId(req)
    if (!institutionId) {
      return NextResponse.json(
        { success: false, error: 'institutionId is required (or pass Teacher Bearer token)' },
        { status: 400 }
      )
    }

    await seedDefaultExaminations(institutionId)
    const session = (req.nextUrl.searchParams.get('session') || '').trim()

    const params: any[] = [institutionId]
    const sessionFilter = session ? `AND session = $2` : ''
    if (session) params.push(session)

    const res = await pool.query(
      `SELECT
        id::text AS id,
        id::text AS "examinationId",
        name,
        session,
        exam_type AS "examType",
        max_marks::float AS "maxMarks",
        passing_marks::float AS "passingMarks"
       FROM institute_examinations
       WHERE institution_id = $1 ${sessionFilter}
       ORDER BY created_at ASC`,
      params
    )

    return NextResponse.json({
      success: true,
      count: res.rows.length,
      data: res.rows,
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
