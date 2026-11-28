'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function OnlineManualRedirect() {
  const router = useRouter()
  useEffect(() => {
    router.replace('/institute/payment-settings/manual?tab=online-manual')
  }, [router])
  return null
}
