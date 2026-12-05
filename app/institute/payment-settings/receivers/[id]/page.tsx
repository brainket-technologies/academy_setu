'use client'

import React, { useState, useEffect, useMemo } from 'react'
import {
  ArrowLeft, Landmark, ShieldCheck, Clock, Check, User, Mail, Phone,
  FileText, Coins, RefreshCw, CheckCircle2, X, Download, AlertCircle,
  Search, Calendar, Filter, RotateCcw, Wallet, Printer, ExternalLink
} from 'lucide-react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import {
  fetchReceiverById,
  depositCashToBank,
  fetchVerifiers,
  ReceiverDetailRecord,
  CashVerificationItem,
  VerifierRecord
} from '../../actions'

export default function ReceiverDetailPage() {
  const params = useParams()
  const router = useRouter()
  const receiverId = params?.id as string

  const [receiver, setReceiver] = useState<ReceiverDetailRecord | null>(null)
  const [transactions, setTransactions] = useState<CashVerificationItem[]>([])
  const [verifiers, setVerifiers] = useState<VerifierRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')

  // Tab State: Default to 'PENDING' so user only sees transactions that need to be verified!
  const [activeTab, setActiveTab] = useState<'PENDING' | 'VERIFIED' | 'ALL'>('PENDING')

  // Filter States
  const [searchQuery, setSearchQuery] = useState('')
  const [feeTypeFilter, setFeeTypeFilter] = useState<string>('All')
  const [datePreset, setDatePreset] = useState<'all' | 'today' | 'yesterday' | 'week' | 'month' | 'custom'>('all')
  const [customStartDate, setCustomStartDate] = useState('')
  const [customEndDate, setCustomEndDate] = useState('')

  // Verification Modal State
  const [depositModalOpen, setDepositModalOpen] = useState(false)
  const [selectedTx, setSelectedTx] = useState<CashVerificationItem | null>(null)
  const [depositRef, setDepositRef] = useState('')
  const [depositNotes, setDepositNotes] = useState('')
  const [verifying, setVerifying] = useState(false)

  // Receipt Modal
  const [selectedVoucher, setSelectedVoucher] = useState<CashVerificationItem | null>(null)

  // Toast
  const [toastMsg, setToastMsg] = useState('')
  const [toastOpen, setToastOpen] = useState(false)

  const loadData = async () => {
    if (!receiverId) return
    try {
      setLoading(true)
      const [res, verRes] = await Promise.all([
        fetchReceiverById(receiverId),
        fetchVerifiers()
      ])

      if (res.success && res.receiver) {
        setReceiver(res.receiver)
        setTransactions(res.transactions || [])
      } else {
        setErrorMsg(res.error || 'Receiver profile not found')
      }

      if (verRes.success && verRes.data) {
        setVerifiers(verRes.data)
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Error loading receiver profile')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [receiverId])

  // Find authorized verifier for this receiver's assigned bank
  const assignedVerifier = useMemo(() => {
    if (!receiver) return null
    return verifiers.find(v => v.assignedBankName.toLowerCase() === receiver.bankName.toLowerCase()) || null
  }, [receiver, verifiers])

  // Extract unique fee types for filter dropdown
  const uniqueFeeTypes = useMemo(() => {
    const set = new Set<string>()
    transactions.forEach(t => {
      if (t.feeType) set.add(t.feeType)
    })
    return Array.from(set)
  }, [transactions])

  // Filtered transactions
  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => {
      // 1. Tab Filter: PENDING / VERIFIED / ALL
      if (activeTab === 'PENDING' && t.status !== 'Pending') return false
      if (activeTab === 'VERIFIED' && t.status !== 'Verified & Deposited') return false

      // 2. Text Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim()
        const matchStudent = t.studentName.toLowerCase().includes(q)
        const matchReceipt = t.receiptNo.toLowerCase().includes(q)
        const matchFee = t.feeType.toLowerCase().includes(q)
        const matchRef = (t.depositRef || '').toLowerCase().includes(q)
        const matchNotes = (t.notes || '').toLowerCase().includes(q)
        if (!matchStudent && !matchReceipt && !matchFee && !matchRef && !matchNotes) {
          return false
        }
      }

      // 3. Fee Type Filter
      if (feeTypeFilter !== 'All' && t.feeType !== feeTypeFilter) return false

      // 4. Date Filter
      if (datePreset !== 'all' && t.collectionDate) {
        const parts = t.collectionDate.split('/')
        let txDate: Date | null = null
        if (parts.length === 3) {
          txDate = new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0]))
        } else {
          txDate = new Date(t.collectionDate)
        }

        if (txDate && !isNaN(txDate.getTime())) {
          const now = new Date()
          const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())

          if (datePreset === 'today') {
            if (txDate < startOfToday) return false
          } else if (datePreset === 'yesterday') {
            const startOfYesterday = new Date(startOfToday)
            startOfYesterday.setDate(startOfYesterday.getDate() - 1)
            if (txDate < startOfYesterday || txDate >= startOfToday) return false
          } else if (datePreset === 'week') {
            const startOfWeek = new Date(startOfToday)
            startOfWeek.setDate(startOfWeek.getDate() - 7)
            if (txDate < startOfWeek) return false
          } else if (datePreset === 'month') {
            const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
            if (txDate < startOfMonth) return false
          } else if (datePreset === 'custom') {
            if (customStartDate) {
              const start = new Date(customStartDate)
              if (txDate < start) return false
            }
            if (customEndDate) {
              const end = new Date(customEndDate)
              end.setHours(23, 59, 59, 999)
              if (txDate > end) return false
            }
          }
        }
      }

      return true
    })
  }, [transactions, activeTab, searchQuery, feeTypeFilter, datePreset, customStartDate, customEndDate])

  // Calculated KPI totals for the selected date/filter range (independent of ledger tab)
  const kpiSummary = useMemo(() => {
    let pending = 0
    let verified = 0
    let pendingVouchers = 0
    let verifiedVouchers = 0

    transactions.forEach(t => {
      if (feeTypeFilter !== 'All' && t.feeType !== feeTypeFilter) return
      if (datePreset !== 'all' && t.collectionDate) {
        const parts = t.collectionDate.split('/')
        const txDate = parts.length === 3
          ? new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0]))
          : new Date(t.collectionDate)
        if (!isNaN(txDate.getTime())) {
          const now = new Date()
          const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
          if (datePreset === 'today' && txDate < startOfToday) return
          if (datePreset === 'yesterday') {
            const startOfYesterday = new Date(startOfToday)
            startOfYesterday.setDate(startOfYesterday.getDate() - 1)
            if (txDate < startOfYesterday || txDate >= startOfToday) return
          }
          if (datePreset === 'week') {
            const startOfWeek = new Date(startOfToday)
            startOfWeek.setDate(startOfWeek.getDate() - 7)
            if (txDate < startOfWeek) return
          }
          if (datePreset === 'month') {
            const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
            if (txDate < startOfMonth) return
          }
          if (datePreset === 'custom') {
            if (customStartDate && txDate < new Date(customStartDate)) return
            if (customEndDate) {
              const end = new Date(customEndDate)
              end.setHours(23, 59, 59, 999)
              if (txDate > end) return
            }
          }
        }
      }
      if (t.status === 'Pending') {
        pending += t.amount
        pendingVouchers++
      } else if (t.status === 'Verified & Deposited') {
        verified += t.amount
        verifiedVouchers++
      }
    })

    return { pending, verified, pendingVouchers, verifiedVouchers }
  }, [transactions, feeTypeFilter, datePreset, customStartDate, customEndDate])

  // Calculated totals for filtered view
  const filteredTotals = useMemo(() => {
    let pending = 0
    let verified = 0
    filteredTransactions.forEach(t => {
      if (t.status === 'Pending') pending += t.amount
      else if (t.status === 'Verified & Deposited') verified += t.amount
    })
    return {
      pending,
      verified,
      total: pending + verified,
      count: filteredTransactions.length
    }
  }, [filteredTransactions])

  const pendingCount = useMemo(() => transactions.filter(t => t.status === 'Pending').length, [transactions])
  const verifiedCount = useMemo(() => transactions.filter(t => t.status === 'Verified & Deposited').length, [transactions])

  const hasActiveFilters = searchQuery !== '' || feeTypeFilter !== 'All' || datePreset !== 'all' || customStartDate !== '' || customEndDate !== ''

  const handleResetFilters = () => {
    setSearchQuery('')
    setFeeTypeFilter('All')
    setDatePreset('all')
    setCustomStartDate('')
    setCustomEndDate('')
  }

  // Open Verify Modal
  const handleOpenDepositModal = (t: CashVerificationItem) => {
    setSelectedTx(t)
    const bankPrefix = (t.bankName || 'BANK').split(' ')[0].toUpperCase()
    setDepositRef(`DEP-${bankPrefix}-${Math.floor(10000 + Math.random() * 90000)}`)
    setDepositNotes(`Cash collected by ${t.receiverName} verified & deposited into ${t.bankName}`)
    setDepositModalOpen(true)
  }

  // Submit Verification & Deposit
  const handleConfirmDeposit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedTx || !receiver) return

    if (!depositRef.trim()) {
      alert('Please enter Bank Deposit Slip / Challan Reference Number.')
      return
    }

    setVerifying(true)
    try {
      const verifierName = assignedVerifier ? `${assignedVerifier.name} (${assignedVerifier.assignedBankName} Verifier)` : `Authorized ${receiver.bankName} Verifier`
      const res = await depositCashToBank({
        queueId: selectedTx.id,
        depositRef,
        verifiedBy: verifierName,
        verifierId: assignedVerifier?.id,
        notes: depositNotes
      })

      if (res.success) {
        setToastMsg(`₹${Math.round(selectedTx.amount).toLocaleString('en-IN')}/- verified and deposited into ${receiver.bankName}!`)
        setToastOpen(true)
        setTimeout(() => setToastOpen(false), 3000)
        setDepositModalOpen(false)
        setSelectedTx(null)
        loadData()
      } else {
        alert(res.error || 'Failed to verify transaction')
      }
    } catch (err: any) {
      alert(err.message || 'Error executing verification')
    } finally {
      setVerifying(false)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3">
        <RefreshCw className="w-8 h-8 animate-spin text-teal-600" />
        <span className="text-xs font-bold text-slate-500">Loading cash receiver profile and ledger...</span>
      </div>
    )
  }

  if (errorMsg || !receiver) {
    return (
      <div className="p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center mx-auto">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-slate-800">Receiver Profile Not Found</h2>
        <p className="text-xs text-slate-500">{errorMsg || 'Could not locate receiver record.'}</p>
        <Link
          href="/institute/payment-settings/offline"
          className="inline-flex items-center gap-2 px-5 py-2 bg-teal-600 text-white rounded-xl text-xs font-bold shadow-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Cash Receivers</span>
        </Link>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6 w-full pb-10 animate-in fade-in duration-300">
      
      {/* Top Navigation & Breadcrumb */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-xs flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/institute/payment-settings/offline"
            className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors bg-white dark:bg-slate-900 shadow-2xs"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black text-slate-800 dark:text-slate-100">{receiver.receiverName}</h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200">
                Desk Cash Collector
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                {receiver.status}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Cash collection profile and ledger transactions
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-2xs cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-teal-600" />
            <span>Print Collection Statement</span>
          </button>
        </div>
      </div>

      {/* Receiver Profile Card */}
      <div className="bg-linear-to-r from-slate-900 via-[#132847] to-slate-900 text-white rounded-3xl p-6 shadow-xl border border-slate-800 relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-6">
        
        <div className="flex items-start gap-4">
          <div className="w-16 h-16 rounded-2xl bg-teal-500 text-slate-900 font-black text-xl flex items-center justify-center shadow-lg shrink-0">
            {receiver.receiverName.split(' ').map(n => n[0]).join('').slice(0, 2)}
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-black text-white">{receiver.receiverName}</h2>
              {receiver.staffId && (
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-white/10 text-teal-300">
                  {receiver.staffId}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-300 font-bold">{receiver.receiverRole}</p>

            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300 pt-2 font-medium">
              <span className="flex items-center gap-1 text-teal-300">
                <ShieldCheck className="w-3.5 h-3.5" />
                Permitted Fees: <strong className="text-white">{receiver.feeType}</strong>
              </span>
              <span className="text-slate-400">Configured: {receiver.createdAt}</span>
            </div>
          </div>
        </div>

        {/* Verification & Cash Flow Info */}
        <div className="bg-white/10 backdrop-blur-xs p-4 rounded-2xl border border-white/15 min-w-[300px] space-y-1.5 shrink-0">
          <span className="text-[10px] font-black uppercase tracking-wider text-teal-300 flex items-center gap-1">
            <Coins className="w-3.5 h-3.5" />
            Cash Verification Flow
          </span>
          <div className="flex items-center gap-2 pt-0.5">
            <span className="text-base font-black text-white">Physical Cash Collection Desk</span>
          </div>
          <p className="text-xs text-slate-300">Physical cash in hand collected at desk</p>
          {assignedVerifier ? (
            <p className="text-[11px] text-teal-300 font-medium pt-1 border-t border-white/10 flex items-center gap-1">
              <User className="w-3.5 h-3.5" />
              Assigned Verifier: <strong>{assignedVerifier.name}</strong>
            </p>
          ) : (
            <p className="text-[11px] text-teal-300 font-medium pt-1 border-t border-white/10 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              Routes to Authorized Cash Verifier
            </p>
          )}
        </div>

      </div>

      {/* KPI Metrics Summary (2 Boxes with Date Dropdown Filter) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        
        {/* Cash In Hand (Pending) */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <Wallet className="w-4 h-4" />
              </div>
              <span className="text-[11px] font-black text-slate-500 uppercase tracking-wider">Cash in Hand (Pending)</span>
            </div>
            <select
              value={datePreset}
              onChange={e => setDatePreset(e.target.value as any)}
              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-[11px] font-bold text-slate-700 dark:text-slate-200 outline-none focus:border-teal-500 cursor-pointer"
            >
              <option value="all">All Time</option>
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="week">Last 7 Days</option>
              <option value="month">This Month</option>
              <option value="custom">Custom</option>
            </select>
          </div>
          <p className="text-2xl font-black text-amber-600">
            ₹{Math.round(kpiSummary.pending).toLocaleString('en-IN')}/-
          </p>
          <span className="text-[11px] font-semibold text-amber-600/80 block">
            {kpiSummary.pendingVouchers} collection vouchers awaiting bank deposit
          </span>
        </div>

        {/* Verified & Banked */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <Check className="w-4 h-4" />
              </div>
              <span className="text-[11px] font-black text-slate-500 uppercase tracking-wider">Verified &amp; Banked</span>
            </div>
            <select
              value={datePreset}
              onChange={e => setDatePreset(e.target.value as any)}
              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-[11px] font-bold text-slate-700 dark:text-slate-200 outline-none focus:border-teal-500 cursor-pointer"
            >
              <option value="all">All Time</option>
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="week">Last 7 Days</option>
              <option value="month">This Month</option>
              <option value="custom">Custom</option>
            </select>
          </div>
          <p className="text-2xl font-black text-emerald-600">
            ₹{Math.round(kpiSummary.verified).toLocaleString('en-IN')}/-
          </p>
          <span className="text-[11px] font-semibold text-emerald-600/80 block">
            {kpiSummary.verifiedVouchers} vouchers safely deposited in bank
          </span>
        </div>

      </div>

      {/* Filter Controls Suite */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-5 shadow-xs space-y-4">
        
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-700">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-teal-600" />
            <h3 className="text-xs font-black text-slate-800 dark:text-slate-100 uppercase tracking-wider">
              Filter Receiver Transactions
            </h3>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="flex items-center gap-1 text-[11px] font-bold text-rose-500 hover:text-rose-600 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-semibold">
          
          {/* Search Bar */}
          <div className="relative md:col-span-2">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search student name, receipt no, fee head, or notes..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-teal-500 font-semibold bg-white dark:bg-slate-900 shadow-2xs"
            />
          </div>

          {/* Fee Type Filter */}
          <div>
            <select
              value={feeTypeFilter}
              onChange={e => setFeeTypeFilter(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-teal-500 font-semibold bg-white dark:bg-slate-900 shadow-2xs"
            >
              <option value="All">All Fee Heads</option>
              {uniqueFeeTypes.map(f => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </div>

        </div>

        {/* Date Presets Row */}
        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">Date:</span>
          {(['all', 'today', 'week', 'month', 'custom'] as const).map(preset => (
            <button
              key={preset}
              type="button"
              onClick={() => setDatePreset(preset)}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all capitalize cursor-pointer text-xs ${
                datePreset === preset
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              {preset === 'all' ? 'All Time' : preset === 'week' ? 'Last 7 Days' : preset === 'month' ? 'This Month' : preset}
            </button>
          ))}

          {datePreset === 'custom' && (
            <div className="flex items-center gap-2 ml-2">
              <input
                type="date"
                value={customStartDate}
                onChange={e => setCustomStartDate(e.target.value)}
                className="px-2.5 py-1 text-xs border border-slate-200 dark:border-slate-700 rounded-lg outline-none bg-white dark:bg-slate-900 font-semibold"
              />
              <span className="text-slate-400">to</span>
              <input
                type="date"
                value={customEndDate}
                onChange={e => setCustomEndDate(e.target.value)}
                className="px-2.5 py-1 text-xs border border-slate-200 dark:border-slate-700 rounded-lg outline-none bg-white dark:bg-slate-900 font-semibold"
              />
            </div>
          )}
        </div>

      </div>

      {/* Itemized Transactions Table */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-xs space-y-4">
        
        {/* Tab Switcher & Status Heading */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-700 pb-3">
          <div>
            <h3 className="text-xs font-black text-slate-800 dark:text-slate-100 uppercase tracking-wider text-[#1b3a60]">
              Cash Collection Audit Ledger
            </h3>
            <p className="text-[11px] text-slate-400">
              Vouchers collected by {receiver.receiverName} — verify pending cash directly into {receiver.bankName}
            </p>
          </div>

          {/* Status Tabs: Pending by default */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setActiveTab('PENDING')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'PENDING'
                  ? 'bg-amber-500 text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Pending Verification ({pendingCount})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('VERIFIED')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'VERIFIED'
                  ? 'bg-emerald-600 text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              <span>Banked ({verifiedCount})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('ALL')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'ALL'
                  ? 'bg-slate-800 text-white shadow-2xs dark:bg-slate-200 dark:text-slate-900'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <span>All ({transactions.length})</span>
            </button>
          </div>
        </div>

        {/* Filtered Count Indicator Banner */}
        <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-900/60 p-3 rounded-xl border border-slate-100 dark:border-slate-700 text-xs">
          <span className="font-bold text-slate-600 dark:text-slate-300">
            Showing <strong className="text-teal-600">{filteredTransactions.length}</strong> {activeTab.toLowerCase()} vouchers
          </span>
          <div className="flex items-center gap-4 text-xs">
            {activeTab !== 'VERIFIED' && (
              <span className="text-amber-600 font-bold">
                Pending: ₹{Math.round(filteredTotals.pending).toLocaleString('en-IN')}/-
              </span>
            )}
            {activeTab !== 'PENDING' && (
              <span className="text-emerald-600 font-bold">
                Banked: ₹{Math.round(filteredTotals.verified).toLocaleString('en-IN')}/-
              </span>
            )}
            <span className="text-slate-800 dark:text-slate-100 font-black">
              Total: ₹{Math.round(filteredTotals.total).toLocaleString('en-IN')}/-
            </span>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700 font-semibold">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="bg-slate-50 dark:bg-slate-900/80 font-black text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="px-4 py-3.5 w-12 text-center">S.No.</th>
                <th className="px-4 py-3.5">Date</th>
                <th className="px-4 py-3.5">Student / Payee</th>
                <th className="px-4 py-3.5">Receipt No.</th>
                <th className="px-4 py-3.5">Fee Head</th>
                <th className="px-4 py-3.5 text-right">Amount (₹)</th>
                <th className="px-4 py-3.5 text-center">Verification Status</th>
                <th className="px-4 py-3.5">Deposit Ref / Verified By</th>
                <th className="px-4 py-3.5 text-center w-48">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700 text-slate-700 dark:text-slate-200">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400 font-medium">
                    <p className="text-sm font-bold text-slate-500 mb-1">
                      {activeTab === 'PENDING' ? 'No pending cash vouchers awaiting verification.' : 'No vouchers match filter criteria.'}
                    </p>
                    <p className="text-xs text-slate-400">All collected amounts are reconciled or try switching tabs.</p>
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((t, idx) => (
                  <tr key={t.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-700/30 transition-colors">
                    <td className="px-4 py-4 text-center font-bold text-slate-400">{idx + 1}</td>

                    <td className="px-4 py-4 font-mono text-[11px] text-slate-500">
                      {t.collectionDate}
                    </td>

                    <td className="px-4 py-4 font-bold text-slate-800 dark:text-slate-100">
                      <div>
                        <span>{t.studentName}</span>
                        {t.studentId && (
                          <span className="text-[10px] text-slate-400 block font-mono font-normal">ID: {t.studentId}</span>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-4 font-mono font-bold text-teal-600">
                      {t.receiptNo}
                    </td>

                    <td className="px-4 py-4 text-slate-600 dark:text-slate-300">
                      {t.feeType}
                    </td>

                    <td className="px-4 py-4 text-right font-black text-sm text-slate-900 dark:text-slate-100">
                      ₹{Math.round(t.amount).toLocaleString('en-IN')}/-
                    </td>

                    <td className="px-4 py-4 text-center">
                      {t.status === 'Pending' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                          <Clock className="w-3 h-3 text-amber-500" /> Pending Verification
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <Check className="w-3 h-3 text-emerald-600" /> Banked
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-4 text-[11px]">
                      {t.status === 'Verified & Deposited' ? (
                        <div>
                          <span className="font-mono font-bold text-slate-800 dark:text-slate-100 block">
                            {t.depositRef || 'DEP-VERIFIED'}
                          </span>
                          <span className="text-[10px] text-slate-400 block">
                            By {t.verifiedBy || 'Bank Verifier'} on {t.verifiedAt || t.collectionDate}
                          </span>
                        </div>
                      ) : (
                        <span className="text-amber-600 italic text-[11px] font-medium">
                          In hand (Awaiting verifier physical count)
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        {/* Verify & Audit Action Button for Pending Vouchers */}
                        {t.status === 'Pending' && (
                          <button
                            type="button"
                            onClick={() => handleOpenDepositModal(t)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 rounded-lg shadow-xs transition-all cursor-pointer"
                            title="Verify and audit physical cash received"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>Verify Cash</span>
                          </button>
                        )}

                        {/* View Receipt Voucher Button */}
                        <button
                          type="button"
                          onClick={() => setSelectedVoucher(t)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold text-teal-700 bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/60 dark:hover:bg-teal-900 rounded-lg border border-teal-200 transition-colors cursor-pointer"
                          title="View voucher receipt"
                        >
                          <FileText className="w-3.5 h-3.5 text-teal-600" />
                          <span>Receipt</span>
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

      {/* VERIFY CASH COLLECTION MODAL */}
      {depositModalOpen && selectedTx && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl w-full max-w-lg shadow-2xl p-6 space-y-6 animate-in zoom-in-95 duration-200">
            
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-teal-600" />
                <h3 className="text-base font-black text-slate-800 dark:text-slate-100">
                  Verify Cash Collection Voucher
                </h3>
              </div>
              <button 
                type="button"
                onClick={() => setDepositModalOpen(false)}
                className="w-8 h-8 rounded-full border border-slate-200 text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-50 dark:bg-slate-900/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Cash Collector / Receiver:</span>
                <span className="font-bold text-slate-800 dark:text-slate-100">{receiver.receiverName} ({receiver.receiverRole})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Student &amp; Receipt:</span>
                <span className="font-bold text-slate-800 dark:text-slate-100">{selectedTx.studentName} ({selectedTx.receiptNo})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Fee Head:</span>
                <span className="font-bold text-slate-800 dark:text-slate-100">{selectedTx.feeType}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Amount Collected:</span>
                <span className="font-black text-base text-teal-600">₹{Math.round(selectedTx.amount).toLocaleString('en-IN')}/-</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 dark:border-slate-700 pt-2">
                <span className="text-slate-400">Payment Medium:</span>
                <span className="font-bold text-amber-600">Physical Cash (In Hand)</span>
              </div>
              {selectedTx.notes && (
                <div className="border-t border-slate-200 dark:border-slate-700 pt-2 space-y-1">
                  <span className="text-slate-400 block font-bold">Fee Payment Remark:</span>
                  <p className="text-slate-700 dark:text-slate-200 font-semibold bg-white dark:bg-slate-800 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700">
                    {selectedTx.notes}
                  </p>
                </div>
              )}
              <div className="border-t border-slate-200 dark:border-slate-700 pt-2 space-y-1.5">
                <span className="text-slate-400 block font-bold">Attached Screenshot / Receipt:</span>
                {selectedTx.attachments && selectedTx.attachments.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {selectedTx.attachments.map((att, idx) => {
                      const src = att.dataUrl || att.fileData || ''
                      const title = att.name || att.fileName || `Attachment #${idx + 1}`
                      const isImg = src.startsWith('data:image') || /\.(png|jpe?g|webp|gif)$/i.test(title)
                      return (
                        <div key={idx} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2 space-y-1.5">
                          {isImg && src && (
                            <a href={src} target="_blank" rel="noopener noreferrer" className="block">
                              <img src={src} alt={title} className="w-full h-24 object-cover rounded-lg border border-slate-100" />
                            </a>
                          )}
                          <div className="flex items-center justify-between gap-2 text-[10px]">
                            <span className="font-bold text-slate-700 dark:text-slate-200 truncate">{title}</span>
                            {src && (
                              <a href={src} download={title} className="text-teal-600 font-bold hover:underline shrink-0">
                                View/Save
                              </a>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400 italic">No screenshot or attachment uploaded at fee payment.</p>
                )}
              </div>
              {assignedVerifier && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Authorized Cash Verifier:</span>
                  <span className="font-bold text-teal-700 dark:text-teal-300">{assignedVerifier.name}</span>
                </div>
              )}
            </div>

            <form onSubmit={handleConfirmDeposit} className="space-y-4 text-xs font-semibold">
              <div className="flex flex-col gap-1.5">
                <label className="text-slate-700 dark:text-slate-200 font-bold">Cash Verification Slip / Count Ref No. *</label>
                <input
                  type="text"
                  placeholder="e.g. VER-CASH-99182 / Cash Audit Ref"
                  value={depositRef}
                  onChange={e => setDepositRef(e.target.value)}
                  className="w-full px-4 py-2.5 border rounded-xl font-mono font-bold outline-none focus:border-teal-500 bg-white dark:bg-slate-900"
                  required
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-slate-700 dark:text-slate-200 font-bold">Verification Narration / Audit Notes</label>
                <textarea
                  rows={2}
                  value={depositNotes}
                  onChange={e => setDepositNotes(e.target.value)}
                  className="w-full px-4 py-2 border rounded-xl font-normal outline-none focus:border-teal-500 bg-white dark:bg-slate-900 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setDepositModalOpen(false)}
                  className="px-5 py-2.5 border border-slate-200 dark:border-slate-700 text-slate-500 rounded-xl font-bold hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={verifying}
                  className="flex items-center gap-2 px-6 py-2.5 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white rounded-xl font-bold transition-all shadow-md cursor-pointer"
                >
                  {verifying ? <RefreshCw className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                  <span>Authorize &amp; Verify Cash</span>
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* Voucher Detail Modal */}
      {selectedVoucher && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-700 space-y-5 animate-in zoom-in-95 duration-200">
            
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-teal-600" />
                <h3 className="text-sm font-black text-slate-800 dark:text-slate-100">
                  Cash Collection Voucher
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedVoucher(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-4 bg-teal-50/60 dark:bg-teal-950/30 rounded-2xl border border-teal-100 dark:border-teal-900/40 text-center">
                <span className="text-[11px] font-bold text-slate-400 block uppercase tracking-wider">Amount Collected</span>
                <span className="text-2xl font-black text-teal-700 dark:text-teal-300">
                  ₹{Math.round(selectedVoucher.amount).toLocaleString('en-IN')}/-
                </span>
                <span className="text-[10px] text-teal-600 block font-mono font-bold mt-0.5">
                  Receipt: {selectedVoucher.receiptNo}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl">
                  <span className="text-slate-400 block font-bold">Student Name</span>
                  <span className="text-slate-800 dark:text-slate-100 font-bold">{selectedVoucher.studentName}</span>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl">
                  <span className="text-slate-400 block font-bold">Fee Head</span>
                  <span className="text-slate-800 dark:text-slate-100 font-bold">{selectedVoucher.feeType}</span>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl">
                  <span className="text-slate-400 block font-bold">Collector (Staff)</span>
                  <span className="text-slate-800 dark:text-slate-100 font-bold">{selectedVoucher.receiverName}</span>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl">
                  <span className="text-slate-400 block font-bold">Collection Date</span>
                  <span className="text-slate-800 dark:text-slate-100 font-bold font-mono">{selectedVoucher.collectionDate}</span>
                </div>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl">
                <span className="text-slate-400 block font-bold text-[10px] uppercase">Associated Deposit Bank</span>
                <span className="text-slate-800 dark:text-slate-100 font-bold flex items-center gap-1.5 mt-0.5">
                  <Landmark className="w-3.5 h-3.5 text-blue-500" />
                  {selectedVoucher.bankName} (A/C: {selectedVoucher.bankAccountNo})
                </span>
              </div>

              {selectedVoucher.notes && (
                <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl">
                  <span className="text-slate-400 block font-bold text-[10px] uppercase">Collection Notes</span>
                  <p className="text-slate-600 dark:text-slate-300 italic text-[11px] mt-0.5">
                    "{selectedVoucher.notes}"
                  </p>
                </div>
              )}

              <div className="pt-2">
                {selectedVoucher.status === 'Pending' ? (
                  <div className="flex items-center justify-between p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-800 text-xs font-bold">
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-amber-600" />
                      Pending Deposit into {selectedVoucher.bankName}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedVoucher(null)
                        handleOpenDepositModal(selectedVoucher)
                      }}
                      className="px-3 py-1 bg-teal-600 text-white rounded-lg text-xs font-bold hover:bg-teal-700 cursor-pointer"
                    >
                      Verify &amp; Bank Now
                    </button>
                  </div>
                ) : (
                  <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-800 text-xs font-semibold">
                    <span className="flex items-center gap-1.5 font-bold">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Deposited to Bank: {selectedVoucher.depositRef}
                    </span>
                    <span className="text-[10px] text-emerald-700 block mt-0.5">
                      Verified by {selectedVoucher.verifiedBy} on {selectedVoucher.verifiedAt}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold hover:bg-slate-50"
              >
                Print Receipt
              </button>
              <button
                type="button"
                onClick={() => setSelectedVoucher(null)}
                className="px-4 py-2 bg-slate-800 text-white rounded-xl text-xs font-bold hover:bg-slate-900"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

      {/* TOAST ALERT */}
      {toastOpen && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 animate-in slide-in-from-bottom-5 duration-300">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span className="text-xs font-bold">{toastMsg}</span>
        </div>
      )}

    </div>
  )
}
