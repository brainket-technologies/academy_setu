import { redirect } from 'next/navigation'
import { fetchCurrentInstituteSlug } from '@/app/institute/actions'

export default async function ExamAttemptRootRedirectPage({
  searchParams
}: {
  searchParams: Promise<{ id?: string }>
}) {
  const { id } = await searchParams
  const slug = await fetchCurrentInstituteSlug()
  redirect(`/${slug}/exam/attempt${id ? `?id=${id}` : ''}`)
}
