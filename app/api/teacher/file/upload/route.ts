import { NextRequest } from 'next/server'
import { handleFileUpload } from '@/lib/file-storage'

/**
 * POST /api/teacher/file/upload
 * Teacher App multipart/form-data file/image upload endpoint (gate pass visitor photo, homework, complaints, etc.).
 * Returns persistent relative path (/api/file/[id]) and full url.
 */
export async function POST(req: NextRequest) {
  return handleFileUpload(req)
}
