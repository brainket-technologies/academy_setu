'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function FeeReceiptDesignRedirectPage() {
  const router = useRouter()
  useEffect(() => {
    router.replace('/institute/fees-collection/invoice-design')
  }, [router])

  return (
    <div className="p-8 text-center text-slate-500 text-sm font-semibold">
      Redirecting to Fee Receipt Design in Fees Collection...
    </div>
  )
}
