'use server'

import { getSession } from '@/lib/session'

export async function fetchInstituteName() {
  const session = await getSession('institute_session')
  return session?.name || 'Name'
}

export async function fetchCurrentInstituteSlug(): Promise<string> {
  const session = await getSession('institute_session')
  const institutionId = session?.userId
  try {
    const { default: pool } = await import('@/lib/db')
    if (institutionId && institutionId !== 'default_institution') {
      const res = await pool.query(
        'SELECT slug FROM institute_website_settings WHERE institution_id = $1 LIMIT 1',
        [institutionId]
      )
      if (res.rows[0]?.slug) return res.rows[0].slug
    }
    const fallback = await pool.query(
      'SELECT slug FROM institute_website_settings ORDER BY updated_at DESC LIMIT 1'
    )
    if (fallback.rows[0]?.slug) return fallback.rows[0].slug
  } catch (err) {
    console.error('Error fetching institute slug:', err)
  }
  return 'cosmopolitan-inter'
}

export async function fetchCurrentInstituteInfo() {
  const session = await getSession('institute_session')
  if (!session?.userId) return null
  return {
    id: session.userId,
    name: session.name,
    email: session.email,
    role: session.role
  }
}

export async function fetchStatesDistricts() {
  const session = await getSession('institute_session')
  if (!session?.userId) return { success: false, error: 'Unauthorized' }
  
  try {
    const { default: pool } = await import('@/lib/db')
    const res = await pool.query('SELECT state_name, districts FROM states_districts ORDER BY state_name ASC')
    const formattedData = res.rows.map(row => ({
      state: row.state_name,
      districts: row.districts || []
    }))
    return { success: true, data: formattedData }
  } catch(err: any) {
    return { success: false, error: err.message }
  }
}
