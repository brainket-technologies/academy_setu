'use client'

import React, { useState, useEffect, useCallback } from 'react'
import {
  ArrowLeft, ShieldCheck, Landmark, Smartphone, CreditCard,
  Clock, Check, CheckCircle2, X, RefreshCw, AlertCircle, FileText,
  Search, TrendingUp, Coins, Plus, Upload, Trash2
} from 'lucide-react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import {
  fetchVerifierById,
  depositCashToBank,
  CashVerificationItem,
  VerifierRecord
} from '../../actions'

type DateFilter = 'all' | 'today' | 'yesterday' | 'week' | 'month' | 'custom'
type TabFilter = 'ALL' | 'PENDING' | 'VERIFIED'

function formatINR(n: number) {
  return `₹${Math.round(n).toLocaleString('en-IN')}`
}

function getDateRange(filter: DateFilter, from: string, to: string): { start: Date | null; end: Date | null } {
  const now = new Date()
  const sod = (d: Date) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x }
  const eod = (d: Date) => { const x = new Date(d); x.setHours(23, 59, 59, 999); return x }
  if (filter === 'today') return { start: sod(now), end: eod(now) }
  if (filter === 'yesterday') { const y = new Date(now); y.setDate(y.getDate() - 1); return { start: sod(y), end: eod(y) } }
  if (filter === 'week') { const s = new Date(now); s.setDate(s.getDate() - 6); return { start: sod(s), end: eod(now) } }
  if (filter === 'month') return { start: sod(new Date(now.getFullYear(), now.getMonth(), 1)), end: eod(now) }
  if (filter === 'custom' && from && to) return { start: sod(new Date(from)), end: eod(new Date(to)) }
  return { start: null, end: null }
}

function filterByDate(item: CashVerificationItem, filter: DateFilter, from: string, to: string): boolean {
  if (filter === 'all') return true
  if (!item.rawDate) return false
  const { start, end } = getDateRange(filter, from, to)
  if (!start || !end) return true
  const d = new Date(item.rawDate)
  return d >= start && d <= end
}

// Strictly exclude cash desk transactions — cash is handled ONLY on /institute/payment-settings/offline
function isNonCashTransaction(item: CashVerificationItem): boolean {
  const bank = (item.bankName || '').toLowerCase().trim()
  const acc = (item.bankAccountNo || '').toLowerCase().trim()
  const notes = (item.notes || '').toLowerCase()
  if (bank === 'cash in hand' || acc === 'n/a' || acc === '') return false
  if (notes.includes('desk counter cash') || notes.includes('cash collection')) return false
  return true
}

function getOnlineChannelLabel(item: CashVerificationItem): { label: string; isGateway: boolean } {
  const notes = (item.notes || '').toLowerCase()
  const receipt = (item.receiptNo || '').toLowerCase()
  if (notes.includes('gateway') || notes.includes('razorpay') || receipt.startsWith('pay_')) {
    return { label: 'Gateway', isGateway: true }
  }
  return { label: 'UPI / Manual', isGateway: false }
}

