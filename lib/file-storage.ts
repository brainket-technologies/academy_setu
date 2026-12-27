import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'

const MAX_FILE_BYTES = 10 * 1024 * 1024 // 10 MB

export async function ensureUploadedFilesTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS uploaded_files (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      file_name VARCHAR(255) NOT NULL,
      mime_type VARCHAR(150) NOT NULL DEFAULT 'application/octet-stream',
      file_size INT NOT NULL DEFAULT 0,
      folder VARCHAR(100) DEFAULT 'general',
      uploaded_by VARCHAR(255) DEFAULT '',
      data BYTEA NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `)
}

function sanitizeFileName(name: string): string {
  const base = name.split(/[/\\]/).pop() || 'upload.bin'
  return base.replace(/[^a-zA-Z0-9._-]/g, '_')
}

export async function handleFileUpload(req: NextRequest) {
  try {
    await ensureUploadedFilesTable()

    const contentType = req.headers.get('content-type') || ''
    const origin = new URL(req.url).origin

    let fileName = ''
    let mimeType = 'application/octet-stream'
    let buffer: Buffer | null = null
    let folder = 'general'
    let uploadedBy = ''

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData()
      folder = String(formData.get('folder') || 'general').trim() || 'general'
      uploadedBy = String(formData.get('teacherId') || formData.get('studentId') || formData.get('uploadedBy') || '').trim()

      const candidateKeys = ['file', 'document', 'attachment', 'image', 'photo']
      let uploaded: File | null = null
      for (const k of candidateKeys) {
        const v = formData.get(k)
        if (v instanceof File) {
          uploaded = v
          break
        }
      }
      if (!uploaded) {
        for (const [, v] of formData.entries()) {
          if (v instanceof File) {
            uploaded = v
            break
          }
        }
      }

      if (!uploaded || uploaded.size === 0) {
        return NextResponse.json(
          { success: false, error: 'A non-empty file is required in multipart form-data (field: file)' },
          { status: 400 }
        )
      }

      if (uploaded.size > MAX_FILE_BYTES) {
        return NextResponse.json(
          { success: false, error: 'File size exceeds 10 MB limit' },
          { status: 400 }
        )
      }

      fileName = sanitizeFileName(uploaded.name || 'upload.bin')
      mimeType = uploaded.type || 'application/octet-stream'
      buffer = Buffer.from(await uploaded.arrayBuffer())
    } else {
      const body = await req.json().catch(() => ({}))
      folder = String(body.folder || 'general').trim() || 'general'
      uploadedBy = String(body.teacherId || body.studentId || body.uploadedBy || '').trim()
      const rawData = String(body.base64 || body.dataUrl || body.fileData || '').trim()

      if (!rawData) {
        return NextResponse.json(
          { success: false, error: 'Provide multipart/form-data (file) or JSON (fileName, base64/dataUrl)' },
          { status: 400 }
        )
      }

      let base64Payload = rawData
      const dataUrlMatch = /^data:([^;]+);base64,(.+)$/i.exec(rawData)
      if (dataUrlMatch) {
        mimeType = dataUrlMatch[1] || mimeType
        base64Payload = dataUrlMatch[2]
      }
      if (body.mimeType) mimeType = String(body.mimeType).trim()

      buffer = Buffer.from(base64Payload, 'base64')
      if (!buffer || buffer.length === 0) {
        return NextResponse.json({ success: false, error: 'Invalid or empty base64 file data' }, { status: 400 })
      }
      if (buffer.length > MAX_FILE_BYTES) {
        return NextResponse.json({ success: false, error: 'File size exceeds 10 MB limit' }, { status: 400 })
      }

      fileName = sanitizeFileName(String(body.fileName || 'upload.bin'))
    }

    const ins = await pool.query(
      `INSERT INTO uploaded_files (file_name, mime_type, file_size, folder, uploaded_by, data)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id::text AS id, created_at`,
      [fileName, mimeType, buffer.length, folder, uploadedBy, buffer]
    )

    const row = ins.rows[0]
    const filePath = `/api/file/${row.id}`
    const fullUrl = `${origin}${filePath}`

    return NextResponse.json({
      success: true,
      message: 'File uploaded successfully',
      path: filePath,
      url: fullUrl,
      fileUrl: fullUrl,
      fileName,
      file: {
        id: row.id,
        fileId: row.id,
        fileName,
        mimeType,
        fileSize: buffer.length,
        folder,
        uploadedBy: uploadedBy || null,
        path: filePath,
        url: fullUrl,
        fileUrl: fullUrl,
        createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
      },
    })
  } catch (err: any) {
    console.error('File upload error:', err)
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to upload file' },
      { status: 500 }
    )
  }
}
