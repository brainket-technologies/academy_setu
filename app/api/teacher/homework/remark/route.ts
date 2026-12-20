import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'

async function ensureHomeworkRemarksTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS institute_homework_remarks (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id VARCHAR(255) NOT NULL,
      homework_id UUID NOT NULL,
      student_id UUID NOT NULL,
      status VARCHAR(50) NOT NULL DEFAULT 'Completed',
      remark TEXT DEFAULT '',
      rating INT DEFAULT 5,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE (homework_id, student_id)
    );
    CREATE INDEX IF NOT EXISTS idx_inst_hw_remarks_inst ON institute_homework_remarks(institution_id);
  `)
}

export async function GET(req: NextRequest) {
  try {
    await ensureHomeworkRemarksTable()
    const institutionId = (req.nextUrl.searchParams.get('institutionId') || '').trim()
    const homeworkId = (req.nextUrl.searchParams.get('homeworkId') || '').trim()

    if (!institutionId || !homeworkId) {
      return NextResponse.json(
        { success: false, error: 'institutionId and homeworkId query params are required' },
        { status: 400 }
      )
    }

    const res = await pool.query(
      `SELECT
        r.id,
        r.homework_id as "homeworkId",
        r.student_id as "studentId",
        COALESCE(NULLIF(s.name, ''), TRIM(CONCAT(COALESCE(s.first_name, ''), ' ', COALESCE(s.last_name, '')))) as "studentName",
        s.roll_no as "rollNo",
        r.status,
        r.remark,
        r.rating,
        r.updated_at as "updatedAt"
       FROM institute_homework_remarks r
       LEFT JOIN institute_students s ON s.id = r.student_id
       WHERE r.institution_id = $1 AND r.homework_id = $2
       ORDER BY s.roll_no ASC, r.created_at DESC`,
      [institutionId, homeworkId]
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

export async function POST(req: NextRequest) {
  try {
    await ensureHomeworkRemarksTable()
    const body = await req.json()
    const institutionId = String(body.institutionId || '').trim()
    const homeworkId = String(body.homeworkId || '').trim()
    const studentId = String(body.studentId || '').trim()

    if (!institutionId || !homeworkId || !studentId) {
      return NextResponse.json(
        { success: false, error: 'institutionId, homeworkId, and studentId are required' },
        { status: 400 }
      )
    }

    const res = await pool.query(
      `INSERT INTO institute_homework_remarks (
        institution_id, homework_id, student_id, status, remark, rating
      ) VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (homework_id, student_id)
      DO UPDATE SET
        status = EXCLUDED.status,
        remark = EXCLUDED.remark,
        rating = EXCLUDED.rating,
        updated_at = NOW()
      RETURNING
        id,
        institution_id as "institutionId",
        homework_id as "homeworkId",
        student_id as "studentId",
        status,
        remark,
        rating,
        updated_at as "updatedAt"`,
      [
        institutionId,
        homeworkId,
        studentId,
        String(body.status || 'Completed'),
        String(body.remark || ''),
        Number(body.rating || 5),
      ]
    )

    return NextResponse.json({
      success: true,
      message: 'Homework remark saved successfully',
      data: res.rows[0],
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