export default function VerifierProfilePage() {
  const params = useParams()
  const verifierId = params.id as string

  const [verifier, setVerifier] = useState<VerifierRecord | null>(null)
  const [transactions, setTransactions] = useState<CashVerificationItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [dateFilter, setDateFilter] = useState<DateFilter>('all')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [tabFilter, setTabFilter] = useState<TabFilter>('ALL')
  const [searchQuery, setSearchQuery] = useState('')

  const [verifyModal, setVerifyModal] = useState<CashVerificationItem | null>(null)
  const [verifyEntries, setVerifyEntries] = useState<{
    id: string
    amount: string
    ref: string
    fileName?: string
    fileData?: string
  }[]>([])
  const [verifyNotes, setVerifyNotes] = useState('')
  const [verifying, setVerifying] = useState(false)

  const [toastMsg, setToastMsg] = useState('')
  const [toastOpen, setToastOpen] = useState(false)
  const [toastType, setToastType] = useState<'success' | 'error'>('success')

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToastMsg(msg); setToastType(type); setToastOpen(true)
    setTimeout(() => setToastOpen(false), 3500)
  }

  const loadData = useCallback(async () => {
    try {
      setLoading(true); setError(null)
      const res = await fetchVerifierById(verifierId)
      if (res.success && res.verifier) {
        setVerifier(res.verifier)
        // Exclude cash transactions
        setTransactions((res.transactions || []).filter(isNonCashTransaction))
      } else {
        setError(res.error || 'Verifier not found')
      }
    } catch (e: any) { setError(e.message || 'Failed to load') }
    finally { setLoading(false) }
  }, [verifierId])

  useEffect(() => { loadData() }, [loadData])

  const filtered = transactions.filter(t => {
    if (!filterByDate(t, dateFilter, fromDate, toDate)) return false
    if (tabFilter === 'PENDING' && t.status !== 'Pending') return false
    if (tabFilter === 'VERIFIED' && t.status !== 'Verified & Deposited') return false
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      return (
        t.studentName.toLowerCase().includes(q) ||
        t.receiptNo.toLowerCase().includes(q) ||
        t.feeType.toLowerCase().includes(q) ||
        t.receiverName.toLowerCase().includes(q)
      )
    }
    return true
  })

  const pendingAmount = filtered.filter(t => t.status === 'Pending').reduce((s, t) => s + t.amount, 0)
  const verifiedCleared = filtered.filter(t => t.status === 'Verified & Deposited').reduce((s, t) => s + t.amount, 0)
  const totalRange = filtered.reduce((s, t) => s + t.amount, 0)
  const todayStr = new Date().toISOString().slice(0, 10)
  const todayIntake = transactions.filter(t => t.rawDate && t.rawDate.startsWith(todayStr)).reduce((s, t) => s + t.amount, 0)
  const pendingCount = filtered.filter(t => t.status === 'Pending').length
  const verifiedCount = filtered.filter(t => t.status === 'Verified & Deposited').length

  const upiItems = filtered.filter(t => !getOnlineChannelLabel(t).isGateway)
  const gatewayItems = filtered.filter(t => getOnlineChannelLabel(t).isGateway)

  const openVerifyModal = (item: CashVerificationItem) => {
    setVerifyModal(item)
    setVerifyEntries([
      { id: 'entry-1', amount: String(Math.round(item.amount)), ref: '', fileName: '', fileData: '' }
    ])
    setVerifyNotes('')
  }

  const handleEntryFileChange = (entryId: string, file?: File) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      setVerifyEntries(prev =>
        prev.map(en =>
          en.id === entryId ? { ...en, fileName: file.name, fileData: String(reader.result || '') } : en
        )
      )
    }
    reader.readAsDataURL(file)
  }

  const totalVerifiedInput = verifyEntries.reduce((sum, en) => sum + (parseFloat(en.amount) || 0), 0)

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!verifyModal) return

    const validEntries = verifyEntries.filter(en => en.ref.trim() && (parseFloat(en.amount) || 0) > 0)
    if (validEntries.length === 0) {
      showToast('Enter a valid amount and UTR / Reference number.', 'error')
      return
    }
    if (verifyEntries.some(en => !en.ref.trim() || (parseFloat(en.amount) || 0) <= 0)) {
      showToast('Every verification entry requires an amount (> 0) and UTR / Reference.', 'error')
      return
    }

    const combinedRef = validEntries.map(en => en.ref.trim()).join(', ')
    const totalAmt = validEntries.reduce((s, en) => s + (parseFloat(en.amount) || 0), 0)

    setVerifying(true)
    try {
      const res = await depositCashToBank({
        queueId: verifyModal.id,
        depositRef: combinedRef,
        verifiedBy: verifier?.name || 'Verifier',
        verifierId: verifier?.id,
        notes: verifyNotes,
        verifiedAmount: totalAmt,
        proofs: validEntries.map(en => ({
          amount: parseFloat(en.amount) || 0,
          ref: en.ref.trim(),
          fileName: en.fileName,
          fileData: en.fileData
        }))
      })
      if (res.success) {
        showToast(`Verified ${formatINR(totalAmt)} — Ref: ${combinedRef}`, 'success')
        setVerifyModal(null)
        setVerifyEntries([])
        setVerifyNotes('')
        loadData()
      } else showToast(res.error || 'Verification failed', 'error')
    } catch (err: any) { showToast(err.message || 'Error', 'error') }
    finally { setVerifying(false) }
  }

  const datePresets: { label: string; value: DateFilter }[] = [
    { label: 'All Time', value: 'all' },
    { label: 'Today', value: 'today' },
    { label: 'Yesterday', value: 'yesterday' },
    { label: 'Last 7 Days', value: 'week' },
    { label: 'This Month', value: 'month' },
    { label: 'Custom', value: 'custom' }
  ]

  if (loading) return (
    <div className="flex items-center justify-center min-h-64 gap-3">
      <RefreshCw className="w-6 h-6 animate-spin text-teal-600" />
      <span className="text-sm text-slate-500 font-semibold">Loading verifier profile...</span>
    </div>
  )

  if (error || !verifier) return (
    <div className="flex flex-col items-center justify-center min-h-64 gap-4">
      <AlertCircle className="w-10 h-10 text-rose-500" />
      <p className="text-sm font-bold text-slate-700">{error || 'Verifier not found'}</p>
      <Link href="/institute/payment-settings/manual" className="text-xs text-teal-600 hover:underline font-bold flex items-center gap-1">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Verifier Hub
      </Link>
    </div>
  )

  return (
    <div className="flex flex-col gap-6 w-full pb-10 animate-in fade-in duration-300">

      {/* BREADCRUMB */}
      <div className="flex items-center gap-3">
        <Link href="/institute/payment-settings/manual"
          className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-teal-600 font-bold transition-colors">
          <ArrowLeft className="w-3.5 h-3.5" />Online &amp; Verifier Hub
        </Link>
        <span className="text-slate-300 dark:text-slate-600">/</span>
        <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{verifier.name}</span>
      </div>

      {/* PROFILE BANNER */}
      <div className="bg-linear-to-r from-teal-700 via-teal-800 to-slate-900 text-white rounded-3xl p-6 shadow-lg border border-teal-700">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 rounded-2xl bg-teal-400/30 border-2 border-teal-400/50 flex items-center justify-center shrink-0">
              <span className="text-2xl font-black text-white">
                {verifier.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
              </span>
            </div>
            <div>
              <h1 className="text-xl font-black text-white">{verifier.name}</h1>
              <p className="text-sm text-teal-200 font-semibold">{verifier.role}</p>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${verifier.status === 'Active' ? 'bg-emerald-400/20 text-emerald-200 border-emerald-400/40' : 'bg-slate-400/20 text-slate-300 border-slate-400/40'}`}>
                  {verifier.status}
                </span>
                {verifier.employeeId && <span className="text-[10px] text-teal-300 font-mono">ID: {verifier.employeeId}</span>}
                {verifier.contact && <span className="text-[10px] text-teal-300">📞 {verifier.contact}</span>}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            <div className="flex flex-wrap gap-1.5">
              <span className="flex items-center gap-1 text-[9px] font-bold px-2 py-0.5 rounded-full border bg-blue-400/20 text-blue-200 border-blue-400/30">
                <Smartphone className="w-3 h-3" />UPI / Online Manual
              </span>
              <span className="flex items-center gap-1 text-[9px] font-bold px-2 py-0.5 rounded-full border bg-purple-400/20 text-purple-200 border-purple-400/30">
                <CreditCard className="w-3 h-3" />Payment Gateway
              </span>
            </div>
            <div className="bg-white/10 border border-white/20 rounded-2xl px-4 py-3">
              <div className="flex items-center gap-2 text-teal-200 text-[10px] font-bold uppercase tracking-wider mb-1">
                <Landmark className="w-3.5 h-3.5" />Assigned Bank Account (Exclusive)
              </div>
              <div className="font-black text-white">{verifier.assignedBankName}</div>
              <div className="text-teal-300 font-mono text-xs">A/C: {verifier.assignedAccountNo}</div>
            </div>
            <div className="text-[10px] text-teal-300 text-right">Authorized since {verifier.createdAt}</div>
          </div>
        </div>
      </div>

      {/* 3 DYNAMIC KPI BOXES */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {[
          { icon: <TrendingUp className="w-5 h-5 text-teal-600" />, label: 'Total Volume', value: formatINR(totalRange), sub: 'filtered period total', bg: 'bg-teal-50 dark:bg-teal-950/30', border: 'border-teal-200 dark:border-teal-800', tv: 'text-teal-700 dark:text-teal-400', showFilter: true },
          { icon: <Coins className="w-5 h-5 text-amber-600" />, label: 'Pending Verification', value: formatINR(pendingAmount), sub: `${pendingCount} awaiting check`, bg: 'bg-amber-50 dark:bg-amber-950/30', border: 'border-amber-200 dark:border-amber-800', tv: 'text-amber-700 dark:text-amber-400', showFilter: true },
          { icon: <CheckCircle2 className="w-5 h-5 text-emerald-600" />, label: 'Verified & Cleared', value: formatINR(verifiedCleared), sub: `${verifiedCount} reconciled`, bg: 'bg-emerald-50 dark:bg-emerald-950/30', border: 'border-emerald-200 dark:border-emerald-800', tv: 'text-emerald-700 dark:text-emerald-400', showFilter: true }
        ].map((box, i) => (
          <div key={i} className={`${box.bg} border ${box.border} rounded-2xl p-4 flex flex-col gap-1`}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">{box.icon}<span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wide leading-tight">{box.label}</span></div>
              {box.showFilter && (
                <select
                  value={dateFilter}
                  onChange={e => setDateFilter(e.target.value as any)}
                  className="text-[10px] font-bold bg-white/80 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-0.5 text-slate-600 dark:text-slate-300 outline-none cursor-pointer"
                >
                  <option value="ALL">All Time</option>
                  <option value="TODAY">Today</option>
                  <option value="7D">Last 7 Days</option>
                  <option value="MONTH">This Month</option>
                </select>
              )}
            </div>
            <div className={`text-xl font-black ${box.tv} mt-1`}>{box.value}</div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400">{box.sub}</div>
          </div>
        ))}
      </div>

      {/* ONLINE MANUAL vs GATEWAY SPLIT */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-2xl p-4 flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center shrink-0">
            <Smartphone className="w-5 h-5 text-blue-600" />
          </div>
          <div className="flex-1">
            <div className="text-[10px] font-bold text-blue-700 dark:text-blue-400 uppercase tracking-wide">Online Manual / UPI / Bank Transfer</div>
            <div className="text-lg font-black text-blue-800 dark:text-blue-300">{formatINR(upiItems.reduce((s, t) => s + t.amount, 0))}</div>
            <div className="text-[10px] text-blue-600">{upiItems.length} records · {upiItems.filter(t => t.status === 'Pending').length} pending</div>
          </div>
        </div>
        <div className="bg-purple-50 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-800 rounded-2xl p-4 flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-purple-500/20 flex items-center justify-center shrink-0">
            <CreditCard className="w-5 h-5 text-purple-600" />
          </div>
          <div className="flex-1">
            <div className="text-[10px] font-bold text-purple-700 dark:text-purple-400 uppercase tracking-wide">Payment Gateway (Razorpay)</div>
            <div className="text-lg font-black text-purple-800 dark:text-purple-300">{formatINR(gatewayItems.reduce((s, t) => s + t.amount, 0))}</div>
            <div className="text-[10px] text-purple-600">{gatewayItems.length} records · {gatewayItems.filter(t => t.status === 'Pending').length} pending</div>
          </div>
        </div>
      </div>

      {/* DATE FILTER + SEARCH */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 flex flex-col gap-3 shadow-xs">
        <div className="flex flex-wrap gap-2">
          {datePresets.map(p => (
            <button key={p.value} type="button" onClick={() => setDateFilter(p.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${dateFilter === p.value ? 'bg-teal-600 text-white shadow-xs' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-teal-50 hover:text-teal-700'}`}>
              {p.label}
            </button>
          ))}
        </div>
        {dateFilter === 'custom' && (
          <div className="flex flex-wrap items-center gap-3">
            {[{ label: 'From', val: fromDate, set: setFromDate }, { label: 'To', val: toDate, set: setToDate }].map(d => (
              <div key={d.label} className="flex items-center gap-2">
                <label className="text-xs font-bold text-slate-600 dark:text-slate-300">{d.label}</label>
                <input type="date" value={d.val} onChange={e => d.set(e.target.value)}
                  className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-xs outline-none focus:border-teal-500 bg-white dark:bg-slate-900" />
              </div>
            ))}
          </div>
        )}
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-3.5 h-3.5" />
            <input type="text" placeholder="Search student, receipt, fee type..."
              value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs outline-none focus:border-teal-500 font-semibold w-full bg-white dark:bg-slate-900 shadow-2xs" />
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700">
            {([
              { v: 'ALL' as TabFilter, label: `All (${filtered.length})` },
              { v: 'PENDING' as TabFilter, label: `Pending (${pendingCount})` },
              { v: 'VERIFIED' as TabFilter, label: `Verified (${verifiedCount})` }
            ]).map(tab => (
              <button key={tab.v} type="button" onClick={() => setTabFilter(tab.v)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${tabFilter === tab.v ? (tab.v === 'PENDING' ? 'bg-amber-500 text-white' : tab.v === 'VERIFIED' ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900') : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'}`}>
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* LEDGER TABLE */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700 flex items-center justify-between">
          <span className="text-sm font-black text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <FileText className="w-4 h-4 text-teal-600" />Online &amp; Gateway Verification Ledger
            <span className="text-xs font-bold text-slate-400">({filtered.length} records)</span>
          </span>
          <button type="button" onClick={loadData}
            className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer">
            <RefreshCw className="w-3 h-3 text-teal-600" />Refresh
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse font-semibold">
            <thead className="bg-slate-50 dark:bg-slate-900/80 font-black text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="px-4 py-3.5 w-10 text-center">#</th>
                <th className="px-4 py-3.5">Channel</th>
                <th className="px-4 py-3.5">Date</th>
                <th className="px-4 py-3.5">Student / Receipt</th>
                <th className="px-4 py-3.5">Fee Type</th>
                <th className="px-4 py-3.5 text-right">Amount</th>
                <th className="px-4 py-3.5 text-center">Status</th>
                <th className="px-4 py-3.5 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700 text-slate-700 dark:text-slate-200">
              {filtered.length === 0 ? (
                <tr><td colSpan={8} className="py-12 text-center text-slate-400 font-medium">No online manual or gateway records for the selected filter.</td></tr>
              ) : filtered.map((t, idx) => {
                const ch = getOnlineChannelLabel(t)
                return (
                  <tr key={t.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-700/30 transition-colors">
                    <td className="px-4 py-3.5 text-center font-bold text-slate-400">{idx + 1}</td>
                    <td className="px-4 py-3.5">
                      <span className={`flex items-center gap-1 w-fit text-[9px] font-bold px-2 py-0.5 rounded-full border ${ch.isGateway ? 'bg-purple-50 text-purple-700 border-purple-200' : 'bg-blue-50 text-blue-700 border-blue-200'}`}>
                        {ch.isGateway ? <CreditCard className="w-2.5 h-2.5" /> : <Smartphone className="w-2.5 h-2.5" />}
                        {ch.label}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[11px] text-slate-500 whitespace-nowrap">{t.collectionDate}</td>
                    <td className="px-4 py-3.5">
                      <div className="font-bold text-slate-800 dark:text-slate-100">{t.studentName}</div>
                      <div className="text-[10px] text-teal-600 font-mono font-bold">{t.receiptNo}</div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300">{t.feeType}</td>
                    <td className="px-4 py-3.5 text-right font-black text-sm text-slate-900 dark:text-slate-100">{formatINR(t.amount)}/-</td>
                    <td className="px-4 py-3.5 text-center">
                      {t.status === 'Pending' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                          <Clock className="w-3 h-3" /> Pending
                        </span>
                      ) : (
                        <div className="flex flex-col items-center gap-0.5">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <Check className="w-3 h-3" /> Verified
                          </span>
                          {t.verifiedAt && <span className="text-[9px] text-slate-400 font-mono">{t.verifiedAt}</span>}
                          {t.depositRef && <span className="text-[9px] text-slate-400 font-mono">{t.depositRef}</span>}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      {t.status === 'Pending' ? (
                        <button type="button" onClick={() => openVerifyModal(t)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-[11px] font-bold transition-all shadow-xs cursor-pointer">
                          <ShieldCheck className="w-3 h-3" />Verify
                        </button>
                      ) : (
                        <span className="text-[11px] text-emerald-600 font-bold flex items-center justify-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Cleared
                        </span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {filtered.length > 0 && (
          <div className="px-6 py-3 bg-slate-50 dark:bg-slate-900/60 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between flex-wrap gap-2">
            <span className="text-xs text-slate-400 font-semibold">
              {filtered.length} records · Pending: {formatINR(pendingAmount)} · Verified: {formatINR(verifiedCleared)}
            </span>
            <span className="text-xs font-black text-slate-700 dark:text-slate-200">Total: {formatINR(totalRange)}</span>
          </div>
        )}
      </div>

      {/* VERIFY MODAL (SINGLE OR MULTIPLE PROOFS + VARIABLE AMOUNT) */}
      {verifyModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl w-full max-w-lg shadow-2xl p-6 space-y-4 animate-in zoom-in-95 duration-200 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-teal-600" />
                <div>
                  <h3 className="text-base font-black text-slate-800 dark:text-slate-100">Verify Online Payment</h3>
                  <p className="text-[10px] text-slate-400 font-normal">Supports single or multiple split transactions, proof uploads &amp; varying amounts</p>
                </div>
              </div>
              <button type="button" onClick={() => setVerifyModal(null)}
                className="w-8 h-8 rounded-full border border-slate-200 text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Summary & Variance Bar */}
            <div className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-100">{verifyModal.studentName}</div>
                  <div className="text-[10px] text-teal-600 font-mono">{verifyModal.receiptNo}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{verifyModal.feeType} · {verifyModal.collectionDate}</div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-slate-400 font-bold uppercase">Requested</div>
                  <div className="text-lg font-black text-slate-900 dark:text-slate-100">{formatINR(verifyModal.amount)}</div>
                  <div className="text-[10px] text-slate-400">{getOnlineChannelLabel(verifyModal).label}</div>
                </div>
              </div>

              {verifyModal.notes && (
                <div className="pt-2 border-t border-slate-200 dark:border-slate-700 space-y-1 text-xs">
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">Payment Remark</span>
                  <p className="text-slate-700 dark:text-slate-200 font-semibold bg-white dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
                    {verifyModal.notes}
                  </p>
                </div>
              )}

              <div className="pt-2 border-t border-slate-200 dark:border-slate-700 space-y-1.5">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Attached Payment Screenshot</span>
                {verifyModal.attachments && verifyModal.attachments.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {verifyModal.attachments.map((att, idx) => {
                      const src = att.dataUrl || att.fileData || ''
                      const title = att.name || att.fileName || `Screenshot #${idx + 1}`
                      const isImg = src.startsWith('data:image') || /\.(png|jpe?g|webp|gif)$/i.test(title)
                      return (
                        <div key={idx} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-2 space-y-1">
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
                  <p className="text-[11px] text-slate-400 italic bg-white dark:bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
                    No screenshot attached at fee collection.
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-700 text-xs">
                <span className="font-bold text-slate-600 dark:text-slate-300">
                  Total Verified: <strong className="text-teal-700 dark:text-teal-300">{formatINR(totalVerifiedInput)}</strong>
                </span>
                {(() => {
                  const diff = Math.round(totalVerifiedInput - verifyModal.amount)
                  if (diff === 0) return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">Exact Match</span>
                  if (diff < 0) return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700">Short by {formatINR(Math.abs(diff))}</span>
                  return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-700">Excess by {formatINR(diff)}</span>
                })()}
              </div>
            </div>

            <form onSubmit={handleVerify} className="space-y-4 text-xs font-semibold">
              {/* Multiple / Single Verification Entries */}
              <div className="space-y-3">
                {verifyEntries.map((entry, idx) => (
                  <div key={entry.id} className="border border-slate-200 dark:border-slate-700 rounded-2xl p-3.5 space-y-3 bg-white dark:bg-slate-900/40">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black text-teal-700 dark:text-teal-300 uppercase tracking-wider">
                        Transaction Proof #{idx + 1}
                      </span>
                      {verifyEntries.length > 1 && (
                        <button type="button" onClick={() => setVerifyEntries(prev => prev.filter(e => e.id !== entry.id))}
                          className="text-rose-500 hover:text-rose-700 flex items-center gap-1 text-[10px] font-bold cursor-pointer">
                          <Trash2 className="w-3 h-3" />Remove
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="flex flex-col gap-1">
                        <label className="text-[11px] text-slate-600 dark:text-slate-300 font-bold">Verified Amount (₹) *</label>
                        <input
                          type="number"
                          min="1"
                          step="any"
                          value={entry.amount}
                          onChange={e => setVerifyEntries(prev => prev.map(en => en.id === entry.id ? { ...en, amount: e.target.value } : en))}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl font-black outline-none focus:border-teal-500 bg-white dark:bg-slate-900"
                          required
                        />
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="text-[11px] text-slate-600 dark:text-slate-300 font-bold">UTR / Gateway Ref *</label>
                        <input
                          type="text"
                          value={entry.ref}
                          onChange={e => setVerifyEntries(prev => prev.map(en => en.id === entry.id ? { ...en, ref: e.target.value } : en))}
                          placeholder="e.g. UTR123456 / pay_..."
                          className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl font-semibold outline-none focus:border-teal-500 bg-white dark:bg-slate-900"
                          required
                          autoFocus={idx === 0}
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-[11px] text-slate-600 dark:text-slate-300 font-bold">Upload Proof / Statement (Optional)</label>
                      <div className="flex items-center gap-2">
                        <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-dashed border-teal-400 bg-teal-50/50 dark:bg-teal-950/30 text-teal-700 dark:text-teal-300 text-[11px] font-bold cursor-pointer hover:bg-teal-50">
                          <Upload className="w-3.5 h-3.5" />
                          <span>{entry.fileName ? 'Change File' : 'Attach Screenshot / PDF'}</span>
                          <input
                            type="file"
                            accept="image/*,.pdf"
                            className="hidden"
                            onChange={e => handleEntryFileChange(entry.id, e.target.files?.[0])}
                          />
                        </label>
                        {entry.fileName && (
                          <span className="text-[10px] text-emerald-700 dark:text-emerald-300 font-bold truncate max-w-44">
                            ✓ {entry.fileName}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => setVerifyEntries(prev => [...prev, { id: `entry-${Date.now()}`, amount: '', ref: '', fileName: '', fileData: '' }])}
                  className="w-full py-2 border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-teal-400 text-teal-600 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-teal-50/40 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Another Transaction / Split Proof</span>
                </button>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-slate-700 dark:text-slate-200 font-bold">Remarks (Optional)</label>
                <input type="text" value={verifyNotes} onChange={e => setVerifyNotes(e.target.value)}
                  placeholder="Verification notes or reason for amount difference..."
                  className="w-full px-4 py-2.5 border rounded-xl font-semibold outline-none focus:border-teal-500 bg-white dark:bg-slate-900" />
              </div>

              <div className="bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 rounded-xl px-3 py-2 text-[10.5px] text-teal-700 dark:text-teal-300 font-normal">
                Verifying as <strong>{verifier.name}</strong> — Final verified amount <strong>{formatINR(totalVerifiedInput)}</strong> will be recorded.
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-700">
                <button type="button" onClick={() => setVerifyModal(null)}
                  className="px-5 py-2.5 border border-slate-200 dark:border-slate-700 text-slate-500 rounded-xl font-bold hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer">Cancel</button>
                <button type="submit" disabled={verifying}
                  className="flex items-center gap-2 px-6 py-2.5 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white rounded-xl font-bold transition-all shadow-md cursor-pointer">
                  {verifying ? <RefreshCw className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                  <span>Verify {formatINR(totalVerifiedInput)}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TOAST */}
      {toastOpen && (
        <div className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 animate-in slide-in-from-bottom-5 duration-300 ${toastType === 'success' ? 'bg-slate-900 text-white' : 'bg-rose-600 text-white'}`}>
          {toastType === 'success' ? <CheckCircle2 className="w-5 h-5 text-emerald-400" /> : <AlertCircle className="w-5 h-5 text-white" />}
          <span className="text-xs font-bold">{toastMsg}</span>
        </div>
      )}
    </div>
  )
}
