import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { ensureUploadedFilesTable } from '@/lib/file-storage'

/**
 * GET /api/file/[id]
 * Serves an uploaded file stored in PostgreSQL uploaded_files table.
 */
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureUploadedFilesTable()
    const { id } = await context.params
    const fileId = (id || '').trim()

    if (!fileId) {
      return NextResponse.json({ success: false, error: 'File ID is required' }, { status: 400 })
    }

    const res = await pool.query(
      `SELECT file_name, mime_type, data
       FROM uploaded_files
       WHERE id::text = $1
       LIMIT 1`,
      [fileId]
    )

    if (res.rows.length === 0) {
      return NextResponse.json({ success: false, error: 'File not found' }, { status: 404 })
    }

    const row = res.rows[0]
    const bytes = Buffer.isBuffer(row.data) ? row.data : Buffer.from(row.data)

    return new NextResponse(new Uint8Array(bytes), {
      status: 200,
      headers: {
        'Content-Type': row.mime_type || 'application/octet-stream',
        'Content-Disposition': `inline; filename="${row.file_name || 'file'}"`,
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    })
  } catch (err: any) {
    console.error('GET /api/file/[id] error:', err)
    return NextResponse.json({ success: false, error: err?.message || 'Failed to read file' }, { status: 500 })
  }
}
