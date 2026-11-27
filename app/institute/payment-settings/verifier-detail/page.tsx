'use client'

import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { fetchVerifiers } from '../actions'
import { RefreshCw } from 'lucide-react'

export default function GenericVerifierDetailPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchVerifiers().then(res => {
      if (res.success && res.data && res.data.length > 0) {
        router.replace(`/institute/payment-settings/verifiers/${res.data[0].id}`)
      } else {
        router.replace('/institute/payment-settings/manual')
      }
    }).catch(() => {
      router.replace('/institute/payment-settings/manual')
    })
  }, [router])

  return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3">
      <RefreshCw className="w-8 h-8 animate-spin text-teal-600" />
      <span className="text-xs font-bold text-slate-500">Redirecting to active verifier details...</span>
    </div>
  )
}
