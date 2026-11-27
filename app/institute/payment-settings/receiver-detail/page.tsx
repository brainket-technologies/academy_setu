'use client'

import React, { useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { fetchCashReceivers } from '../actions'
import { RefreshCw } from 'lucide-react'

function ReceiverDetailContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const id = searchParams.get('id')

  useEffect(() => {
    if (id) {
      router.replace(`/institute/payment-settings/receivers/${id}`)
    } else {
      fetchCashReceivers().then(res => {
        if (res.success && res.data && res.data.length > 0) {
          router.replace(`/institute/payment-settings/receivers/${res.data[0].id}`)
        } else {
          router.replace('/institute/payment-settings/offline')
        }
      }).catch(() => {
        router.replace('/institute/payment-settings/offline')
      })
    }
  }, [id, router])

  return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3">
      <RefreshCw className="w-8 h-8 animate-spin text-teal-600" />
      <span className="text-xs font-bold text-slate-500">Redirecting to receiver profile...</span>
    </div>
  )
}

export default function GenericReceiverDetailPage() {
  return (
    <Suspense fallback={
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3">
        <RefreshCw className="w-8 h-8 animate-spin text-teal-600" />
        <span className="text-xs font-bold text-slate-500">Loading...</span>
      </div>
    }>
      <ReceiverDetailContent />
    </Suspense>
  )
}
