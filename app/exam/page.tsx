import { redirect } from 'next/navigation'
import { fetchCurrentInstituteSlug } from '@/app/institute/actions'

export default async function ExamRootRedirectPage() {
  const slug = await fetchCurrentInstituteSlug()
  redirect(`/${slug}/exam`)
}
