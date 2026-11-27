'use client'

import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { Plus, ShoppingCart, X, CheckCircle2, RefreshCw, MessageSquare, Zap, ShieldCheck, Tag, Clock } from 'lucide-react'
import Link from 'next/link'

interface SmsPlan {
  id: string
  name: string
  min_quantity: number
  max_quantity: number
  sms_quantity: number
  rate_per_sms: number | string
  tax_percent: number | string
  amount: number | string
  total_amount: number | string
  description?: string
  status: string
}

interface OrderRecord {
  id: string | number
  school_name?: string
  mobile_no?: string
  email?: string
  sms_quantity?: number
  quantity?: number
  amount: number | string
  status: string
  created_at?: string
  orderDate?: string
  tax?: string
  total?: number
  paidAmount?: number
  balance?: number
}

export default function SmsOrdersPage() {
  const [activeTab, setActiveTab] = useState<'current' | 'previous'>('current')
  const [plans, setPlans] = useState<SmsPlan[]>([])
  const [ordersList, setOrdersList] = useState<OrderRecord[]>([])
  const [loadingOrders, setLoadingOrders] = useState(true)

  // Buy SMS Modal
  const [buyModalOpen, setBuyModalOpen] = useState(false)
  const [selectedPlanId, setSelectedPlanId] = useState('')
  const [buyQuantity, setBuyQuantity] = useState('1000')
  const [submittingOrder, setSubmittingOrder] = useState(false)

  const [toastMsg, setToastMsg] = useState('')
  const [toastOpen, setToastOpen] = useState(false)

  // Fetch admin configured SMS plans
  const fetchPlans = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/sms/plans?status=Active')
      const data = await res.json()
      if (data.success && Array.isArray(data.data)) {
        setPlans(data.data)
        if (data.data.length > 0 && !selectedPlanId) {
          setSelectedPlanId(data.data[0].id)
          setBuyQuantity(String(data.data[0].sms_quantity || 1000))
        }
      }
    } catch (err) {
      console.error('Error fetching SMS plans:', err)
    }
  }, [selectedPlanId])

  // Fetch orders
  const fetchOrders = useCallback(async () => {
    setLoadingOrders(true)
    try {
      const res = await fetch('/api/admin/sms/orders')
      const data = await res.json()
      if (data.success && Array.isArray(data.data)) {
        setOrdersList(data.data)
      }
    } catch (err) {
      console.error('Error fetching SMS orders:', err)
    } finally {
      setLoadingOrders(false)
    }
  }, [])

  useEffect(() => {
    fetchPlans()
    fetchOrders()
  }, [fetchPlans, fetchOrders])

  // Selected plan derived
  const currentPlan = useMemo(() => {
    return plans.find(p => p.id === selectedPlanId) || plans[0] || {
      id: 'default',
      name: 'Standard SMS Pack',
      min_quantity: 100,
      max_quantity: 5000,
      sms_quantity: 1000,
      rate_per_sms: 0.20,
      tax_percent: 10,
      amount: 200,
      total_amount: 220
    }
  }, [plans, selectedPlanId])

  const rate = parseFloat(String(currentPlan.rate_per_sms || 0.20))
  const taxPercent = parseFloat(String(currentPlan.tax_percent || 10))

  const qty = parseInt(buyQuantity) || currentPlan.min_quantity || 100
  const subtotal = parseFloat((qty * rate).toFixed(2))
  const taxAmount = parseFloat((subtotal * (taxPercent / 100)).toFixed(2))
  const totalPayable = parseFloat((subtotal + taxAmount).toFixed(2))

  const handlePlanChange = (planId: string) => {
    setSelectedPlanId(planId)
    const found = plans.find(p => p.id === planId)
    if (found) {
      setBuyQuantity(String(found.sms_quantity || 1000))
    }
  }

  const handleProceedPay = async () => {
    const minQ = currentPlan.min_quantity || 100
    const maxQ = currentPlan.max_quantity || 5000

    if (qty < minQ) {
      alert(`Minimum purchase quantity is ${minQ} SMS.`)
      return
    }

    if (qty > maxQ) {
      alert(`Maximum purchase quantity for this bundle is ${maxQ} SMS.`)
      return
    }

    setSubmittingOrder(true)
    try {
      const res = await fetch('/api/admin/sms/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          school_name: 'Cosmopolitan Inter',
          mobile_no: '9876543210',
          email: 'admin@cosmopolitan.edu',
          sms_quantity: qty,
          amount: totalPayable,
          status: 'New Order'
        })
      })

      const data = await res.json()
      if (data.success) {
        setBuyModalOpen(false)
        setToastMsg(`SMS Order for ${qty.toLocaleString()} credits placed successfully! (₹${totalPayable.toFixed(2)})`)
        setToastOpen(true)
        setTimeout(() => setToastOpen(false), 3500)
        fetchOrders()
      } else {
        alert(data.error || 'Failed to place SMS order')
      }
    } catch (err) {
      console.error(err)
      alert('Error placing SMS order')
    } finally {
      setSubmittingOrder(false)
    }
  }

  // Filter current vs previous orders
  const currentOrders = useMemo(() => {
    return ordersList.filter(o => o.status === 'New Order' || o.status === 'Under Verification')
  }, [ordersList])

  const previousOrders = useMemo(() => {
    return ordersList.filter(o => o.status === 'Active' || o.status === 'Inactive')
  }, [ordersList])

  const activeOrders = activeTab === 'current' ? currentOrders : previousOrders

  return (
    <div className="flex flex-col gap-6 w-full pb-10 animate-in fade-in duration-300">

      {/* Header */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-black text-slate-800 dark:text-slate-100">SMS Orders &amp; Bundle Purchase</h1>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-50 text-teal-700 border border-teal-200">
              Cosmopolitan Inter
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">Purchase SMS credit bundles configured by Main Admin and monitor order history</p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/institute/sms/new-template"
            className="flex items-center gap-1.5 px-4 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-xl text-xs font-bold shadow-xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> New Template
          </Link>
          <button
            onClick={() => setBuyModalOpen(true)}
            className="flex items-center gap-1.5 px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-black shadow-md cursor-pointer transition-all active:scale-95"
          >
            <ShoppingCart className="w-4 h-4" /> Buy SMS Bundle
          </button>
        </div>
      </div>

      {/* Admin Bundle Plans Banner Showcase */}
      {plans.length > 0 && (
        <div className="bg-gradient-to-r from-teal-50 via-white to-indigo-50 dark:from-slate-800 dark:to-slate-850 p-5 rounded-3xl border border-teal-100 dark:border-slate-700 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-teal-600" />
              <h2 className="text-xs font-black text-slate-800 dark:text-slate-100 uppercase tracking-wider">
                Certified SMS Bundle Plans from Admin
              </h2>
            </div>
            <span className="text-[11px] text-teal-700 font-bold">Standard Rate: ₹0.20/SMS • 10% Tax</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {plans.map(p => {
              const r = parseFloat(String(p.rate_per_sms || 0.20))
              const t = parseFloat(String(p.tax_percent || 10))
              const tot = parseFloat(String(p.total_amount || (p.sms_quantity * r * (1 + t / 100))))

              return (
                <div
                  key={p.id}
                  onClick={() => {
                    handlePlanChange(p.id)
                    setBuyModalOpen(true)
                  }}
                  className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 hover:border-teal-500 shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-black text-slate-900 dark:text-slate-100">{p.name}</span>
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-100">
                        {p.sms_quantity.toLocaleString()} SMS
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 line-clamp-1">{p.description || 'DLT approved route with instant delivery'}</p>
                  </div>
                  <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-700 flex items-baseline justify-between">
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold block">Rate: ₹{r.toFixed(2)} + {t}% Tax</span>
                      <span className="text-sm font-black text-teal-700 dark:text-teal-400">₹{tot.toFixed(2)}</span>
                    </div>
                    <span className="text-[11px] font-bold text-teal-600 hover:underline">Select &amp; Buy →</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => setActiveTab('current')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer ${
            activeTab === 'current' ? 'bg-teal-600 text-white font-black' : 'bg-white border text-slate-600 hover:bg-slate-50'
          }`}
        >
          <span>Current Orders (New / Pending)</span>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${activeTab === 'current' ? 'bg-white/20 text-white' : 'bg-teal-50 text-teal-600'}`}>
            {currentOrders.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('previous')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer ${
            activeTab === 'previous' ? 'bg-teal-600 text-white font-black' : 'bg-white border text-slate-600 hover:bg-slate-50'
          }`}
        >
          <span>Activated / Previous Orders</span>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${activeTab === 'previous' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}`}>
            {previousOrders.length}
          </span>
        </button>
      </div>

      {/* Order table */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-sm">
        {loadingOrders ? (
          <div className="py-16 text-center flex flex-col items-center justify-center gap-3 text-slate-400">
            <RefreshCw className="w-6 h-6 animate-spin text-teal-600" />
            <span className="text-xs font-bold">Loading SMS orders...</span>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700 font-semibold text-xs">
            <table className="w-full text-center border-collapse">
              <thead className="bg-slate-50 dark:bg-slate-800/80 font-black text-slate-600 border-b">
                <tr>
                  <th className="px-4 py-4 w-16">S. No.</th>
                  <th className="px-4 py-4 text-left">Institute / School Name</th>
                  <th className="px-4 py-4">SMS Quantity</th>
                  <th className="px-4 py-4 text-right">Total Amount</th>
                  <th className="px-4 py-4 w-44">Order Date</th>
                  <th className="px-4 py-4 w-36">Status</th>
                </tr>
              </thead>
              <tbody>
                {activeOrders.map((item, idx) => {
                  const quantity = item.sms_quantity || item.quantity || 1000
                  const amount = parseFloat(String(item.amount || item.total || 0))
                  const orderDate = item.created_at ? new Date(item.created_at).toLocaleDateString('en-GB') : (item.orderDate || 'Today')

                  return (
                    <tr key={item.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/50 transition-colors font-semibold">
                      <td className="px-4 py-3.5 text-slate-500 font-medium">{idx + 1}.</td>
                      <td className="px-4 py-3.5 text-left font-bold text-slate-800 dark:text-slate-100">
                        {item.school_name || 'Cosmopolitan Inter'}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-slate-800 dark:text-slate-200">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs font-black">
                          {quantity.toLocaleString()} SMS
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right font-black text-teal-700 dark:text-teal-400 text-sm">
                        ₹{amount.toFixed(2)}
                      </td>
                      <td className="px-4 py-3.5 text-slate-500 font-medium whitespace-nowrap text-[11px]">
                        {orderDate}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase ${
                          item.status === 'Active'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : item.status === 'Under Verification'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                        }`}>
                          <Clock className="w-3 h-3" />
                          <span>{item.status}</span>
                        </span>
                      </td>
                    </tr>
                  )
                })}
                {activeOrders.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400 font-bold">
                      <MessageSquare className="w-9 h-9 mx-auto mb-2 text-slate-300 stroke-[1.5]" />
                      <p className="text-slate-600 text-sm">No SMS orders found in this tab.</p>
                      <button
                        onClick={() => setBuyModalOpen(true)}
                        className="mt-3 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
                      >
                        Buy SMS Bundle Now →
                      </button>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ===== BUY SMS BUNDLE MODAL ===== */}
      {buyModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-800 rounded-3xl w-full max-w-lg shadow-2xl border border-slate-200 dark:border-slate-700 animate-in zoom-in-95 duration-200 relative p-7 space-y-5 max-h-[90vh] overflow-y-auto">

            <button
              onClick={() => setBuyModalOpen(false)}
              className="absolute top-5 right-5 w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="border-b pb-3">
              <h2 className="text-base font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-teal-600" />
                <span>Purchase SMS Bundle</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Official SMS bundle plan configured by Admin with verified DLT routes
              </p>
            </div>

            {/* Admin Policy Banner */}
            <div className="bg-teal-50/70 border border-teal-200 rounded-2xl p-3.5 text-xs text-teal-900 space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-teal-700" />
                <span>Admin Approved Rate: ₹0.20 per SMS + 10% Tax</span>
              </div>
              <p className="text-[11px] text-teal-800 font-medium leading-relaxed">
                Purchase between Min. {currentPlan.min_quantity || 100} and Max. {currentPlan.max_quantity || 5000} SMS credits.
              </p>
            </div>

            {/* FORM FIELDS */}
            <div className="space-y-4 text-xs font-semibold text-slate-700 dark:text-slate-300">
              
              {/* SELECT PLAN */}
              <div className="flex flex-col gap-1.5">
                <label className="text-slate-600 dark:text-slate-400 font-bold">Select SMS Bundle Plan <span className="text-red-500">*</span></label>
                <select
                  value={selectedPlanId}
                  onChange={e => handlePlanChange(e.target.value)}
                  className="w-full px-4 py-2.5 border rounded-xl font-bold outline-none bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 focus:border-teal-500 cursor-pointer"
                >
                  {plans.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.sms_quantity.toLocaleString()} SMS • ₹{parseFloat(String(p.total_amount)).toFixed(2)})
                    </option>
                  ))}
                  {plans.length === 0 && (
                    <option value="default">Standard SMS Pack (1,000 SMS • ₹220.00)</option>
                  )}
                </select>
              </div>

              {/* QUANTITY INPUT */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-slate-600 dark:text-slate-400 font-bold">
                    SMS Credits to Purchase <span className="text-red-500">*</span>
                  </label>
                  <span className="text-[10px] text-slate-400 font-bold">
                    Allowed: {currentPlan.min_quantity || 100} – {currentPlan.max_quantity || 5000} SMS
                  </span>
                </div>
                <input
                  type="number"
                  min={currentPlan.min_quantity || 100}
                  max={currentPlan.max_quantity || 5000}
                  placeholder="Enter Quantity"
                  value={buyQuantity}
                  onChange={e => setBuyQuantity(e.target.value)}
                  className="w-full px-4 py-2.5 border rounded-xl font-black text-sm outline-none bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 focus:border-teal-500"
                />

                {/* Quick Presets */}
                <div className="flex items-center gap-2 pt-1 flex-wrap">
                  {[100, 500, 1000, 2000, 5000].map(q => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setBuyQuantity(q.toString())}
                      className={`px-3 py-1 rounded-lg text-[11px] font-black cursor-pointer transition-colors ${
                        qty === q
                          ? 'bg-teal-600 text-white'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {q.toLocaleString()} SMS
                    </button>
                  ))}
                </div>
              </div>

              {/* RATE & TAX BREAKDOWN */}
              <div className="bg-slate-50 dark:bg-slate-900/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Rate per SMS:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">₹{rate.toFixed(2)} / SMS</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Base Cost ({qty.toLocaleString()} SMS):</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">₹{subtotal.toFixed(2)}</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Tax ({taxPercent}%):</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">+ ₹{taxAmount.toFixed(2)}</span>
                </div>

                <div className="border-t border-slate-200 dark:border-slate-700 pt-2 flex items-center justify-between text-sm">
                  <span className="font-black text-slate-800 dark:text-slate-100">Total Payable Amount:</span>
                  <span className="font-black text-teal-700 dark:text-teal-400 text-base">₹{totalPayable.toFixed(2)}</span>
                </div>
              </div>

            </div>

            {/* ACTIONS */}
            <div className="pt-2 flex gap-3">
              <button
                type="button"
                onClick={() => setBuyModalOpen(false)}
                className="flex-1 py-3 border border-slate-200 text-slate-600 rounded-xl font-bold text-xs hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleProceedPay}
                disabled={submittingOrder}
                className="flex-2 py-3 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-black text-xs transition-all shadow-md cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {submittingOrder ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Placing Order...</span>
                  </>
                ) : (
                  <>
                    <ShoppingCart className="w-4 h-4" />
                    <span>Confirm &amp; Purchase (₹{totalPayable.toFixed(2)})</span>
                  </>
                )}
              </button>
            </div>

          </div>
        </div>
      )}

      {/* TOAST */}
      {toastOpen && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 animate-in slide-in-from-bottom-5 duration-300">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span className="text-xs font-bold">{toastMsg}</span>
        </div>
      )}

    </div>
  )
}
