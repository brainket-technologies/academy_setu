import { notFound } from 'next/navigation'
import { fetchPublicWebsiteBySlug } from '@/app/institute/website/actions'
import StudentExamPortalClient from '@/components/exam/StudentExamPortalClient'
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
    title: `Candidate Online Assessment Portal | ${title}`,
    description: `Official student online computer-based examination portal powered by Academy Setu CBT Engine for ${title}.`
  }
}

export default async function InstituteExamPortalPage({
  params
}: {
  params: Promise<{ instituteSlug: string }>
}) {
  const { instituteSlug } = await params
  const res = await fetchPublicWebsiteBySlug(instituteSlug)
  
  // If not found in DB, we still provide a fallback with this instituteSlug so exams work cleanly
  const settings = res.data?.settings || {}
  const schoolName = settings.website_title || 'Cosmopolitan Inter College'
  const logoUrl = settings.logo_url || ''

  return (
    <StudentExamPortalClient
      instituteSlug={instituteSlug}
      schoolName={schoolName}
      logoUrl={logoUrl}
    />
  )
}
