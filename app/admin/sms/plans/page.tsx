'use client'

import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { Plus, Edit3, Trash2, Loader2, X, Search, MessageSquare, CheckCircle, ShieldCheck, Zap, Sparkles, Percent, Tag, IndianRupee } from 'lucide-react'
import { toast } from 'sonner'
import { DeleteConfirmationModal } from '@/components/DeleteConfirmationModal'

interface SmsPlan {
  id: string
  name: string
  min_quantity: number
  max_quantity: number
  sms_quantity: number
  rate_per_sms: number | string
  tax_percent: number | string
  amount: number | string
  tax_amount: number | string
  total_amount: number | string
  validity_days: number
  description?: string
  status: string
  created_at?: string
  updated_at?: string
}

export default function AdminSmsPlansPage() {
  const [plans, setPlans] = useState<SmsPlan[]>([])
  const [initialLoading, setInitialLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')

  // Modal States
  const [showModal, setShowModal] = useState(false)
  const [selectedPlan, setSelectedPlan] = useState<SmsPlan | null>(null)

  // Form States
  const [name, setName] = useState('')
  const [minQuantity, setMinQuantity] = useState('100')
  const [maxQuantity, setMaxQuantity] = useState('5000')
  const [smsQuantity, setSmsQuantity] = useState('1000')
  const [ratePerSms, setRatePerSms] = useState('0.20')
  const [taxPercent, setTaxPercent] = useState('10')
  const [validityDays, setValidityDays] = useState('365')
  const [description, setDescription] = useState('')
  const [status, setStatus] = useState('Active')
  const [submitting, setSubmitting] = useState(false)

  // Delete States
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  // Live calculation of rates
  const calculatedAmounts = useMemo(() => {
    const qty = Math.max(1, parseInt(smsQuantity) || 100)
    const rate = Math.max(0, parseFloat(ratePerSms) || 0.20)
    const tax = Math.max(0, parseFloat(taxPercent) || 10)

    const base = parseFloat((qty * rate).toFixed(2))
    const taxVal = parseFloat((base * (tax / 100)).toFixed(2))
    const total = parseFloat((base + taxVal).toFixed(2))

    return { base, taxVal, total }
  }, [smsQuantity, ratePerSms, taxPercent])

  const fetchPlans = useCallback(async (isInitial = false) => {
    if (isInitial) setInitialLoading(true)
    try {
      const params = new URLSearchParams()
      if (searchQuery) params.append('search', searchQuery)
      if (statusFilter && statusFilter !== 'All') params.append('status', statusFilter)

      const res = await fetch(`/api/admin/sms/plans?${params.toString()}`)
      const data = await res.json()
      if (data.success) {
        setPlans(data.data)
      } else {
        toast.error('Failed to load SMS plans')
      }
    } catch (err) {
      console.error(err)
      toast.error('Error fetching SMS plans')
    } finally {
      if (isInitial) setInitialLoading(false)
    }
  }, [searchQuery, statusFilter])

  useEffect(() => {
    fetchPlans(true)
  }, [statusFilter]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchPlans(false)
    }, 250)
    return () => clearTimeout(timer)
  }, [searchQuery, fetchPlans])

  const openModal = (planItem?: SmsPlan) => {
    if (planItem) {
      setSelectedPlan(planItem)
      setName(planItem.name)
      setMinQuantity(String(planItem.min_quantity || 100))
      setMaxQuantity(String(planItem.max_quantity || 5000))
      setSmsQuantity(String(planItem.sms_quantity || 1000))
      setRatePerSms(String(planItem.rate_per_sms || 0.20))
      setTaxPercent(String(planItem.tax_percent || 10))
      setValidityDays(String(planItem.validity_days || 365))
      setDescription(planItem.description || '')
      setStatus(planItem.status || 'Active')
    } else {
      setSelectedPlan(null)
      setName('')
      setMinQuantity('100')
      setMaxQuantity('5000')
      setSmsQuantity('1000')
      setRatePerSms('0.20')
      setTaxPercent('10')
      setValidityDays('365')
      setDescription('Instant transactional & OTP notifications with DLT approved header')
      setStatus('Active')
    }
    setShowModal(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return toast.error('Plan Name is required')

    const minQ = parseInt(minQuantity) || 100
    const maxQ = parseInt(maxQuantity) || 5000
    if (minQ < 1) return toast.error('Minimum quantity must be at least 1')
    if (maxQ < minQ) return toast.error('Maximum quantity must be greater than or equal to minimum quantity')

    setSubmitting(true)
    try {
      const url = selectedPlan ? `/api/admin/sms/plans/${selectedPlan.id}` : '/api/admin/sms/plans'
      const method = selectedPlan ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          min_quantity: minQ,
          max_quantity: maxQ,
          sms_quantity: parseInt(smsQuantity) || minQ,
          rate_per_sms: parseFloat(ratePerSms) || 0.20,
          tax_percent: parseFloat(taxPercent) || 10,
          validity_days: parseInt(validityDays) || 365,
          description: description.trim(),
          status
        })
      })

      const data = await res.json()
      if (data.success) {
        toast.success(selectedPlan ? 'SMS plan updated successfully' : 'SMS bundle plan created successfully')
        setShowModal(false)
        fetchPlans(false)
      } else {
        toast.error(data.error || 'Failed to save SMS plan')
      }
    } catch (err) {
      console.error(err)
      toast.error('An error occurred while saving')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteId) return
    setDeleteLoading(true)
    try {
      const res = await fetch(`/api/admin/sms/plans/${deleteId}`, { method: 'DELETE' })
      const data = await res.json()
      if (data.success) {
        toast.success('SMS plan deleted successfully')
        setPlans(prev => prev.filter(p => p.id !== deleteId))
        setDeleteId(null)
      } else {
        toast.error(data.error || 'Failed to delete plan')
      }
    } catch (err) {
      console.error(err)
      toast.error('Error deleting SMS plan')
    } finally {
      setDeleteLoading(false)
    }
  }

  return (
    <>
      {/* ── TOP HEADER & ACTION CONTROLS ── */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 mb-6 shadow-sm border border-slate-100 dark:border-slate-700 flex flex-col md:flex-row gap-4 md:items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shadow-xs">
            <MessageSquare className="w-6 h-6 stroke-[2]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-slate-850 dark:text-slate-100">SMS Bundle Plan Setup</h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200">
                Min: 100 • Max: 5000 • ₹0.20/SMS
              </span>
            </div>
            <p className="text-xs text-slate-400 dark:text-slate-500 font-medium mt-0.5">
              Configure SMS credit bundle packages with custom rates and tax for institutions to purchase
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search plans..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-slate-100 w-full sm:w-56"
            />
          </div>

          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer text-slate-700 dark:text-slate-200"
          >
            <option value="All">All Status</option>
            <option value="Active">Active Only</option>
            <option value="Inactive">Inactive Only</option>
          </select>

          <button
            onClick={() => openModal()}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-all shadow-md cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add SMS Plan
          </button>
        </div>
      </div>

      {/* ── METRIC STATS CARDS ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 flex items-center justify-center shrink-0">
            <Tag className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Configured Plans</div>
            <div className="text-xl font-black text-slate-800 dark:text-slate-100">{plans.length} Packages</div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/40 text-teal-600 flex items-center justify-center shrink-0">
            <IndianRupee className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Standard Rate</div>
            <div className="text-xl font-black text-teal-700 dark:text-teal-400">₹0.20 <span className="text-xs text-slate-400 font-bold">/ SMS</span></div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 flex items-center justify-center shrink-0">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">SMS Volume Range</div>
            <div className="text-xl font-black text-slate-800 dark:text-slate-100">100 – 5,000 <span className="text-xs text-slate-400 font-bold">SMS</span></div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-600 flex items-center justify-center shrink-0">
            <Percent className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Applicable Tax</div>
            <div className="text-xl font-black text-purple-700 dark:text-purple-400">10% <span className="text-xs text-slate-400 font-bold">GST</span></div>
          </div>
        </div>
      </div>

      {/* ── MAIN TABLE CARD ── */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden">
        {initialLoading ? (
          <div className="flex justify-center items-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
          </div>
        ) : plans.length === 0 ? (
          <div className="text-center py-20 text-slate-500 dark:text-slate-400">
            <MessageSquare className="w-12 h-12 mx-auto mb-3 text-slate-300 dark:text-slate-600 stroke-[1.5]" />
            <p className="font-semibold">No SMS plans configured yet.</p>
            <p className="text-xs mt-1 text-slate-400">Click &quot;Add SMS Plan&quot; above to create bundle packages for institutes.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600 dark:text-slate-300">
              <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400 font-bold uppercase text-[10px] tracking-wider border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="px-6 py-4 w-16 text-center">S.No.</th>
                  <th className="px-6 py-4">Plan Name &amp; Features</th>
                  <th className="px-6 py-4">Quantity Range</th>
                  <th className="px-6 py-4 text-center">Bundle Credits</th>
                  <th className="px-6 py-4 text-right">Rate / SMS</th>
                  <th className="px-6 py-4 text-right">Tax (%)</th>
                  <th className="px-6 py-4 text-right font-black">Total Price</th>
                  <th className="px-6 py-4 text-center">Validity</th>
                  <th className="px-6 py-4 text-center">Status</th>
                  <th className="px-6 py-4 text-center w-28">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700 font-medium">
                {plans.map((plan, idx) => {
                  const rate = parseFloat(String(plan.rate_per_sms || 0.20))
                  const tax = parseFloat(String(plan.tax_percent || 10))
                  const base = parseFloat(String(plan.amount || (plan.sms_quantity * rate)))
                  const total = parseFloat(String(plan.total_amount || (base + base * (tax / 100))))

                  return (
                    <tr key={plan.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                      <td className="px-6 py-4 text-center font-medium text-slate-400">{idx + 1}.</td>
                      <td className="px-6 py-4">
                        <div className="font-bold text-slate-800 dark:text-slate-200">{plan.name}</div>
                        <div className="text-xs text-slate-400 line-clamp-1 max-w-xs">{plan.description || 'Standard transactional SMS route'}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-800">
                          {plan.min_quantity.toLocaleString()} – {plan.max_quantity.toLocaleString()} SMS
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center font-black text-slate-800 dark:text-slate-100">
                        {plan.sms_quantity.toLocaleString()}
                      </td>
                      <td className="px-6 py-4 text-right font-bold text-slate-700 dark:text-slate-300">
                        ₹{rate.toFixed(2)}
                      </td>
                      <td className="px-6 py-4 text-right text-slate-500">
                        {tax}%
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="font-black text-emerald-600 dark:text-emerald-400 text-base">₹{total.toFixed(2)}</div>
                        <div className="text-[10px] text-slate-400">Base: ₹{base.toFixed(2)}</div>
                      </td>
                      <td className="px-6 py-4 text-center text-xs font-semibold text-slate-600 dark:text-slate-400">
                        {plan.validity_days} Days
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          plan.status === 'Active'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400'
                        }`}>
                          {plan.status}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => openModal(plan)}
                            className="p-1.5 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 rounded-lg transition-colors cursor-pointer"
                            title="Edit SMS Plan"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setDeleteId(plan.id)}
                            className="p-1.5 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg transition-colors cursor-pointer"
                            title="Delete SMS Plan"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── CREATE / EDIT SMS PLAN MODAL ── */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-800 rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 border border-slate-100 dark:border-slate-700 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center p-6 border-b border-slate-100 dark:border-slate-700">
              <div>
                <h2 className="font-bold text-lg text-slate-800 dark:text-slate-100 flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-indigo-600" />
                  <span>{selectedPlan ? 'Edit SMS Bundle Plan' : 'Create SMS Bundle Plan'}</span>
                </h2>
                <p className="text-xs text-slate-400 font-medium">Configure bundle quantity, rate, tax, and validity</p>
              </div>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-5 text-xs font-semibold text-slate-700 dark:text-slate-300">
              
              {/* PLAN NAME */}
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                  Plan Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Starter SMS Pack, School Growth Bundle, Mega Bulk"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-transparent dark:text-white font-bold"
                  required
                />
              </div>

              {/* MIN / MAX / BUNDLE QUANTITY */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/50">
                <div>
                  <label className="block text-[11px] font-bold text-indigo-900 dark:text-indigo-300 mb-1">
                    Min Quantity <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={minQuantity}
                    onChange={e => setMinQuantity(e.target.value)}
                    className="w-full px-3 py-2 border border-indigo-200 dark:border-indigo-800 rounded-xl text-sm font-bold bg-white dark:bg-slate-900"
                    required
                  />
                  <span className="text-[10px] text-indigo-600/80 mt-0.5 block">Standard: 100</span>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-indigo-900 dark:text-indigo-300 mb-1">
                    Max Quantity <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={maxQuantity}
                    onChange={e => setMaxQuantity(e.target.value)}
                    className="w-full px-3 py-2 border border-indigo-200 dark:border-indigo-800 rounded-xl text-sm font-bold bg-white dark:bg-slate-900"
                    required
                  />
                  <span className="text-[10px] text-indigo-600/80 mt-0.5 block">Standard: 5000</span>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-indigo-900 dark:text-indigo-300 mb-1">
                    Bundle SMS Credits <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={smsQuantity}
                    onChange={e => setSmsQuantity(e.target.value)}
                    className="w-full px-3 py-2 border border-indigo-200 dark:border-indigo-800 rounded-xl text-sm font-bold bg-white dark:bg-slate-900"
                    required
                  />
                  <span className="text-[10px] text-indigo-600/80 mt-0.5 block">Default Pack Size</span>
                </div>
              </div>

              {/* RATE PER SMS & TAX PERCENTAGE */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Rate per SMS (₹) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={ratePerSms}
                    onChange={e => setRatePerSms(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold bg-transparent dark:text-white"
                    required
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">User default: ₹0.20</span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Tax Percentage (%) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={taxPercent}
                    onChange={e => setTaxPercent(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold bg-transparent dark:text-white"
                    required
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">User default: 10%</span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Validity (Days) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={validityDays}
                    onChange={e => setValidityDays(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold bg-transparent dark:text-white"
                    required
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">e.g. 365 Days (1 Year)</span>
                </div>
              </div>

              {/* LIVE PRICING PREVIEW CARD */}
              <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
                <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                  <span>Price Calculation Breakdown</span>
                  <span className="text-teal-600 font-black">Live Preview</span>
                </div>

                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="text-slate-500">Base Cost ({smsQuantity || 0} SMS × ₹{parseFloat(ratePerSms || '0').toFixed(2)}):</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">₹{calculatedAmounts.base.toFixed(2)}</span>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">GST / Tax ({taxPercent}%):</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">+ ₹{calculatedAmounts.taxVal.toFixed(2)}</span>
                </div>

                <div className="border-t border-slate-200 dark:border-slate-700 pt-2 flex items-center justify-between">
                  <span className="font-black text-slate-800 dark:text-slate-100 text-sm">Total Institute Price:</span>
                  <span className="font-black text-emerald-600 dark:text-emerald-400 text-lg">₹{calculatedAmounts.total.toFixed(2)}</span>
                </div>
              </div>

              {/* STATUS & DESCRIPTION */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={e => setStatus(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-transparent dark:text-white cursor-pointer"
                  >
                    <option value="Active" className="dark:bg-slate-800">Active</option>
                    <option value="Inactive" className="dark:bg-slate-800">Inactive</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Description / Feature Highlights
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. DLT Approved, Instant Delivery, OTP"
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-transparent dark:text-white"
                  />
                </div>
              </div>

              {/* ACTIONS */}
              <div className="pt-4 flex justify-end gap-3 border-t border-slate-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-5 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold flex items-center gap-2 cursor-pointer shadow-md disabled:opacity-50"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{selectedPlan ? 'Update Plan' : 'Save SMS Plan'}</span>
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* ── DELETE CONFIRMATION MODAL ── */}
      {deleteId && (
        <DeleteConfirmationModal
          isOpen={true}
          onClose={() => setDeleteId(null)}
          onConfirm={handleDelete}
          title="Delete SMS Bundle Plan"
          description="Are you sure you want to delete this SMS bundle plan? Institutes will no longer be able to select or purchase this package."
          loading={deleteLoading}
        />
      )}
    </>
  )
}
