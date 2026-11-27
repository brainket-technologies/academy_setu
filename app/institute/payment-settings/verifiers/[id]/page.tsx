'use client'

import React, { useState, useEffect, useMemo } from 'react'
import {
  ArrowLeft, Landmark, ShieldCheck, Clock, Check, User, Mail, Phone,
  FileText, Coins, RefreshCw, CheckCircle2, X, Download, AlertCircle, ArrowUpRight,
  Search, Filter, RotateCcw, Calendar, Printer
} from 'lucide-react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import {
  fetchVerifierById,
  depositCashToBank,
  VerifierRecord,
  CashVerificationItem
} from '../../actions'

export default function VerifierDetailPage() {
  const params = useParams()
  const router = useRouter()
  const verifierId = params?.id as string

  const [verifier, setVerifier] = useState<VerifierRecord | null>(null)
  const [transactions, setTransactions] = useState<CashVerificationItem[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')

  // Tab State: Default to 'PENDING' so verifier only sees items that need verification!
  const [activeTab, setActiveTab] = useState<'PENDING' | 'VERIFIED' | 'ALL'>('PENDING')

  // Filter States
  const [searchQuery, setSearchQuery] = useState('')
  const [receiverFilter, setReceiverFilter] = useState<string>('All')
  const [feeTypeFilter, setFeeTypeFilter] = useState<string>('All')
  const [datePreset, setDatePreset] = useState<'all' | 'today' | 'week' | 'month' | 'custom'>('all')
  const [customStartDate, setCustomStartDate] = useState('')
  const [customEndDate, setCustomEndDate] = useState('')

  // Verification Modal
  const [depositModalOpen, setDepositModalOpen] = useState(false)
  const [selectedTx, setSelectedTx] = useState<CashVerificationItem | null>(null)
  const [depositRef, setDepositRef] = useState('')
  const [depositNotes, setDepositNotes] = useState('')
  const [verifying, setVerifying] = useState(false)

  // Toast
  const [toastMsg, setToastMsg] = useState('')
  const [toastOpen, setToastOpen] = useState(false)

  const loadData = async () => {
    if (!verifierId) return
    try {
      setLoading(true)
      const res = await fetchVerifierById(verifierId)
      if (res.success && res.verifier) {
        setVerifier(res.verifier)
        setTransactions(res.transactions || [])
      } else {
        setErrorMsg(res.error || 'Verifier not found')
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Error loading verifier')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [verifierId])

  // Extract unique collectors and fee types
  const uniqueReceivers = useMemo(() => {
    const set = new Set<string>()
    transactions.forEach(t => {
      if (t.receiverName) set.add(t.receiverName)
    })
    return Array.from(set)
  }, [transactions])

  const uniqueFeeTypes = useMemo(() => {
    const set = new Set<string>()
    transactions.forEach(t => {
      if (t.feeType) set.add(t.feeType)
    })
    return Array.from(set)
  }, [transactions])

  const pendingCount = useMemo(() => transactions.filter(t => t.status === 'Pending').length, [transactions])
  const verifiedCount = useMemo(() => transactions.filter(t => t.status === 'Verified & Deposited').length, [transactions])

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
        const matchReceiver = t.receiverName.toLowerCase().includes(q)
        const matchFee = t.feeType.toLowerCase().includes(q)
        const matchRef = (t.depositRef || '').toLowerCase().includes(q)
        if (!matchStudent && !matchReceipt && !matchReceiver && !matchFee && !matchRef) {
          return false
        }
      }

      // 3. Receiver Filter
      if (receiverFilter !== 'All' && t.receiverName !== receiverFilter) return false

      // 4. Fee Type Filter
      if (feeTypeFilter !== 'All' && t.feeType !== feeTypeFilter) return false

      // 5. Date Filter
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
  }, [transactions, activeTab, searchQuery, receiverFilter, feeTypeFilter, datePreset, customStartDate, customEndDate])

  // Filtered Totals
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

  const hasActiveFilters = searchQuery !== '' || receiverFilter !== 'All' || feeTypeFilter !== 'All' || datePreset !== 'all' || customStartDate !== '' || customEndDate !== ''

  const handleResetFilters = () => {
    setSearchQuery('')
    setReceiverFilter('All')
    setFeeTypeFilter('All')
    setDatePreset('all')
    setCustomStartDate('')
    setCustomEndDate('')
  }

  const handleOpenDepositModal = (item: CashVerificationItem) => {
    setSelectedTx(item)
    const bankPrefix = (item.bankName || 'BANK').split(' ')[0].toUpperCase()
    setDepositRef(`DEP-${bankPrefix}-${Math.floor(10000 + Math.random() * 90000)}`)
    setDepositNotes(`Verified & deposited into ${verifier?.assignedBankName} by authorized verifier ${verifier?.name}`)
    setDepositModalOpen(true)
  }

  const handleConfirmDeposit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedTx || !verifier) return

    if (!depositRef.trim()) {
      alert('Please enter Bank Deposit Slip / Challan Reference Number.')
      return
    }

    setVerifying(true)
    try {
      const res = await depositCashToBank({
        queueId: selectedTx.id,
        depositRef,
        verifiedBy: `${verifier.name} (${verifier.assignedBankName} Verifier)`,
        verifierId: verifier.id,
        notes: depositNotes
      })

      if (res.success) {
        setToastMsg(`₹${Math.round(selectedTx.amount).toLocaleString('en-IN')}/- verified and deposited into ${verifier.assignedBankName}!`)
        setToastOpen(true)
        setTimeout(() => setToastOpen(false), 3000)
        setDepositModalOpen(false)
        setSelectedTx(null)
        loadData()
      } else {
        alert(res.error || 'Failed to verify transaction')
      }
    } catch (err: any) {
      alert(err.message || 'Error verifying transaction')
    } finally {
      setVerifying(false)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3">
        <RefreshCw className="w-8 h-8 animate-spin text-teal-600" />
        <span className="text-xs font-bold text-slate-500">Loading verifier profile and account records...</span>
      </div>
    )
  }

  if (errorMsg || !verifier) {
    return (
      <div className="p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center mx-auto">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-slate-800">Verifier Profile Not Found</h2>
        <p className="text-xs text-slate-500">{errorMsg || 'Could not locate verifier account.'}</p>
        <Link
          href="/institute/payment-settings/manual"
          className="inline-flex items-center gap-2 px-5 py-2 bg-teal-600 text-white rounded-xl text-xs font-bold shadow-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Bank Transfer Verifier</span>
        </Link>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6 w-full pb-10 animate-in fade-in duration-300">
      
      {/* Top Header */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-xs flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/institute/payment-settings/manual"
            className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors bg-white dark:bg-slate-900 shadow-2xs"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black text-slate-800 dark:text-slate-100">{verifier.name}</h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200">
                Authorized Bank Verifier
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Exclusive authorized verifier for {verifier.assignedBankName}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="flex items-center gap-1.5 px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-2xs cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5 text-teal-600" />
          <span>Print Audit Statement</span>
        </button>
      </div>

      {/* Verifier Profile Card & Bank Authorization */}
      <div className="bg-linear-to-r from-slate-900 via-[#132847] to-slate-900 text-white rounded-3xl p-6 shadow-xl border border-slate-800 relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-6">
        
        <div className="flex items-start gap-4">
          <div className="w-16 h-16 rounded-2xl bg-teal-500 text-slate-900 font-black text-xl flex items-center justify-center shadow-lg shrink-0">
            {verifier.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-black text-white">{verifier.name}</h2>
              {verifier.employeeId && (
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-white/10 text-teal-300">
                  {verifier.employeeId}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-300 font-bold">{verifier.role}</p>

            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300 pt-2 font-medium">
              {verifier.contact && (
                <span className="flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-teal-400" />
                  {verifier.contact}
                </span>
              )}
              {verifier.email && (
                <span className="flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-teal-400" />
                  {verifier.email}
                </span>
              )}
              <span className="text-slate-400">Created: {verifier.createdAt}</span>
            </div>
          </div>
        </div>

        {/* Assigned Bank Box */}
        <div className="bg-white/10 backdrop-blur-xs p-4 rounded-2xl border border-white/15 min-w-[280px] space-y-1.5 shrink-0">
          <span className="text-[10px] font-black uppercase tracking-wider text-teal-300 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            Exclusive Authorized Bank Account
          </span>
          <div className="flex items-center gap-2 pt-0.5">
            <Landmark className="w-5 h-5 text-white" />
            <span className="text-base font-black text-white">{verifier.assignedBankName}</span>
          </div>
          <p className="text-xs font-mono text-slate-300">A/C: {verifier.assignedAccountNo}</p>
          <p className="text-[10px] text-teal-200/80 pt-1 border-t border-white/10">
            Only this verifier is authorized to approve &amp; deposit transactions routed to this account.
          </p>
        </div>

      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Pending for this Account</span>
          <p className="text-2xl font-black text-amber-600 mt-1">
            ₹{Math.round(verifier.totalPendingAmount).toLocaleString('en-IN')}/-
          </p>
          <span className="text-[10.5px] font-semibold text-amber-600/80 mt-0.5 block">
            {verifier.pendingCount} collection vouchers awaiting verification
          </span>
        </div>

        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Verified &amp; Banked</span>
          <p className="text-2xl font-black text-emerald-600 mt-1">
            ₹{Math.round(verifier.totalVerifiedAmount).toLocaleString('en-IN')}/-
          </p>
          <span className="text-[10.5px] font-semibold text-emerald-600/80 mt-0.5 block">
            {verifier.verifiedCount} vouchers successfully banked
          </span>
        </div>

        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Transactions Handled</span>
          <p className="text-2xl font-black text-slate-800 dark:text-slate-100 mt-1">
            {transactions.length} Records
          </p>
          <span className="text-[10.5px] font-semibold text-slate-400 mt-0.5 block">
            Desk cash receipts &amp; bank deposits
          </span>
        </div>

        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Clearance Rate</span>
          <p className="text-2xl font-black text-teal-600 mt-1">
            {transactions.length > 0 ? Math.round((verifier.verifiedCount / transactions.length) * 100) : 100}%
          </p>
          <span className="text-[10.5px] font-semibold text-teal-600/80 mt-0.5 block">
            Verification clearance efficiency
          </span>
        </div>

      </div>

      {/* Filter Controls Suite */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-5 shadow-xs space-y-4">
        
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-700">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-teal-600" />
            <h3 className="text-xs font-black text-slate-800 dark:text-slate-100 uppercase tracking-wider">
              Filter Verifier Transactions
            </h3>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="flex items-center gap-1 text-[11px] font-bold text-rose-500 hover:text-rose-600 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset All Filters</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-semibold">
          
          {/* Search Bar */}
          <div className="relative md:col-span-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search student, receipt, collector, ref..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-teal-500 font-semibold bg-white dark:bg-slate-900 shadow-2xs"
            />
          </div>

          {/* Collector / Receiver Filter */}
          <div>
            <select
              value={receiverFilter}
              onChange={e => setReceiverFilter(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:border-teal-500 font-semibold bg-white dark:bg-slate-900 shadow-2xs"
            >
              <option value="All">All Collectors (Receivers)</option>
              {uniqueReceivers.map(r => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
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
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">Date Filter:</span>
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

      {/* Account Transactions Ledger */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-xs space-y-4">
        
        {/* Tab Switcher & Status Heading */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-700 pb-3">
          <div>
            <h3 className="text-xs font-black text-slate-800 dark:text-slate-100 uppercase tracking-wider text-[#1b3a60]">
              Transactions Routed to {verifier.assignedBankName}
            </h3>
            <p className="text-[11px] text-slate-400">
              Only transactions for {verifier.assignedBankName} — verify pending cash vouchers directly into this account
            </p>
          </div>

          {/* Status Tabs: Default to PENDING */}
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

        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700 font-semibold">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="bg-slate-50 dark:bg-slate-900/80 font-black text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="px-4 py-3.5 w-12 text-center">S.No.</th>
                <th className="px-4 py-3.5">Date</th>
                <th className="px-4 py-3.5">Collector (Receiver)</th>
                <th className="px-4 py-3.5">Student / Receipt No.</th>
                <th className="px-4 py-3.5">Fee Head</th>
                <th className="px-4 py-3.5 text-right">Amount (₹)</th>
                <th className="px-4 py-3.5 text-center">Status</th>
                <th className="px-4 py-3.5">Bank Deposit Ref</th>
                <th className="px-4 py-3.5 text-center w-36">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700 text-slate-700 dark:text-slate-200">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400 font-medium">
                    <p className="text-sm font-bold text-slate-500 mb-1">
                      {activeTab === 'PENDING' ? 'No pending vouchers awaiting verification for this bank.' : 'No transactions match current filter criteria.'}
                    </p>
                    <p className="text-xs text-slate-400">All collection records for this account are up to date or try switching tabs.</p>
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
                        <span>{t.receiverName}</span>
                        <span className="text-[10px] text-slate-400 block font-normal">{t.receiverRole}</span>
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <div>
                        <span className="font-bold text-slate-800 dark:text-slate-100">{t.studentName}</span>
                        <span className="text-[10px] text-teal-600 block font-mono font-bold">{t.receiptNo}</span>
                      </div>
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
                          <Check className="w-3 h-3 text-emerald-600" /> Deposited to Bank
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-4 font-mono text-[11px]">
                      {t.depositRef ? (
                        <span className="text-slate-700 dark:text-slate-200 font-bold">{t.depositRef}</span>
                      ) : (
                        <span className="text-slate-400 italic">Awaiting deposit</span>
                      )}
                    </td>

                    <td className="px-4 py-4 text-center">
                      {t.status === 'Pending' ? (
                        <button
                          type="button"
                          onClick={() => handleOpenDepositModal(t)}
                          className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold transition-all shadow-xs cursor-pointer flex items-center gap-1.5 mx-auto"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>Verify &amp; Bank</span>
                        </button>
                      ) : (
                        <span className="text-[11px] text-emerald-600 font-bold flex items-center justify-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                        </span>
                      )}
                    </td>

                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

      </div>

      {/* VERIFY MODAL */}
      {depositModalOpen && selectedTx && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl w-full max-w-lg shadow-2xl p-6 space-y-6 animate-in zoom-in-95 duration-200">
            
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-teal-600" />
                <h3 className="text-base font-black text-slate-800 dark:text-slate-100">
                  Verify &amp; Deposit to {verifier.assignedBankName}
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
                <span className="text-slate-400">Authorized Verifier:</span>
                <span className="font-bold text-slate-800 dark:text-slate-100">{verifier.name} ({verifier.role})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Cash Collector / Receiver:</span>
                <span className="font-bold text-slate-800 dark:text-slate-100">{selectedTx.receiverName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Student &amp; Receipt:</span>
                <span className="font-bold text-slate-800 dark:text-slate-100">{selectedTx.studentName} ({selectedTx.receiptNo})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Amount:</span>
                <span className="font-black text-base text-teal-600">₹{Math.round(selectedTx.amount).toLocaleString('en-IN')}/-</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 dark:border-slate-700 pt-2">
                <span className="text-slate-400">Depositing into Assigned Account:</span>
                <span className="font-bold text-blue-600">{verifier.assignedBankName} (A/C: {verifier.assignedAccountNo})</span>
              </div>
            </div>

            <form onSubmit={handleConfirmDeposit} className="space-y-4 text-xs font-semibold">
              <div className="flex flex-col gap-1.5">
                <label className="text-slate-700 dark:text-slate-200 font-bold">Bank Deposit Slip / Challan Reference No. *</label>
                <input
                  type="text"
                  placeholder="e.g. DEP-HDFC-99182 / Branch Challan Ref"
                  value={depositRef}
                  onChange={e => setDepositRef(e.target.value)}
                  className="w-full px-4 py-2.5 border rounded-xl font-mono font-bold outline-none focus:border-teal-500 bg-white dark:bg-slate-900"
                  required
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-slate-700 dark:text-slate-200 font-bold">Deposit Narration / Audit Notes</label>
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
                  <span>Authorize &amp; Deposit to Bank</span>
                </button>
              </div>

            </form>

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
