import React from 'react'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Candidate Online Assessment Portal | CBT Examination Engine',
  description: 'Official student online computer-based examination portal powered by Academy Setu CBT Engine.'
}

export default function ExamLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex flex-col font-sans selection:bg-indigo-500 selection:text-white">
      {children}
    </div>
  )
}
