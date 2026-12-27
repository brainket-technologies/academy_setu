import { NextRequest, NextResponse } from 'next/server'

function compareSemver(a: string, b: string): number {
  const pa = a.split('.').map((n) => parseInt(n.replace(/\D/g, ''), 10) || 0)
  const pb = b.split('.').map((n) => parseInt(n.replace(/\D/g, ''), 10) || 0)
  const len = Math.max(pa.length, pb.length, 3)
  for (let i = 0; i < len; i++) {
    const va = pa[i] || 0
    const vb = pb[i] || 0
    if (va < vb) return -1
    if (va > vb) return 1
  }
  return 0
}

/**
 * GET /api/student/app-version
 * Query params: platform (android | ios), currentVersion (e.g. 1.0.0), buildNumber (e.g. 1)
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const platform = (searchParams.get('platform')?.trim() || 'android').toLowerCase()
  const currentVersion = searchParams.get('currentVersion')?.trim() || '1.0.0'

  const latestVersion = '1.0.1'
  const minVersion = '1.0.0'
  const updateAvailable = compareSemver(currentVersion, latestVersion) < 0
  const forceUpdate = compareSemver(currentVersion, minVersion) < 0

  const storeUrl =
    platform === 'ios'
      ? 'https://apps.apple.com/app/academy-setu-student/id0000000000'
      : 'https://play.google.com/store/apps/details?id=com.academysetu.student'

  return NextResponse.json({
    success: true,
    appVersion: {
      latestVersion,
      minVersion,
      forceUpdate,
      updateAvailable,
      releaseNotes: 'Bug fixes and performance improvements.',
      storeUrl,
    },
  })
}
