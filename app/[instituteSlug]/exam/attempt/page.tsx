import { notFound } from 'next/navigation'
import { fetchPublicWebsiteBySlug } from '@/app/institute/website/actions'
import CBTExamAttemptClient from '@/components/exam/CBTExamAttemptClient'
import type { Metadata } from 'next'

export async function generateMetadata({
  params
}: {
  params: Promise<{ instituteSlug: string }>
}): Promise<Metadata> {
  const { instituteSlug } = await params
  const res = await fetchPublicWebsiteBySlug(instituteSlug)
  const title = res.data?.settings?.website_title || 'Cosmopolitan Inter College'
  return {
    title: `Active Examination Session | ${title}`,
    description: `Active student computer-based test (CBT) assessment window for ${title}.`
  }
}

export default async function InstituteExamAttemptPage({
  params
}: {
  params: Promise<{ instituteSlug: string }>
}) {
  const { instituteSlug } = await params
  const res = await fetchPublicWebsiteBySlug(instituteSlug)
  const settings = res.data?.settings || {}
  const schoolName = settings.website_title || 'Cosmopolitan Inter College'

  return (
    <CBTExamAttemptClient
      instituteSlug={instituteSlug}
      schoolName={schoolName}
    />
  )
}
