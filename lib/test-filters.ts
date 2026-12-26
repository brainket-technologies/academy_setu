import { getSubjectMap, resolveSubjectByIdOrName } from '@/lib/class-section-resolver'

export type TimePeriodKey = 'all' | 'this_week' | 'this_month' | 'custom'

export const TEST_TIME_PERIOD_OPTIONS: Array<{ key: TimePeriodKey; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'this_week', label: 'This Week' },
  { key: 'this_month', label: 'This Month' },
  { key: 'custom', label: 'Custom Date' },
]

export function normalizeTimePeriod(raw?: string | null): TimePeriodKey {
  const val = (raw || '').trim().toLowerCase()
  if (val === 'this_week' || val === 'this week' || val === 'week') return 'this_week'
  if (val === 'this_month' || val === 'this month' || val === 'month') return 'this_month'
  if (val === 'custom' || val === 'custom_date' || val === 'custom date') return 'custom'
  return 'all'
}

export function getTimePeriodDateRange(input: {
  timePeriod?: string | null
  date?: string | null
  startDate?: string | null
  endDate?: string | null
}): { timePeriod: TimePeriodKey; startDate: string | null; endDate: string | null } {
  const timePeriod = normalizeTimePeriod(input.timePeriod)
  const now = new Date()

  if (timePeriod === 'this_week') {
    const day = now.getDay()
    const diffToMon = day === 0 ? -6 : 1 - day
    const mon = new Date(now)
    mon.setDate(now.getDate() + diffToMon)
    const sun = new Date(mon)
    sun.setDate(mon.getDate() + 6)
    return {
      timePeriod,
      startDate: mon.toISOString().slice(0, 10),
      endDate: sun.toISOString().slice(0, 10),
    }
  }

  if (timePeriod === 'this_month') {
    const y = now.getFullYear()
    const m = now.getMonth()
    const first = `${y}-${String(m + 1).padStart(2, '0')}-01`
    const lastDay = new Date(y, m + 1, 0).getDate()
    const last = `${y}-${String(m + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`
    return { timePeriod, startDate: first, endDate: last }
  }

  if (timePeriod === 'custom') {
    const date = (input.date || '').trim() || null
    const startDate = (input.startDate || '').trim() || date
    const endDate = (input.endDate || '').trim() || date
    return { timePeriod, startDate, endDate }
  }

  return { timePeriod: 'all', startDate: null, endDate: null }
}

export function filterByDateRange<T>(
  items: T[],
  getDate: (item: T) => string,
  range: { startDate: string | null; endDate: string | null }
): T[] {
  if (!range.startDate && !range.endDate) return items
  return items.filter((item) => {
    const d = (getDate(item) || '').slice(0, 10)
    if (!d) return false
    if (range.startDate && d < range.startDate) return false
    if (range.endDate && d > range.endDate) return false
    return true
  })
}

export async function buildTestFilterMetadata<T extends { subject: string }>(
  institutionId: string,
  allUnfilteredTests: T[],
  requested: { subjectId?: string | null; subject?: string | null }
) {
  const subjectMap = await getSubjectMap(institutionId)
  const rawSub = (requested.subject || '').trim()
  const cleanSub = rawSub.toLowerCase() === 'all' ? '' : rawSub
  const cleanSubId = (requested.subjectId || '').trim()

  const resolvedSub =
    cleanSubId || cleanSub
      ? await resolveSubjectByIdOrName(institutionId, {
          subjectId: cleanSubId || undefined,
          subject: cleanSub || undefined,
        })
      : null

  const seen = new Map<string, { subjectId: string | null; subject: string }>()
  for (const t of allUnfilteredTests) {
    const name = (t.subject || '').trim()
    if (!name) continue
    const key = name.toLowerCase()
    if (!seen.has(key)) {
      seen.set(key, {
        subjectId: subjectMap.get(key)?.id || null,
        subject: name,
      })
    }
  }

  return {
    subjectMap,
    resolvedSubjectId: resolvedSub?.subjectId || (cleanSubId || null),
    resolvedSubjectName: resolvedSub?.subjectName || cleanSub || 'All',
    subjectOptions: [{ subjectId: null, subject: 'All' }, ...Array.from(seen.values())],
  }
}
