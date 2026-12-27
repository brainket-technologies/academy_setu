import { NextRequest } from 'next/server'
import { handleFileUpload } from '@/lib/file-storage'

/**
 * POST /api/student/file/upload
 * Student App file upload endpoint (leave attachments, homework submissions, etc.).
 * Returns persistent full URL (/api/file/[id]).
 */
export async function POST(req: NextRequest) {
  return handleFileUpload(req)
}
