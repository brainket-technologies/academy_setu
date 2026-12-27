import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { ensureOtherFeedbackTable, mapOtherFeedbackRow } from '@/lib/other-feedback-db'

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureOtherFeedbackTable()
    const { id } = await context.params
    const res = await pool.query(
      `SELECT *, TO_CHAR(created_at, 'YYYY-MM-DD') AS created_date
       FROM institute_other_feedbacks
       WHERE id::text = $1 AND user_type = 'teacher'
       LIMIT 1`,
      [id]
    )
    if (res.rows.length === 0) {
      return NextResponse.json({ success: false, error: 'Other feedback not found' }, { status: 404 })
    }
    return NextResponse.json({ success: true, data: mapOtherFeedbackRow(res.rows[0]) })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Internal server error' }, { status: 500 })
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureOtherFeedbackTable()
    const { id } = await context.params
    const body = await req.json().catch(() => ({}))

    let repliesSql = 'replies'
    let replyCountSql = 'reply_count'
    const params: any[] = [
      String(body.title || body.subject || ''),
      body.description !== undefined ? String(body.description) : null,
      String(body.status || ''),
    ]

    if (body.replyMessage) {
      const existing = await pool.query(
        `SELECT replies FROM institute_other_feedbacks WHERE id::text = $1 AND user_type = 'teacher' LIMIT 1`,
        [id]
      )
      if (existing.rows.length === 0) {
        return NextResponse.json({ success: false, error: 'Other feedback not found' }, { status: 404 })
      }
      const prev = Array.isArray(existing.rows[0].replies) ? existing.rows[0].replies : []
      const next = [
        ...prev,
        {
          sender: String(body.replySender || 'Admin'),
          message: String(body.replyMessage),
          repliedAt: new Date().toISOString(),
        },
      ]
      params.push(JSON.stringify(next), next.length, id)
      repliesSql = `$4::jsonb`
      replyCountSql = `$5`
    } else {
      params.push(id)
    }

    const idParam = body.replyMessage ? '$6' : '$4'
    const res = await pool.query(
      `UPDATE institute_other_feedbacks
       SET title = COALESCE(NULLIF($1, ''), title),
           description = COALESCE($2, description),
           status = COALESCE(NULLIF($3, ''), status),
           replies = ${repliesSql},
           reply_count = ${replyCountSql},
           updated_at = NOW()
       WHERE id::text = ${idParam} AND user_type = 'teacher'
       RETURNING *, TO_CHAR(created_at, 'YYYY-MM-DD') AS created_date`,
      params
    )

    if (res.rows.length === 0) {
      return NextResponse.json({ success: false, error: 'Other feedback not found' }, { status: 404 })
    }
    return NextResponse.json({ success: true, message: 'Other feedback updated', data: mapOtherFeedbackRow(res.rows[0]) })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureOtherFeedbackTable()
    const { id } = await context.params
    const res = await pool.query(
      `DELETE FROM institute_other_feedbacks WHERE id::text = $1 AND user_type = 'teacher' RETURNING id`,
      [id]
    )
    if (res.rows.length === 0) {
      return NextResponse.json({ success: false, error: 'Other feedback not found' }, { status: 404 })
    }
    return NextResponse.json({ success: true, message: 'Other feedback deleted' })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Internal server error' }, { status: 500 })
  }
}
