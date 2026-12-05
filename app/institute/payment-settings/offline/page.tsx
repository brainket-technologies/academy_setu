'use client'

import React, { useState, useEffect, useMemo } from 'react'
import {
  Search, Trash2, CheckCircle2, User, Plus, RefreshCw, AlertCircle,
  ShieldCheck, Wallet, ArrowUpRight, Calendar, Filter, RotateCcw,
  Clock, Check, Coins, FileText, Printer, ExternalLink, X, Eye
} from 'lucide-react'
import Link from 'next/link'
import {
  fetchStaffForReceivers,
  fetchCashReceivers,
  fetchVerifiers,
  fetchReceiverById,
  fetchVerificationQueue,
  saveCashReceiver,
  deleteCashReceiver,
  StaffOption,
  VerifierRecord,
  CashReceiverRecord,
  ReceiverDetailRecord,
  CashVerificationItem
} from '../actions'

export default function OfflinePaymentSetupPage() {
  const [receivers, setReceivers] = useState<CashReceiverRecord[]>([])
  const [staffOptions, setStaffOptions] = useState<StaffOption[]>([])
  const [verifiers, setVerifiers] = useState<VerifierRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  // Toggle & Form States
  const [acceptCash, setAcceptCash] = useState(true)
  const [selectedStaffId, setSelectedStaffId] = useState('')
  const [receiverRole, setReceiverRole] = useState('')
  const [receiverName, setReceiverName] = useState('')
  const [feeType, setFeeType] = useState('All Fee')

  // Selected Collector for Profile & Date-wise Cash Holding View
  const [selectedCollectorId, setSelectedCollectorId] = useState<string>('')
  const [collectorDetail, setCollectorDetail] = useState<ReceiverDetailRecord | null>(null)
  const [collectorTxs, setCollectorTxs] = useState<CashVerificationItem[]>([])
  const [allCashTxs, setAllCashTxs] = useState<CashVerificationItem[]>([])
  const [loadingCollector, setLoadingCollector] = useState<boolean>(false)

  // Date and filter states for collector profile
  const [datePreset, setDatePreset] = useState<'all' | 'today' | 'yesterday' | 'week' | 'month' | 'custom'>('all')
  const [customStartDate, setCustomStartDate] = useState<string>('')
  const [customEndDate, setCustomEndDate] = useState<string>('')
  const [collectorSearch, setCollectorSearch] = useState<string>('')
  const [collectorFeeFilter, setCollectorFeeFilter] = useState<string>('All')
  const [collectorStatusTab, setCollectorStatusTab] = useState<'ALL' | 'PENDING' | 'VERIFIED'>('ALL')

  // Voucher preview modal
  const [selectedVoucher, setSelectedVoucher] = useState<CashVerificationItem | null>(null)

  // Notification Toast
  const [toastMsg, setToastMsg] = useState('')
  const [toastOpen, setToastOpen] = useState(false)

  // Load collector detailed profile and transactions
  const loadCollectorProfile = async (id: string) => {
    if (!id) return
    try {
      setLoadingCollector(true)
      const res = await fetchReceiverById(id)
      if (res.success && res.receiver) {
        setCollectorDetail(res.receiver)
        setCollectorTxs(res.transactions || [])
      }
    } catch (e) {
      console.error('loadCollectorProfile error:', e)
    } finally {
      setLoadingCollector(false)
    }
  }

  // Load initial data
  const loadData = async () => {
    try {
      setLoading(true)
      const [staffRes, recRes, verRes, queueRes] = await Promise.all([
        fetchStaffForReceivers(),
        fetchCashReceivers(),
        fetchVerifiers(),
        fetchVerificationQueue()
      ])

      if (queueRes.success && queueRes.data) {
        const cashOnly = queueRes.data.filter(item => {
          const bank = (item.bankName || '').toLowerCase().trim()
          const acc = (item.bankAccountNo || '').toLowerCase().trim()
          const notes = (item.notes || '').toLowerCase()
          return bank === 'cash in hand' || acc === 'n/a' || acc === '' || notes.includes('desk counter cash') || notes.includes('cash collection')
        })
        setAllCashTxs(cashOnly)
      }

      if (staffRes.success && staffRes.data) {
        setStaffOptions(staffRes.data)
      }
      if (recRes.success && recRes.data) {
        setReceivers(recRes.data)
        if (recRes.data.length > 0) {
          const targetId = selectedCollectorId && recRes.data.some(r => r.id === selectedCollectorId)
            ? selectedCollectorId
            : recRes.data[0].id
          setSelectedCollectorId(targetId)
          loadCollectorProfile(targetId)
        } else {
          setSelectedCollectorId('')
          setCollectorDetail(null)
          setCollectorTxs([])
        }
      }
      if (verRes.success && verRes.data) {
        setVerifiers(verRes.data)
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  // When staff selection changes, auto-populate role and name
  const handleStaffChange = (staffId: string) => {
    setSelectedStaffId(staffId)
    const found = staffOptions.find(s => s.id === staffId)
    if (found) {
      setReceiverName(found.name)
      setReceiverRole(found.role)
    } else {
      setReceiverName('')
      setReceiverRole('')
    }
  }

  const handleAddNew = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()

    if (!receiverName || !receiverRole || !feeType) {
      alert('Please select an existing staff member as receiver and specify the fee type.')
      return
    }

    setSubmitting(true)
    try {
      const res = await saveCashReceiver({
        receiverName,
        receiverRole,
        staffId: selectedStaffId,
        bankName: 'Cash In Hand',
        bankAccountNo: 'N/A',
        bankIfsc: '',
        feeType,
        status: 'Active'
      })

      if (res.success) {
        setToastMsg(`Cash receiver "${receiverName}" configured successfully!`)
        setToastOpen(true)
        setTimeout(() => setToastOpen(false), 3000)

        // Reset inputs
        setSelectedStaffId('')
        setReceiverName('')
        setReceiverRole('')
        setFeeType('All Fee')
        loadData()
      } else {
        alert(res.error || 'Failed to save receiver')
      }
    } catch (err: any) {
      alert(err.message || 'Error creating receiver')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id: string, name: string) => {
    if (confirm(`Are you sure you want to remove ${name} as cash receiver?`)) {
      try {
        const res = await deleteCashReceiver(id)
        if (res.success) {
          setToastMsg(`Receiver "${name}" removed.`)
          setToastOpen(true)
          setTimeout(() => setToastOpen(false), 2500)
          loadData()
        } else {
          alert(res.error || 'Failed to delete receiver')
        }
      } catch (e: any) {
        alert(e.message || 'Error deleting receiver')
      }
    }
  }

  // Helper: parse date from transaction
  const getTxDate = (t: CashVerificationItem): Date | null => {
    if (t.rawDate) {
      const d = new Date(t.rawDate)
      if (!isNaN(d.getTime())) return d
    }
    if (t.collectionDate) {
      const parts = t.collectionDate.split('/')
      if (parts.length === 3) {
        return new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0]))
      }
      const d = new Date(t.collectionDate)
      if (!isNaN(d.getTime())) return d
    }
    return null
  }

  // Date match helper
  const isMatchingDate = (t: CashVerificationItem, preset: string, customStart: string, customEnd: string): boolean => {
    if (preset === 'all' && !customStart && !customEnd) return true
    const d = getTxDate(t)
    if (!d) return true

    const now = new Date()
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0)
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999)

    if (preset === 'today') {
      return d >= startOfToday && d <= endOfToday
    }
    if (preset === 'yesterday') {
      const startOfYesterday = new Date(startOfToday)
      startOfYesterday.setDate(startOfYesterday.getDate() - 1)
      const endOfYesterday = new Date(startOfToday)
      endOfYesterday.setMilliseconds(-1)
      return d >= startOfYesterday && d <= endOfYesterday
    }
    if (preset === 'week') {
      const startOfWeek = new Date(startOfToday)
      startOfWeek.setDate(startOfWeek.getDate() - 7)
      return d >= startOfWeek && d <= endOfToday
    }
    if (preset === 'month') {
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0)
      return d >= startOfMonth && d <= endOfToday
    }
    if (preset === 'custom') {
      if (customStart) {
        const s = new Date(customStart)
        s.setHours(0, 0, 0, 0)
        if (d < s) return false
      }
      if (customEnd) {
        const e = new Date(customEnd)
        e.setHours(23, 59, 59, 999)
        if (d > e) return false
      }
      return true
    }
    return true
  }

  // Filtered transactions for the active collector
  const filteredCollectorTxs = useMemo(() => {
    return collectorTxs.filter(t => {
      // 1. Status Tab filter
      if (collectorStatusTab === 'PENDING' && t.status !== 'Pending') return false
      if (collectorStatusTab === 'VERIFIED' && t.status !== 'Verified & Deposited') return false

      // 2. Fee Head Filter
      if (collectorFeeFilter !== 'All' && t.feeType !== collectorFeeFilter) return false

      // 3. Search query
      if (collectorSearch.trim()) {
        const q = collectorSearch.toLowerCase().trim()
        const matchStudent = (t.studentName || '').toLowerCase().includes(q)
        const matchReceipt = (t.receiptNo || '').toLowerCase().includes(q)
        const matchFee = (t.feeType || '').toLowerCase().includes(q)
        const matchNotes = (t.notes || '').toLowerCase().includes(q)
        if (!matchStudent && !matchReceipt && !matchFee && !matchNotes) return false
      }

      // 4. Date matching
      return isMatchingDate(t, datePreset, customStartDate, customEndDate)
    })
  }, [collectorTxs, collectorStatusTab, collectorFeeFilter, collectorSearch, datePreset, customStartDate, customEndDate])

  // Dynamic Boxes of Cash Holding
  const cashHoldingBoxes = useMemo(() => {
    let holdingPending = 0
    let pendingCount = 0
    let verifiedCash = 0
    let verifiedCount = 0
    let todayCash = 0
    let todayCount = 0
    let totalRangeCash = 0

    // Today's holding across all transactions
    collectorTxs.forEach(t => {
      const amt = Number(t.amount) || 0
      if (isMatchingDate(t, 'today', '', '')) {
        todayCash += amt
        todayCount++
      }
    })

    // Filtered range metrics
    filteredCollectorTxs.forEach(t => {
      const amt = Number(t.amount) || 0
      totalRangeCash += amt
      if (t.status === 'Pending') {
        holdingPending += amt
        pendingCount++
      } else if (t.status === 'Verified & Deposited') {
        verifiedCash += amt
        verifiedCount++
      }
    })

    return {
      holdingPending,
      pendingCount,
      todayCash,
      todayCount,
      verifiedCash,
      verifiedCount,
      totalRangeCash,
      totalCount: filteredCollectorTxs.length
    }
  }, [collectorTxs, filteredCollectorTxs])

  const uniqueCollectorFeeTypes = useMemo(() => {
    const s = new Set<string>()
    collectorTxs.forEach(t => {
      if (t.feeType) s.add(t.feeType)
    })
    return Array.from(s)
  }, [collectorTxs])

  const hasCollectorFilters = collectorSearch !== '' || collectorFeeFilter !== 'All' || datePreset !== 'all' || customStartDate !== '' || customEndDate !== '' || collectorStatusTab !== 'ALL'

  const handleResetCollectorFilters = () => {
    setCollectorSearch('')
    setCollectorFeeFilter('All')
    setDatePreset('all')
    setCustomStartDate('')
    setCustomEndDate('')
    setCollectorStatusTab('ALL')
  }

  // Filter for management table
  const filteredReceivers = receivers.filter(r =>
    r.receiverName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.receiverRole.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.feeType.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const totalCashPending = receivers.reduce((sum, r) => sum + (r.walletBalance || 0), 0)

  const cashKpiSummary = useMemo(() => {
    const now = new Date()
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const startOfYesterday = new Date(startOfToday)
    startOfYesterday.setDate(startOfYesterday.getDate() - 1)
    const startOfWeek = new Date(startOfToday)
    startOfWeek.setDate(startOfWeek.getDate() - 7)
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

    let pending = 0
    let verified = 0
    let pendingCount = 0
    let verifiedCount = 0

    allCashTxs.forEach(t => {
      if (datePreset !== 'all') {
        const txDate = t.rawDate ? new Date(t.rawDate) : (() => {
          const parts = (t.collectionDate || '').split('/')
          return parts.length === 3 ? new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0])) : null
        })()
        if (txDate && !isNaN(txDate.getTime())) {
          if (datePreset === 'today' && txDate < startOfToday) return
          if (datePreset === 'yesterday' && (txDate < startOfYesterday || txDate >= startOfToday)) return
          if (datePreset === 'week' && txDate < startOfWeek) return
          if (datePreset === 'month' && txDate < startOfMonth) return
        }
      }
      if (t.status === 'Pending') {
        pending += t.amount
        pendingCount++
      } else if (t.status === 'Verified & Deposited') {
        verified += t.amount
        verifiedCount++
      }
    })

    return {
      total: pending + verified,
      pending,
      verified,
      totalCount: pendingCount + verifiedCount,
      pendingCount,
      verifiedCount
    }
  }, [allCashTxs, datePreset])

  return (
    <div className="flex flex-col gap-6 w-full pb-10 animate-in fade-in duration-300">
      
      {/* Header */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-black text-slate-800 dark:text-slate-100">Cash Payment Setup</h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200">
              Offline Cash Management
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">Configure desk collections, assign staff cashiers, and route collected cash to cash verifiers for audit and deposit</p>
        </div>

        {/* Cash Status Indicator */}
        <div className="flex items-center gap-2 px-4 py-2 bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-300/60 rounded-xl text-xs font-bold shadow-2xs">
          <Wallet className="w-4 h-4 text-amber-600" />
          <span>Pending Verifier Deposit: ₹{Math.round(totalCashPending).toLocaleString('en-IN')}/-</span>
        </div>
      </div>

      {/* Summary KPI Cards (Total Cash, Cash In Hand, Verified Cash with On-Box Filter) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 flex items-center justify-center font-bold shrink-0">
                <Coins className="w-4.5 h-4.5" />
              </div>
              <span className="text-[11px] font-black text-slate-400 uppercase tracking-wider">Total Cash</span>
            </div>
            <select
              value={datePreset}
              onChange={e => setDatePreset(e.target.value as any)}
              className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-[11px] font-bold text-slate-700 dark:text-slate-200 outline-none focus:border-teal-500 cursor-pointer"
            >
              <option value="all">All Time</option>
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="week">Last 7 Days</option>
              <option value="month">This Month</option>
            </select>
          </div>
          <p className="text-xl font-black text-slate-800 dark:text-slate-100">
            ₹{Math.round(cashKpiSummary.total).toLocaleString('en-IN')}/-
          </p>
          <span className="text-[10.5px] font-semibold text-slate-400 block">
            {cashKpiSummary.totalCount} total cash vouchers
          </span>
        </div>

        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center font-bold shrink-0">
                <Wallet className="w-4.5 h-4.5" />
              </div>
              <span className="text-[11px] font-black text-slate-400 uppercase tracking-wider">Cash In Hand (Pending)</span>
            </div>
            <select
              value={datePreset}
              onChange={e => setDatePreset(e.target.value as any)}
              className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-[11px] font-bold text-slate-700 dark:text-slate-200 outline-none focus:border-teal-500 cursor-pointer"
            >
              <option value="all">All Time</option>
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="week">Last 7 Days</option>
              <option value="month">This Month</option>
            </select>
          </div>
          <p className="text-xl font-black text-amber-600">
            ₹{Math.round(cashKpiSummary.pending).toLocaleString('en-IN')}/-
          </p>
          <span className="text-[10.5px] font-semibold text-amber-600/80 block">
            {cashKpiSummary.pendingCount} vouchers awaiting verification
          </span>
        </div>

        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center font-bold shrink-0">
                <CheckCircle2 className="w-4.5 h-4.5" />
              </div>
              <span className="text-[11px] font-black text-slate-400 uppercase tracking-wider">Verified Cash</span>
            </div>
            <select
              value={datePreset}
              onChange={e => setDatePreset(e.target.value as any)}
              className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-[11px] font-bold text-slate-700 dark:text-slate-200 outline-none focus:border-teal-500 cursor-pointer"
            >
              <option value="all">All Time</option>
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="week">Last 7 Days</option>
              <option value="month">This Month</option>
            </select>
          </div>
          <p className="text-xl font-black text-emerald-600">
            ₹{Math.round(cashKpiSummary.verified).toLocaleString('en-IN')}/-
          </p>
          <span className="text-[10.5px] font-semibold text-emerald-600/80 block">
            {cashKpiSummary.verifiedCount} vouchers verified &amp; cleared
          </span>
        </div>
      </div>

      {/* Configuration Card Form */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-xs space-y-6">
        
        {/* Toggle Cash Switch */}
        <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-900/60 p-4 border border-slate-200 dark:border-slate-700 rounded-2xl">
          <div className="flex items-center gap-3">
            <button 
              type="button" 
              onClick={() => setAcceptCash(!acceptCash)}
              className={`w-11 h-6 rounded-full relative transition-colors cursor-pointer ${acceptCash ? 'bg-teal-600' : 'bg-slate-300 dark:bg-slate-600'}`}
            >
              <div className={`w-5 h-5 bg-white rounded-full absolute top-0.5 transition-all shadow-sm ${acceptCash ? 'left-5.5' : 'left-0.5'}`}></div>
            </button>
            <div>
              <span className="text-xs font-black text-[#1b3a60] dark:text-slate-200">Are You Accept Offline Cash Payment?</span>
              <p className="text-[11px] text-slate-400 font-medium">When enabled, front desk cashiers can collect student fees in cash and issue printed receipts.</p>
            </div>
          </div>
          <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${acceptCash ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-500'}`}>
            {acceptCash ? 'Cash Enabled' : 'Cash Disabled'}
          </span>
        </div>

        {/* Create Receiver Inputs */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-700 pb-2">
            <User className="w-4 h-4 text-teal-600" />
            <h3 className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider">
              Add New Cash Receiver From Existing Staff
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-semibold text-slate-700 dark:text-slate-200">
            
            {/* 1. Select Receiver from existing staff */}
            <div className="flex flex-col gap-1.5">
              <label className="text-slate-600 dark:text-slate-300 font-bold flex items-center justify-between">
                <span>Select Receiver (Staff) *</span>
                <span className="text-[10px] text-teal-600 font-normal">Existing Staff</span>
              </label>
              <select 
                value={selectedStaffId} 
                onChange={e => handleStaffChange(e.target.value)} 
                className="w-full px-3.5 py-2.5 border rounded-xl bg-white dark:bg-slate-900 outline-none focus:border-teal-500 font-bold text-xs"
                required
              >
                <option value="">-- Choose Existing Staff Member --</option>
                {staffOptions.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.role} - {s.type})
                  </option>
                ))}
              </select>
            </div>

            {/* 2. Receiver Role */}
            <div className="flex flex-col gap-1.5">
              <label className="text-slate-600 dark:text-slate-300 font-bold">Select Receiver Role *</label>
              <select 
                value={receiverRole} 
                onChange={e => setReceiverRole(e.target.value)} 
                className="w-full px-3.5 py-2.5 border rounded-xl bg-white dark:bg-slate-900 outline-none focus:border-teal-500 font-semibold text-xs"
              >
                <option value="">Select an option</option>
                <option value="Chief Cashier">Chief Cashier</option>
                <option value="Senior Accountant">Senior Accountant</option>
                <option value="Accounts Executive">Accounts Executive</option>
                <option value="Front Desk Cashier">Front Desk Cashier</option>
                <option value="Teacher">Teacher</option>
                <option value="Employee">Employee</option>
                <option value="Principal / Admin">Principal / Admin</option>
              </select>
            </div>

            {/* 3. Select Fee Type */}
            <div className="flex flex-col gap-1.5">
              <label className="text-slate-600 dark:text-slate-300 font-bold">Select Fee Type *</label>
              <select 
                value={feeType} 
                onChange={e => setFeeType(e.target.value)} 
                className="w-full px-3.5 py-2.5 border rounded-xl bg-white dark:bg-slate-900 outline-none focus:border-teal-500 font-semibold text-xs"
              >
                <option value="All Fee">All Fee Types</option>
                <option value="Class Fee">Class / Tuition Fee</option>
                <option value="Admission Fee">Admission Fee</option>
                <option value="Library Fee">Library Fee</option>
                <option value="Hostel Fee">Hostel Fee</option>
                <option value="Transport Fee">Transportation Fee</option>
                <option value="Exam Fee">Exam Fee</option>
              </select>
            </div>

          </div>
        </div>

        {/* Form buttons */}
        <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-700 pt-4">
          <button 
            type="button" 
            onClick={() => handleAddNew()}
            disabled={submitting}
            className="flex items-center gap-2 px-6 py-2.5 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
          >
            {submitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            <span>+ Add New Receiver</span>
          </button>
          <button 
            type="button"
            onClick={() => {
              setToastMsg('Offline cash collection configuration confirmed and live.')
              setToastOpen(true)
              setTimeout(() => setToastOpen(false), 2500)
            }}
            className="px-8 py-2.5 bg-[#1b3a60] hover:bg-[#142c48] text-white rounded-xl text-xs font-bold shadow-md transition-colors cursor-pointer"
          >
            Confirm Settings
          </button>
        </div>

      </div>

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* ALL CONFIGURED COLLECTORS MANAGEMENT TABLE                                 */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 dark:border-slate-700 pb-3">
          <div>
            <h3 className="text-xs font-black text-slate-800 dark:text-slate-100 uppercase tracking-wider text-[#1b3a60]">
              Offline Cash Collection Receivers Directory
            </h3>
            <p className="text-[11px] text-slate-400">Cash collected by receivers automatically routes to the Cash Verifier for physical counting and verification</p>
          </div>
          
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-3.5 h-3.5" />
            <input 
              type="text" 
              placeholder="Search by receiver, role, or fee type..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs outline-none focus:border-teal-500 font-semibold w-full bg-white dark:bg-slate-900 shadow-2xs"
            />
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700 font-semibold">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="bg-slate-50 dark:bg-slate-900/80 font-black text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="px-4 py-3.5 w-14 text-center">S. No.</th>
                <th className="px-4 py-3.5">Receiver Staff Name</th>
                <th className="px-4 py-3.5">Receiver Role</th>
                <th className="px-4 py-3.5">Authorized Fee Type</th>
                <th className="px-4 py-3.5 text-right">Cash In Hand (Pending)</th>
                <th className="px-4 py-3.5 text-center">Configured Date</th>
                <th className="px-4 py-3.5 text-center w-36">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700 text-slate-700 dark:text-slate-200">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-teal-600" />
                    <span>Loading cash collection configurations...</span>
                  </td>
                </tr>
              ) : filteredReceivers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400 font-medium">
                    No offline collection configurations recorded.
                  </td>
                </tr>
              ) : (
                filteredReceivers.map((r, idx) => (
                  <tr key={r.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-700/30 transition-colors">
                    <td className="px-4 py-4 text-center font-bold text-slate-400">{idx + 1}</td>
                    
                    <td className="px-4 py-4 font-bold text-slate-800 dark:text-slate-100">
                      <Link
                        href={`/institute/payment-settings/receivers/${r.id}`}
                        className="flex items-center gap-2 group hover:text-teal-600 transition-colors text-left"
                      >
                        <div className="w-7 h-7 rounded-full bg-teal-100 group-hover:bg-teal-200 text-teal-800 font-black flex items-center justify-center text-[10px] transition-colors">
                          {r.receiverName.split(' ').map(n => n[0]).join('').slice(0, 2)}
                        </div>
                        <div>
                          <span className="group-hover:underline font-bold">{r.receiverName}</span>
                          {r.staffId && <span className="text-[10px] text-slate-400 block font-mono font-normal">{r.staffId}</span>}
                        </div>
                      </Link>
                    </td>

                    <td className="px-4 py-4">
                      <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-600">
                        {r.receiverRole}
                      </span>
                    </td>

                    <td className="px-4 py-4 font-bold text-teal-700 dark:text-teal-300">
                      {r.feeType}
                    </td>

                    <td className="px-4 py-4 text-right">
                      {r.walletBalance > 0 ? (
                        <div className="flex flex-col items-end">
                          <span className="font-black text-amber-600 text-sm">
                            ₹{Math.round(r.walletBalance).toLocaleString('en-IN')}/-
                          </span>
                          <span className="text-[10px] text-amber-600/80 font-bold flex items-center gap-0.5">
                            <AlertCircle className="w-3 h-3 inline" /> Pending Verifier
                          </span>
                        </div>
                      ) : (
                        <span className="font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded text-[11px]">
                          ₹0/- (Clear)
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-4 text-center text-slate-400 font-mono text-[11px]">
                      {r.createdAt}
                    </td>

                    <td className="px-4 py-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <Link
                          href={`/institute/payment-settings/receivers/${r.id}`}
                          title="View Cashier Profile"
                          className="px-3 py-1.5 rounded-lg text-teal-700 bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/60 dark:hover:bg-teal-900 border border-teal-200 transition-colors flex items-center gap-1.5 text-xs font-bold"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View Profile</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(r.id, r.receiverName)}
                          title="Delete Receiver"
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-rose-200 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>

                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

      </div>

      {/* ────────────────────────────────────────────────────────────────────────── */}
      {/* RECEIPT VOUCHER POPUP MODAL                                                */}
      {/* ────────────────────────────────────────────────────────────────────────── */}
      {selectedVoucher && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl w-full max-w-md shadow-2xl p-6 space-y-5 animate-in zoom-in-95 duration-200">
            
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-teal-600" />
                <h4 className="text-base font-black text-slate-800 dark:text-slate-100">
                  Cash Collection Voucher
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setSelectedVoucher(null)}
                className="w-8 h-8 rounded-full border border-slate-200 text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 bg-slate-50 dark:bg-slate-900/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Student Name:</span>
                <span className="font-bold text-slate-800 dark:text-slate-100">{selectedVoucher.studentName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Receipt No:</span>
                <span className="font-mono font-bold text-teal-700 dark:text-teal-300">{selectedVoucher.receiptNo}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Fee Head:</span>
                <span className="font-bold text-slate-800 dark:text-slate-100">{selectedVoucher.feeType}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Cash Amount:</span>
                <span className="text-base font-black text-teal-600">₹{Math.round(selectedVoucher.amount).toLocaleString('en-IN')}/-</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Cash Collector:</span>
                <span className="font-bold text-slate-800 dark:text-slate-100">{selectedVoucher.receiverName} ({selectedVoucher.receiverRole})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Collection Date:</span>
                <span className="font-mono text-slate-600 dark:text-slate-300">{selectedVoucher.collectionDate || 'Today'}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 dark:border-slate-700 pt-2">
                <span className="text-slate-400">Holding Status:</span>
                <span className={`font-bold ${selectedVoucher.status === 'Pending' ? 'text-amber-600' : 'text-emerald-600'}`}>
                  {selectedVoucher.status === 'Pending' ? 'In Hand (Pending Verifier)' : 'Verified & Cleared'}
                </span>
              </div>
              {selectedVoucher.notes && (
                <div className="pt-1 text-slate-500 italic text-[11px]">
                  &ldquo;{selectedVoucher.notes}&rdquo;
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setSelectedVoucher(null)}
                className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="flex items-center gap-1.5 px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Voucher</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Toast Alert */}
      {toastOpen && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 animate-in slide-in-from-bottom-5 duration-300">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span className="text-xs font-bold">{toastMsg}</span>
        </div>
      )}

    </div>
  )
}
