'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function GatewayRedirect() {
  const router = useRouter()
  useEffect(() => {
    router.replace('/institute/payment-settings/manual?tab=gateway')
  }, [router])
  return null
}
