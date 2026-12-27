import { NextRequest } from 'next/server'
import { handleFileUpload } from '@/lib/file-storage'

/**
 * POST /api/file/upload
 * Universal file upload endpoint (multipart/form-data or base64 JSON).
 * Returns persistent full URL (/api/file/[id]).
 */
export async function POST(req: NextRequest) {
  return handleFileUpload(req)
}
