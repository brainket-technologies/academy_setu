'use client'

import React, { useState, useEffect, Suspense } from 'react'
import {
  Search, CheckCircle2, X, Landmark, Clock, Check, AlertCircle,
  ArrowUpRight, ShieldCheck, RefreshCw, User, Coins,
  Plus, ExternalLink, CreditCard, Smartphone, Info, Lock, Unlock,
  Copy, Eye, Sparkles, QrCode
} from 'lucide-react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import {
  fetchVerificationQueue,
  fetchVerifiers,
  saveVerifier,
  fetchStaffForReceivers,
  fetchBankAccounts,
  fetchOnlineManualSettings,
  saveOnlineManualSettings,
  CashVerificationItem,
  VerifierRecord,
  StaffOption,
  BankAccountOption,
  OnlineManualSettings
} from '../actions'

type MainTab = 'verifiers' | 'online-manual' | 'gateway'

function formatINR(n: number) {
  return `₹${Math.round(n).toLocaleString('en-IN')}`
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
    return { label: 'Payment Gateway', isGateway: true }
  }
  return { label: 'Online Manual / UPI', isGateway: false }
}

function MergedOnlinePaymentContent() {
  const searchParams = useSearchParams()
  const initialTab = (searchParams.get('tab') as MainTab) || 'verifiers'
  const [mainTab, setMainTab] = useState<MainTab>(
    initialTab === 'online-manual' || initialTab === 'gateway' ? initialTab : 'verifiers'
  )

  // ── VERIFIERS & ONLINE QUEUE STATE ──
  const [queue, setQueue] = useState<CashVerificationItem[]>([])
  const [verifiers, setVerifiers] = useState<VerifierRecord[]>([])
  const [staffOptions, setStaffOptions] = useState<StaffOption[]>([])
  const [bankAccounts, setBankAccounts] = useState<BankAccountOption[]>([])
  const [activeVerifierId, setActiveVerifierId] = useState<string>('')
  const [boxDateFilter, setBoxDateFilter] = useState<'All' | 'Today' | 'Yesterday' | '7d' | 'Month'>('All')
  const [defaultCashVerifierId, setDefaultCashVerifierId] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('defaultCashVerifierId') || ''
    }
    return ''
  })

  const [loading, setLoading] = useState(true)

  const [createVerifierModalOpen, setCreateVerifierModalOpen] = useState(false)
  const [editingVerifierId, setEditingVerifierId] = useState<string | null>(null)
  const [newStaffId, setNewStaffId] = useState('')
  const [newVerifierName, setNewVerifierName] = useState('')
  const [newVerifierRole, setNewVerifierRole] = useState('Chief Auditor')
  const [newVerifierBankId, setNewVerifierBankId] = useState('')
  const [newBankName, setNewBankName] = useState('')
  const [newAccountNo, setNewAccountNo] = useState('')
  const [newIfscCode, setNewIfscCode] = useState('')
  const [newUpiId, setNewUpiId] = useState('')
  const [newQrAttachment, setNewQrAttachment] = useState('')
  const [verifierQrMap, setVerifierQrMap] = useState<Record<string, string>>(() => {
    if (typeof window !== 'undefined') {
      try {
        return JSON.parse(localStorage.getItem('verifierQrMap') || '{}')
      } catch {
        return {}
      }
    }
    return {}
  })
  const [previewQrUrl, setPreviewQrUrl] = useState<string | null>(null)
  const [savingVerifier, setSavingVerifier] = useState(false)
  const [bankAlreadyUsed, setBankAlreadyUsed] = useState(false)

  // ── ONLINE MANUAL SETTINGS STATE ──
  const [manualEnabled, setManualEnabled] = useState(true)
  const [receiverName, setReceiverName] = useState('Cosmopolitan Institute Fee Desk')
  const [bankName, setBankName] = useState('HDFC Bank Ltd')
  const [accountNo, setAccountNo] = useState('50100492817263')
  const [ifscCode, setIfscCode] = useState('HDFC0001824')
  const [branchName, setBranchName] = useState('Knowledge Park, New Delhi')
  const [upiId, setUpiId] = useState('cosmopolitan.inst@okhdfcbank')
  const [instructions, setInstructions] = useState(
    'Transfer the exact fee amount via UPI or NetBanking. Enter Transaction UTR / Ref ID and attach receipt screenshot for instant verification.'
  )
  const [showToStudents, setShowToStudents] = useState(true)
  const [qrCodeUrl, setQrCodeUrl] = useState('')
  const [savingManual, setSavingManual] = useState(false)
  const [copiedField, setCopiedField] = useState<string | null>(null)

  // ── PAYMENT GATEWAY SETTINGS STATE ──
  const [gatewayEnabled, setGatewayEnabled] = useState(true)
  const [useLiveKey, setUseLiveKey] = useState('Yes')
  const [paymentKey, setPaymentKey] = useState('')
  const [paymentSecret, setPaymentSecret] = useState('')
  const [addCharge, setAddCharge] = useState(true)
  const [chargePercentage, setChargePercentage] = useState('0')
  const [agreed, setAgreed] = useState(false)

  // ── TOAST ──
  const [toastMsg, setToastMsg] = useState('')
  const [toastOpen, setToastOpen] = useState(false)
  const [toastType, setToastType] = useState<'success' | 'error'>('success')

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToastMsg(msg)
    setToastType(type)
    setToastOpen(true)
    setTimeout(() => setToastOpen(false), 3500)
  }

  const loadData = async () => {
    try {
      setLoading(true)
      const [queueRes, verRes, staffRes, bankRes, manualRes] = await Promise.all([
        fetchVerificationQueue(),
        fetchVerifiers(),
        fetchStaffForReceivers(),
        fetchBankAccounts(),
        fetchOnlineManualSettings()
      ])
      if (queueRes.success && queueRes.data) setQueue(queueRes.data)
      if (verRes.success && verRes.data) {
        setVerifiers(verRes.data)
        if (verRes.data.length > 0 && !activeVerifierId) setActiveVerifierId(verRes.data[0].id)
      }
      if (staffRes.success && staffRes.data) setStaffOptions(staffRes.data)
      if (bankRes.success && bankRes.data) setBankAccounts(bankRes.data)
      if (manualRes.success && manualRes.data) {
        const d = manualRes.data
        setManualEnabled(d.enabled)
        setReceiverName(d.receiverName)
        setBankName(d.bankName)
        setAccountNo(d.accountNo)
        setIfscCode(d.ifscCode)
        setBranchName(d.branchName)
        setUpiId(d.upiId)
        setInstructions(d.instructions)
        setShowToStudents(d.showToStudents)
        setQrCodeUrl(d.qrCodeUrl || '')
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const activeVerifier = verifiers.find(v => v.id === activeVerifierId) || verifiers[0]

  const handleStaffSelect = (staffId: string) => {
    setNewStaffId(staffId)
    const found = staffOptions.find(s => s.id === staffId)
    if (found) {
      setNewVerifierName(found.name)
      setNewVerifierRole(found.role.includes('Teacher') ? 'Academic Bursar' : (found.role || 'Authorized Verifier'))
    }
  }

  const handleBankSelect = (bankId: string) => {
    setNewVerifierBankId(bankId)
    const chosenBank = bankAccounts.find(b => b.id === bankId)
    if (chosenBank) setBankAlreadyUsed(verifiers.some(v => v.assignedBankName === chosenBank.bankName))
  }

  const handleCreateVerifier = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newStaffId || !newVerifierName) {
      showToast('Please select a staff member.', 'error')
      return
    }
    const bankNameClean = newBankName.trim()
    const accountNoClean = newAccountNo.trim()
    if (!bankNameClean || !accountNoClean) {
      showToast('Please enter Bank Name and Account Number.', 'error')
      return
    }
    const isDuplicateBank = verifiers.some(
      v => v.id !== editingVerifierId && v.assignedBankName.trim().toLowerCase() === bankNameClean.toLowerCase()
    )
    if (isDuplicateBank) {
      showToast('Bank already assigned to another verifier. Each bank has one dedicated verifier.', 'error')
      return
    }
    const chosenStaff = staffOptions.find(s => s.id === newStaffId)
    setSavingVerifier(true)
    try {
      const res = await saveVerifier({
        name: newVerifierName,
        employeeId: chosenStaff?.id || '',
        role: newVerifierRole || 'Authorized Verifier',
        email: chosenStaff?.email || '',
        contact: chosenStaff?.contact || '',
        assignedBankName: bankNameClean,
        assignedAccountNo: accountNoClean,
        status: 'Active'
      })
      if (res.success) {
        if (newQrAttachment) {
          const updatedMap = { ...verifierQrMap, [bankNameClean]: newQrAttachment }
          setVerifierQrMap(updatedMap)
          if (typeof window !== 'undefined') {
            localStorage.setItem('verifierQrMap', JSON.stringify(updatedMap))
          }
        }
        showToast(`Verifier "${newVerifierName}" authorized for ${bankNameClean}!`, 'success')
        setCreateVerifierModalOpen(false)
        setEditingVerifierId(null)
        setNewStaffId('')
        setNewVerifierName('')
        setNewVerifierBankId('')
        setNewBankName('')
        setNewAccountNo('')
        setNewIfscCode('')
        setNewUpiId('')
        setNewQrAttachment('')
        setBankAlreadyUsed(false)
        loadData()
      } else {
        showToast(res.error || 'Failed to create verifier', 'error')
      }
    } catch (err: any) {
      showToast(err.message || 'Error creating verifier', 'error')
    } finally {
      setSavingVerifier(false)
    }
  }

  const handleCopy = (text: string, field: string) => {
    navigator.clipboard.writeText(text)
    setCopiedField(field)
    setTimeout(() => setCopiedField(null), 2000)
  }

  const handleSaveManual = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!receiverName || !bankName || !accountNo || !ifscCode) {
      showToast('Please fill in Receiver Name, Bank Name, Account Number, and IFSC Code.', 'error')
      return
    }
    setSavingManual(true)
    try {
      const payload: OnlineManualSettings = {
        enabled: manualEnabled,
        receiverName,
        bankName,
        accountNo,
        ifscCode,
        branchName,
        upiId,
        instructions,
        showToStudents,
        qrCodeUrl
      }
      const res = await saveOnlineManualSettings(payload)
      if (res.success) {
        showToast('Online Manual Payment Settings saved & live for parents/students!', 'success')
      } else {
        showToast(res.error || 'Failed to save settings', 'error')
      }
    } catch (err: any) {
      showToast(err.message || 'Error saving settings', 'error')
    } finally {
      setSavingManual(false)
    }
  }

  const handleSaveGateway = (e: React.FormEvent) => {
    e.preventDefault()
    if (!paymentKey || !paymentSecret) {
      showToast('Please enter Razorpay Payment Key and Secret.', 'error')
      return
    }
    if (!agreed) {
      showToast('Please agree to the live key terms and conditions.', 'error')
      return
    }
    showToast('Payment Gateway credentials updated!', 'success')
  }

  // Strictly Online Manual & Gateway transactions — NO Cash transactions
  const onlineQueue = queue.filter(isNonCashTransaction)

  const pendingTotal = onlineQueue.filter(q => q.status === 'Pending').reduce((s, t) => s + t.amount, 0)
  const verifiedTotal = onlineQueue.filter(q => q.status === 'Verified & Deposited').reduce((s, t) => s + t.amount, 0)
  const totalOnlineVolume = pendingTotal + verifiedTotal
  const pendingCount = onlineQueue.filter(q => q.status === 'Pending').length
  const verifiedCount = onlineQueue.filter(q => q.status === 'Verified & Deposited').length
  const assignedBankNames = new Set(verifiers.map(v => v.assignedBankName))

  return (
    <div className="flex flex-col gap-6 w-full pb-10 animate-in fade-in duration-300">

      {/* ── MASTER HEADER ── */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl font-black text-slate-800 dark:text-slate-100">
              Online Payments, Gateway &amp; Bank Verifiers
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200">
              UPI · NetBanking · Gateway
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Unified hub for Bank Verifiers, Online Manual (UPI/Bank) setup, and Payment Gateway.{' '}
            <Link href="/institute/payment-settings/offline" className="text-teal-600 font-bold hover:underline">
              Cash is handled separately on Cash page →
            </Link>
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start lg:self-auto">
          <button
            type="button"
            onClick={() => setCreateVerifierModalOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /><span>+ Create Verifier</span>
          </button>
          <button
            type="button"
            onClick={loadData}
            className="flex items-center gap-1.5 px-3.5 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-2xs cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 text-teal-600" /><span>Sync</span>
          </button>
        </div>
      </div>

      {/* ════════════════════════════════════════════════════════════════ */}
      {/* TAB 1: BANK VERIFIERS & ONLINE QUEUE (NO CASH TRANSACTIONS)     */}
      {/* ════════════════════════════════════════════════════════════════ */}
      {mainTab === 'verifiers' && (
        <div className="flex flex-col gap-6">

          {/* STAT STRIP */}
          {(() => {
            const now = new Date()
            const todayStr = now.toISOString().split('T')[0]
            const yest = new Date(now); yest.setDate(yest.getDate() - 1)
            const yestStr = yest.toISOString().split('T')[0]
            const weekAgo = new Date(now); weekAgo.setDate(weekAgo.getDate() - 7)
            const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)

            const boxQueue = onlineQueue.filter(q => {
              if (boxDateFilter === 'All') return true
              const dStr = (q.rawDate || '').split('T')[0]
              if (boxDateFilter === 'Today') return dStr === todayStr
              if (boxDateFilter === 'Yesterday') return dStr === yestStr
              const d = new Date(q.rawDate || '')
              if (Number.isNaN(d.getTime())) return false
              if (boxDateFilter === '7d') return d >= weekAgo
              if (boxDateFilter === 'Month') return d >= monthStart
              return true
            })

            const bTotal = boxQueue.reduce((s, t) => s + t.amount, 0)
            const bPendingList = boxQueue.filter(t => t.status === 'Pending')
            const bPending = bPendingList.reduce((s, t) => s + t.amount, 0)
            const bVerifiedList = boxQueue.filter(t => t.status === 'Verified & Deposited')
            const bVerified = bVerifiedList.reduce((s, t) => s + t.amount, 0)

            const dateSelect = (
              <select
                value={boxDateFilter}
                onChange={e => setBoxDateFilter(e.target.value as any)}
                className="text-[10px] font-bold bg-white/80 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-slate-600 dark:text-slate-300 outline-none cursor-pointer"
              >
                <option value="All">All Time</option>
                <option value="Today">Today</option>
                <option value="Yesterday">Yesterday</option>
                <option value="7d">Last 7 Days</option>
                <option value="Month">This Month</option>
              </select>
            )

            return (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { icon: <Coins className="w-4 h-4 text-teal-600" />, label: 'Total Amount', value: formatINR(bTotal), sub: `${boxQueue.length} total online`, bg: 'bg-teal-50 dark:bg-teal-950/30', border: 'border-teal-200 dark:border-teal-800', showFilter: true },
                  { icon: <Clock className="w-4 h-4 text-amber-600" />, label: 'Pending for Verification', value: formatINR(bPending), sub: `${bPendingList.length} transactions`, bg: 'bg-amber-50 dark:bg-amber-950/30', border: 'border-amber-200 dark:border-amber-800', showFilter: true },
                  { icon: <CheckCircle2 className="w-4 h-4 text-emerald-600" />, label: 'Verified & Cleared', value: formatINR(bVerified), sub: `${bVerifiedList.length} transactions`, bg: 'bg-emerald-50 dark:bg-emerald-950/30', border: 'border-emerald-200 dark:border-emerald-800', showFilter: true },
                  { icon: <Landmark className="w-4 h-4 text-blue-600" />, label: 'Active Verifiers', value: String(verifiers.filter(v => v.status === 'Active').length), sub: `${assignedBankNames.size} banks (1:1)`, bg: 'bg-blue-50 dark:bg-blue-950/30', border: 'border-blue-200 dark:border-blue-800', showFilter: false }
                ].map((s, i) => (
                  <div key={i} className={`${s.bg} border ${s.border} rounded-2xl p-4 flex flex-col justify-between gap-2`}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-xl bg-white/60 dark:bg-white/10 flex items-center justify-center shrink-0">{s.icon}</div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold">{s.label}</div>
                      </div>
                      {s.showFilter && dateSelect}
                    </div>
                    <div>
                      <div className="text-base font-black text-slate-800 dark:text-slate-100 leading-tight">{s.value}</div>
                      <div className="text-[10px] text-slate-400">{s.sub}</div>
                    </div>
                  </div>
                ))}
              </div>
            )
          })()}

          {/* VERIFIER ROSTER — TABLE VIEW */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-black text-slate-700 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-teal-600" />Configured Bank Verifiers
              </span>
              <div className="flex items-center gap-3">
                <span className="text-[10px] font-bold text-slate-400">1 bank → 1 verifier · Click Open Profile for full details</span>
                <button type="button" onClick={() => setCreateVerifierModalOpen(true)}
                  className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-bold rounded-xl cursor-pointer flex items-center gap-1 shadow-sm">
                  <Plus className="w-3.5 h-3.5" />Add Verifier
                </button>
              </div>
            </div>

            {verifiers.length === 0 ? (
              <div className="bg-white dark:bg-slate-800 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl p-10 text-center">
                <ShieldCheck className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                <p className="text-sm font-bold text-slate-500">No verifiers configured yet</p>
                <p className="text-xs text-slate-400 mt-1">Create a verifier from existing staff and assign an exclusive bank account</p>
                <button type="button" onClick={() => setCreateVerifierModalOpen(true)}
                  className="mt-4 px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl cursor-pointer">
                  + Create First Verifier
                </button>
              </div>
            ) : (
              <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700 text-[10px] font-black text-slate-500 uppercase tracking-wider">
                        <th className="py-3 px-4">S. No.</th>
                        <th className="py-3 px-4">Verifier Name</th>
                        <th className="py-3 px-4">Assigned Bank</th>
                        <th className="py-3 px-4 text-center">QR Attachment</th>
                        <th className="py-3 px-4">Supported Modes</th>
                        <th className="py-3 px-4 text-right">Pending</th>
                        <th className="py-3 px-4 text-right">Verified</th>
                        <th className="py-3 px-4 text-center">Default to Receive Cash</th>
                        <th className="py-3 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700/70 text-xs">
                      {verifiers.map((v, idx) => {
                        const vQueue = onlineQueue.filter(q => q.bankName === v.assignedBankName)
                        const vPending = vQueue.filter(q => q.status === 'Pending').reduce((s, t) => s + t.amount, 0)
                        const vVerified = vQueue.filter(q => q.status === 'Verified & Deposited').reduce((s, t) => s + t.amount, 0)
                        const vPendingCount = vQueue.filter(q => q.status === 'Pending').length
                        const effectiveDefaultId = defaultCashVerifierId || verifiers[0]?.id
                        const isDefaultCash = effectiveDefaultId === v.id

                        return (
                          <tr key={v.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-700/30 transition-colors">
                            <td className="py-3.5 px-4 font-bold text-slate-400">{idx + 1}</td>
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 font-black text-xs flex items-center justify-center shrink-0">
                                  {v.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                                </div>
                                <div>
                                  <div className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                                    {v.name}
                                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full border ${v.status === 'Active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-500 border-slate-200'}`}>
                                      {v.status}
                                    </span>
                                  </div>
                                  <div className="text-[10px] text-slate-400">{v.role}</div>
                                </div>
                              </div>
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-1 text-blue-600 font-bold text-[11px]">
                                <Landmark className="w-3.5 h-3.5 shrink-0" /><span>{v.assignedBankName}</span>
                              </div>
                              <div className="text-slate-400 text-[10px] font-mono">A/C: {v.assignedAccountNo}</div>
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              {verifierQrMap[v.assignedBankName] ? (
                                <button
                                  type="button"
                                  onClick={() => setPreviewQrUrl(verifierQrMap[v.assignedBankName])}
                                  className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-50 hover:bg-teal-50 border border-slate-200 hover:border-teal-300 transition-colors cursor-pointer"
                                  title="Click to view QR"
                                >
                                  <img
                                    src={verifierQrMap[v.assignedBankName]}
                                    alt={`${v.assignedBankName} QR`}
                                    className="w-6 h-6 rounded object-cover"
                                  />
                                  <span className="text-[10px] font-bold text-teal-700">View QR</span>
                                </button>
                              ) : (
                                <span className="text-[10px] font-semibold text-slate-400">No QR</span>
                              )}
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="flex flex-wrap gap-1">
                                <span className="flex items-center gap-1 text-[9px] font-bold px-2 py-0.5 rounded-md border bg-blue-50 text-blue-700 border-blue-100">
                                  <Smartphone className="w-2.5 h-2.5" />Online Manual / UPI
                                </span>
                                <span className="flex items-center gap-1 text-[9px] font-bold px-2 py-0.5 rounded-md border bg-purple-50 text-purple-700 border-purple-100">
                                  <CreditCard className="w-2.5 h-2.5" />Payment Gateway
                                </span>
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <div className="font-black text-amber-700">{formatINR(vPending)}</div>
                              <div className="text-[10px] text-amber-500">{vPendingCount} items</div>
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <div className="font-black text-emerald-700">{formatINR(vVerified)}</div>
                              <div className="text-[10px] text-emerald-500">cleared</div>
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              {isDefaultCash ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  <CheckCircle2 className="w-3 h-3" />Default
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDefaultCashVerifierId(v.id)
                                    if (typeof window !== 'undefined') {
                                      localStorage.setItem('defaultCashVerifierId', v.id)
                                    }
                                  }}
                                  className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 hover:bg-teal-50 text-slate-600 hover:text-teal-700 border border-slate-200 hover:border-teal-200 transition-colors cursor-pointer"
                                >
                                  Set Default
                                </button>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <div className="inline-flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingVerifierId(v.id)
                                    setNewStaffId(v.employeeId || v.id)
                                    setNewVerifierName(v.name)
                                    setNewVerifierRole(v.role)
                                    setNewBankName(v.assignedBankName)
                                    setNewAccountNo(v.assignedAccountNo)
                                    setNewQrAttachment(verifierQrMap[v.assignedBankName] || '')
                                    setBankAlreadyUsed(false)
                                    setCreateVerifierModalOpen(true)
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold transition-colors cursor-pointer"
                                >
                                  Edit
                                </button>
                                <Link href={`/institute/payment-settings/verifiers/${v.id}`}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-700 text-[11px] font-bold transition-colors">
                                  Open Profile <ArrowUpRight className="w-3 h-3" />
                                </Link>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════ */}
      {/* TAB 2: ONLINE MANUAL SETUP                                      */}
      {/* ════════════════════════════════════════════════════════════════ */}
      {mainTab === 'online-manual' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

          <form onSubmit={handleSaveManual} className="lg:col-span-7 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-xs space-y-6 text-xs font-semibold text-slate-700 dark:text-slate-200">

            <div className="bg-slate-50 dark:bg-slate-900/60 p-4 border border-slate-200 dark:border-slate-700 rounded-2xl flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setManualEnabled(!manualEnabled)}
                  className={`w-11 h-6 rounded-full relative transition-colors cursor-pointer ${manualEnabled ? 'bg-teal-600' : 'bg-slate-300 dark:bg-slate-600'}`}
                >
                  <div className={`w-5 h-5 bg-white rounded-full absolute top-0.5 transition-all shadow-sm ${manualEnabled ? 'left-5.5' : 'left-0.5'}`}></div>
                </button>
                <div>
                  <span className="text-xs font-black text-[#1b3a60] dark:text-slate-200">
                    Accept Online Manual Payment from Parents &amp; Students
                  </span>
                  <p className="text-[11px] text-slate-400 font-medium">
                    When enabled, parents see these verified bank details in their portal to transfer fees directly.
                  </p>
                </div>
              </div>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${manualEnabled ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-200 text-slate-500'}`}>
                {manualEnabled ? 'Active' : 'Disabled'}
              </span>
            </div>

            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                Display Bank Account &amp; QR at Fee Collection Modal
              </span>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showToStudents}
                  onChange={e => setShowToStudents(e.target.checked)}
                  className="w-4 h-4 accent-teal-600 rounded"
                />
                <span className="text-xs font-bold text-teal-700 dark:text-teal-300">Show to Parent/Student</span>
              </label>
            </div>

            <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-700">
              <h3 className="text-xs font-black text-[#1b3a60] dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                <Landmark className="w-4 h-4 text-blue-600" />
                <span>Institute Bank Account &amp; Receiver Details</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <label className="text-slate-600 dark:text-slate-300 font-bold">Receiver / Account Holder Name *</label>
                  <input type="text" value={receiverName} onChange={e => setReceiverName(e.target.value)}
                    placeholder="e.g. Cosmopolitan Institute Fee Desk"
                    className="w-full px-4 py-2.5 border rounded-xl font-bold outline-none focus:border-teal-500 bg-white dark:bg-slate-900" required />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-slate-600 dark:text-slate-300 font-bold">Bank Name *</label>
                  <input type="text" value={bankName} onChange={e => setBankName(e.target.value)}
                    placeholder="e.g. HDFC Bank Ltd"
                    className="w-full px-4 py-2.5 border rounded-xl font-bold outline-none focus:border-teal-500 bg-white dark:bg-slate-900" required />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-slate-600 dark:text-slate-300 font-bold">Account Number *</label>
                  <input type="text" value={accountNo} onChange={e => setAccountNo(e.target.value)}
                    placeholder="e.g. 50100492817263"
                    className="w-full px-4 py-2.5 border rounded-xl font-mono font-bold outline-none focus:border-teal-500 bg-white dark:bg-slate-900" required />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-slate-600 dark:text-slate-300 font-bold">IFSC Code *</label>
                  <input type="text" value={ifscCode} onChange={e => setIfscCode(e.target.value.toUpperCase())}
                    placeholder="e.g. HDFC0001824"
                    className="w-full px-4 py-2.5 border rounded-xl font-mono font-bold outline-none focus:border-teal-500 bg-white dark:bg-slate-900 uppercase" required />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-slate-600 dark:text-slate-300 font-bold">Branch Name</label>
                  <input type="text" value={branchName} onChange={e => setBranchName(e.target.value)}
                    placeholder="e.g. Knowledge Park, New Delhi"
                    className="w-full px-4 py-2.5 border rounded-xl font-semibold outline-none focus:border-teal-500 bg-white dark:bg-slate-900" />
                </div>

                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <label className="text-slate-600 dark:text-slate-300 font-bold">Institute UPI ID (VPA)</label>
                  <input type="text" value={upiId} onChange={e => setUpiId(e.target.value)}
                    placeholder="e.g. cosmopolitan.inst@okhdfcbank"
                    className="w-full px-4 py-2.5 border rounded-xl font-mono font-bold outline-none focus:border-teal-500 bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300" />
                </div>

                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <label className="text-slate-600 dark:text-slate-300 font-bold">Instructions for Parents &amp; Students</label>
                  <textarea rows={3} value={instructions} onChange={e => setInstructions(e.target.value)}
                    className="w-full px-4 py-2.5 border rounded-xl font-normal outline-none focus:border-teal-500 bg-white dark:bg-slate-900 resize-none" />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end pt-4 border-t border-slate-100 dark:border-slate-700">
              <button type="submit" disabled={savingManual}
                className="flex items-center gap-2 px-8 py-2.5 bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white rounded-xl text-xs font-bold shadow-md transition-all cursor-pointer">
                {savingManual ? <RefreshCw className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                <span>Save &amp; Publish to Parents</span>
              </button>
            </div>
          </form>

          {/* Live Preview */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-slate-800 dark:text-slate-100 uppercase tracking-wider flex items-center gap-1.5">
                <Eye className="w-4 h-4 text-teal-600" /><span>Parent / Student View Preview</span>
              </span>
              <span className="text-[10px] font-bold text-slate-400">Live Preview</span>
            </div>

            <div className="bg-linear-to-b from-slate-900 to-[#12243d] text-white rounded-3xl p-6 shadow-xl border border-slate-800 space-y-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-teal-500 text-slate-900 font-black flex items-center justify-center">
                    <Landmark className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-white leading-tight">Official Fee Account</h4>
                    <span className="text-[10px] text-teal-300 font-semibold">{bankName || 'Institute Bank'}</span>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  Verified Direct
                </span>
              </div>

              <div className="space-y-3 text-xs bg-white/5 p-4 rounded-2xl border border-white/10">
                <div>
                  <span className="text-[10px] text-slate-400 block font-semibold">Account Holder / Receiver Name</span>
                  <span className="text-sm font-bold text-white">{receiverName || 'Cosmopolitan Institute Fee Desk'}</span>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <div>
                    <span className="text-[10px] text-slate-400 block font-semibold">Account Number</span>
                    <span className="text-base font-black font-mono tracking-wider text-teal-300">{accountNo || '50100492817263'}</span>
                  </div>
                  <button type="button" onClick={() => handleCopy(accountNo, 'acc')}
                    className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 transition-colors cursor-pointer">
                    {copiedField === 'acc' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <div>
                    <span className="text-[10px] text-slate-400 block font-semibold">IFSC Code</span>
                    <span className="text-xs font-mono font-bold text-white">{ifscCode || 'HDFC0001824'}</span>
                  </div>
                  <button type="button" onClick={() => handleCopy(ifscCode, 'ifsc')}
                    className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 transition-colors cursor-pointer">
                    {copiedField === 'ifsc' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>

                {branchName && (
                  <div className="pt-1">
                    <span className="text-[10px] text-slate-400 block font-semibold">Branch</span>
                    <span className="text-xs text-slate-300">{branchName}</span>
                  </div>
                )}

                {upiId && (
                  <div className="flex items-center justify-between pt-2 border-t border-white/10">
                    <div>
                      <span className="text-[10px] text-slate-400 block font-semibold">Instant UPI VPA</span>
                      <span className="text-xs font-mono font-bold text-amber-300">{upiId}</span>
                    </div>
                    <button type="button" onClick={() => handleCopy(upiId, 'upi')}
                      className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 transition-colors cursor-pointer">
                      {copiedField === 'upi' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                )}
              </div>

              <div className="p-3 bg-white/5 rounded-xl border border-white/10 text-[11px] text-slate-300 space-y-1">
                <span className="font-bold text-white flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-teal-400" /> Instructions for Parents:
                </span>
                <p className="text-[10.5px] text-slate-300 leading-relaxed">{instructions}</p>
              </div>
            </div>
          </div>

        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════ */}
      {/* TAB 3: PAYMENT GATEWAY SETUP                                    */}
      {/* ════════════════════════════════════════════════════════════════ */}
      {mainTab === 'gateway' && (
        <form onSubmit={handleSaveGateway} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-8 shadow-xs space-y-8 text-xs font-semibold text-slate-700 dark:text-slate-200">

          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-4">
            <span className="text-xs font-black text-slate-900 dark:text-slate-100 uppercase tracking-wider">Payment Gateway</span>
            <button type="button" onClick={() => setGatewayEnabled(!gatewayEnabled)}
              className={`w-10 h-5 rounded-full relative transition-colors cursor-pointer ${gatewayEnabled ? 'bg-teal-600' : 'bg-slate-200'}`}>
              <div className={`w-4 h-4 bg-white rounded-full absolute top-0.5 transition-all shadow-sm ${gatewayEnabled ? 'left-5.5' : 'left-0.5'}`}></div>
            </button>
          </div>

          <div className="space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
              <h3 className="text-xs font-black text-[#1b3a60] dark:text-slate-200 uppercase tracking-wider">Razor Pay</h3>
              <span className="px-3 py-1 rounded bg-red-50 text-red-500 font-bold text-[10px] border border-red-100">
                Note: Don&apos;t use the Test Key on LIVE, you&apos;ll be fully responsible for any wrong payment/transaction.
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
              <div className="flex flex-col gap-1.5">
                <label className="text-slate-500 font-bold">Are you using LIVE key?</label>
                <div className="flex items-center gap-4 mt-2 font-bold text-slate-800 dark:text-slate-200">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="useLiveKey" value="Yes" checked={useLiveKey === 'Yes'} onChange={e => setUseLiveKey(e.target.value)} className="accent-teal-600 w-4 h-4" />
                    <span>Yes</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="useLiveKey" value="No" checked={useLiveKey === 'No'} onChange={e => setUseLiveKey(e.target.value)} className="accent-teal-600 w-4 h-4" />
                    <span>No</span>
                  </label>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-slate-500 font-bold">Razorpay Payment Key *</label>
                <input type="text" placeholder="Enter Payment Key" value={paymentKey} onChange={e => setPaymentKey(e.target.value)}
                  className="w-full px-4 py-2.5 border rounded-lg outline-none font-bold bg-white dark:bg-slate-900" />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-slate-500 font-bold">Razorpay Payment Secret *</label>
                <input type="text" placeholder="Enter Payment Secret" value={paymentSecret} onChange={e => setPaymentSecret(e.target.value)}
                  className="w-full px-4 py-2.5 border rounded-lg outline-none font-bold bg-white dark:bg-slate-900" />
              </div>
            </div>
          </div>

          <hr className="border-slate-200 dark:border-slate-700" />

          <div className="space-y-4">
            <h3 className="text-xs font-black text-[#1b3a60] dark:text-slate-200 uppercase tracking-wider">Payment Gateway Charges</h3>
            <div className="flex items-center gap-4 bg-slate-50 dark:bg-slate-900/60 p-4 border border-slate-200 dark:border-slate-700 rounded-2xl">
              <button type="button" onClick={() => setAddCharge(!addCharge)}
                className={`w-10 h-5 rounded-full relative transition-colors cursor-pointer ${addCharge ? 'bg-teal-600' : 'bg-slate-200'}`}>
                <div className={`w-4 h-4 bg-white rounded-full absolute top-0.5 transition-all shadow-sm ${addCharge ? 'left-5.5' : 'left-0.5'}`}></div>
              </button>
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Do you want to add payment gateway charge on student?</span>
            </div>

            <div className="flex flex-col md:flex-row items-center justify-between gap-6 pt-2">
              <p className="text-xs text-slate-500 font-medium max-w-xl">
                How many percentage do you want to charge when a student pays through the payment gateway?
                <br />
                <span className="text-[10px] text-slate-400 font-medium">(Usually the payment gateway companies charge 2-3%, it&apos;ll be additionally added with the fees)(in %)</span>
              </p>
              <div className="w-full md:w-32">
                <input type="number" value={chargePercentage} onChange={e => setChargePercentage(e.target.value)}
                  className="w-full px-4 py-2 border rounded-lg text-center font-black text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900" />
              </div>
            </div>

            <div className="flex items-center gap-2.5 pt-4">
              <input type="checkbox" id="agreeCheck" checked={agreed} onChange={e => setAgreed(e.target.checked)} className="accent-teal-600 w-4 h-4 rounded" />
              <label htmlFor="agreeCheck" className="text-xs text-slate-600 dark:text-slate-300 cursor-pointer font-bold">
                I agree that I&apos;m using the <span className="px-1.5 py-0.5 bg-blue-100 text-blue-600 text-[10px] rounded uppercase font-black">LIVE</span> key and I&apos;m fully responsible for all the transactions.
              </label>
            </div>
          </div>

          <div className="flex justify-center pt-4">
            <button type="submit"
              className="px-10 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-bold transition-all shadow-md cursor-pointer">
              Save Gateway Settings
            </button>
          </div>

          <hr className="border-slate-200 dark:border-slate-700" />

          <div className="space-y-6">
            <h3 className="text-xs font-black text-[#1b3a60] dark:text-slate-200 uppercase tracking-wider">Verification Status</h3>
            <div className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 rounded-3xl p-8 max-w-3xl mx-auto">
              <div className="relative flex items-center justify-between">
                <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-1 bg-slate-200 z-0"></div>
                <div className="absolute left-0 w-1/2 top-1/2 -translate-y-1/2 h-1 bg-emerald-500 z-0"></div>

                <div className="relative z-10 flex flex-col items-center gap-2">
                  <span className="text-xs font-bold text-emerald-600">Verification Sent</span>
                  <div className="w-6 h-6 rounded-full bg-emerald-500 border-4 border-white shadow-md flex items-center justify-center text-white text-[10px]">
                    <Check className="w-3 h-3" />
                  </div>
                  <span className="text-[10px] text-slate-400 font-bold">Configured</span>
                </div>

                <div className="relative z-10 flex flex-col items-center gap-2">
                  <span className="text-xs font-bold text-emerald-600">Under Process</span>
                  <div className="w-6 h-6 rounded-full bg-emerald-500 border-4 border-white shadow-md flex items-center justify-center text-white text-[10px]">
                    <Check className="w-3 h-3" />
                  </div>
                  <span className="text-[10px] text-slate-400 font-bold">Active</span>
                </div>

                <div className="relative z-10 flex flex-col items-center gap-2">
                  <span className="text-xs font-bold text-slate-400">Completed</span>
                  <div className="w-6 h-6 rounded-full bg-slate-300 border-4 border-white shadow-md flex items-center justify-center text-white text-[10px]"></div>
                  <span className="text-[10px] text-slate-400 font-bold">Pending Bank KYC</span>
                </div>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* ── CREATE VERIFIER MODAL ── */}
      {createVerifierModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl w-full max-w-lg shadow-2xl p-6 space-y-5 animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-teal-600" />
                <div>
                  <h3 className="text-base font-black text-slate-800 dark:text-slate-100">Create Bank Verifier</h3>
                  <p className="text-[10px] text-slate-400 font-normal">Authorizes Online Manual (UPI) &amp; Gateway verification</p>
                </div>
              </div>
              <button type="button" onClick={() => setCreateVerifierModalOpen(false)}
                className="w-8 h-8 rounded-full border border-slate-200 text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateVerifier} className="space-y-4 text-xs font-semibold">
              <div className="flex flex-col gap-1.5">
                <label className="text-slate-700 dark:text-slate-200 font-bold">Select Existing Staff / Employee *</label>
                <select value={newStaffId} onChange={e => handleStaffSelect(e.target.value)}
                  className="w-full px-4 py-2.5 border rounded-xl font-bold outline-none focus:border-teal-500 bg-white dark:bg-slate-900 text-xs" required>
                  <option value="">-- Choose Staff Member --</option>
                  {staffOptions.map(s => (
                    <option key={s.id} value={s.id}>{s.name} ({s.role} · {s.type})</option>
                  ))}
                </select>
                {newVerifierName && (
                  <div className="flex items-center gap-2 mt-1 bg-teal-50 dark:bg-teal-950/40 border border-teal-100 rounded-xl px-3 py-2">
                    <User className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                    <span className="text-teal-700 dark:text-teal-300 font-bold">{newVerifierName}</span>
                    <span className="text-teal-500 text-[10px]">selected</span>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-slate-700 dark:text-slate-200 font-bold">Verifier Designation *</label>
                <input type="text" value={newVerifierRole} onChange={e => setNewVerifierRole(e.target.value)}
                  placeholder="e.g. Chief Auditor / Bursar / Head Reconciler"
                  className="w-full px-4 py-2.5 border rounded-xl font-semibold outline-none focus:border-teal-500 bg-white dark:bg-slate-900" required />
              </div>

              <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-800 rounded-xl p-3">
                <div className="flex items-start gap-2">
                  <Info className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                  <p className="text-blue-700 dark:text-blue-300 font-normal text-[10.5px]">
                    This verifier will verify <strong>Online Manual (UPI/Bank)</strong> and <strong>Payment Gateway</strong> transactions for their assigned bank account. Cash is handled on the Cash page.
                  </p>
                </div>
              </div>

              <div className="space-y-3 bg-slate-50 dark:bg-slate-900/50 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700">
                <label className="text-slate-700 dark:text-slate-200 font-bold flex items-center gap-1.5">
                  <Landmark className="w-3.5 h-3.5 text-blue-600" />
                  <span>Bank Account &amp; QR Details (1:1 Exclusive) *</span>
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] text-slate-600 dark:text-slate-300 font-bold">Bank Name *</label>
                    <input
                      type="text"
                      value={newBankName}
                      onChange={e => {
                        const val = e.target.value
                        setNewBankName(val)
                        setBankAlreadyUsed(
                          val.trim().length > 0 &&
                          verifiers.some(v => v.assignedBankName.trim().toLowerCase() === val.trim().toLowerCase())
                        )
                      }}
                      placeholder="e.g. HDFC Bank Ltd"
                      className={`w-full px-3.5 py-2 border rounded-xl font-semibold outline-none bg-white dark:bg-slate-900 ${bankAlreadyUsed ? 'border-rose-400 text-rose-600' : 'focus:border-teal-500'}`}
                      required
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] text-slate-600 dark:text-slate-300 font-bold">Account Number *</label>
                    <input
                      type="text"
                      value={newAccountNo}
                      onChange={e => setNewAccountNo(e.target.value)}
                      placeholder="e.g. 50100492817263"
                      className="w-full px-3.5 py-2 border rounded-xl font-semibold outline-none focus:border-teal-500 bg-white dark:bg-slate-900 font-mono"
                      required
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] text-slate-600 dark:text-slate-300 font-bold">IFSC Code</label>
                    <input
                      type="text"
                      value={newIfscCode}
                      onChange={e => setNewIfscCode(e.target.value.toUpperCase())}
                      placeholder="e.g. HDFC0001824"
                      className="w-full px-3.5 py-2 border rounded-xl font-semibold outline-none focus:border-teal-500 bg-white dark:bg-slate-900 font-mono uppercase"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] text-slate-600 dark:text-slate-300 font-bold">UPI ID</label>
                    <input
                      type="text"
                      value={newUpiId}
                      onChange={e => setNewUpiId(e.target.value)}
                      placeholder="e.g. institute@okhdfcbank"
                      className="w-full px-3.5 py-2 border rounded-xl font-semibold outline-none focus:border-teal-500 bg-white dark:bg-slate-900"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5 pt-1">
                  <label className="text-[11px] text-slate-600 dark:text-slate-300 font-bold flex items-center gap-1.5">
                    <QrCode className="w-3.5 h-3.5 text-teal-600" />
                    <span>QR Code Attachment</span>
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={e => {
                        const file = e.target.files?.[0]
                        if (!file) return
                        const reader = new FileReader()
                        reader.onload = () => {
                          if (typeof reader.result === 'string') {
                            setNewQrAttachment(reader.result)
                          }
                        }
                        reader.readAsDataURL(file)
                      }}
                      className="block w-full text-[11px] text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-[11px] file:font-bold file:bg-teal-50 file:text-teal-700 hover:file:bg-teal-100 cursor-pointer"
                    />
                    {newQrAttachment && (
                      <div className="relative shrink-0">
                        <img src={newQrAttachment} alt="QR Preview" className="w-10 h-10 rounded-lg object-cover border border-slate-200" />
                        <button
                          type="button"
                          onClick={() => setNewQrAttachment('')}
                          className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] flex items-center justify-center cursor-pointer"
                        >
                          ×
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {bankAlreadyUsed && (
                  <div className="flex items-center gap-1.5 text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    <p className="text-[10.5px] font-bold">Bank already has a verifier. Each bank supports only one dedicated verifier.</p>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-700">
                <button type="button" onClick={() => { setCreateVerifierModalOpen(false); setBankAlreadyUsed(false) }}
                  className="px-5 py-2.5 border border-slate-200 dark:border-slate-700 text-slate-500 rounded-xl font-bold hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer">Cancel</button>
                <button type="submit" disabled={savingVerifier || bankAlreadyUsed}
                  className="flex items-center gap-2 px-6 py-2.5 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-bold transition-all shadow-md cursor-pointer">
                  {savingVerifier ? <RefreshCw className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                  <span>Authorize Verifier</span>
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

export default function PaymentVerifierPage() {
  return (
    <Suspense fallback={<div className="p-8 text-xs font-bold text-slate-400">Loading Online Payment &amp; Verifier Hub...</div>}>
      <MergedOnlinePaymentContent />
    </Suspense>
  )
}
