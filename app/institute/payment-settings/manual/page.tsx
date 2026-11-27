'use client'

import React, { useState, useEffect } from 'react'
import {
  Search, CheckCircle2, X, Landmark, Clock, Check, AlertCircle,
  ArrowUpRight, ShieldCheck, Download, RefreshCw, Filter, FileText, User, Coins,
  Plus, ExternalLink
} from 'lucide-react'
import Link from 'next/link'
import {
  fetchVerificationQueue,
  fetchVerifiers,
  saveVerifier,
  fetchStaffForReceivers,
  fetchBankAccounts,
  CashVerificationItem,
  VerifierRecord,
  StaffOption,
  BankAccountOption
} from '../actions'

export default function BankTransferVerifierPage() {
  const [queue, setQueue] = useState<CashVerificationItem[]>([])
  const [verifiers, setVerifiers] = useState<VerifierRecord[]>([])
  const [staffOptions, setStaffOptions] = useState<StaffOption[]>([])
  const [bankAccounts, setBankAccounts] = useState<BankAccountOption[]>([])
  const [activeVerifierId, setActiveVerifierId] = useState<string>('')
  
  const [pendingTotal, setPendingTotal] = useState<number>(0)
  const [verifiedTotal, setVerifiedTotal] = useState<number>(0)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'ALL' | 'PENDING' | 'VERIFIED'>('PENDING')
  const [searchQuery, setSearchQuery] = useState('')

  // Create Verifier Modal
  const [createVerifierModalOpen, setCreateVerifierModalOpen] = useState(false)
  const [newStaffId, setNewStaffId] = useState('')
  const [newVerifierName, setNewVerifierName] = useState('')
  const [newVerifierRole, setNewVerifierRole] = useState('Chief Auditor')
  const [newVerifierBankId, setNewVerifierBankId] = useState('')
  const [savingVerifier, setSavingVerifier] = useState(false)

  // Notification Toast
  const [toastMsg, setToastMsg] = useState('')
  const [toastOpen, setToastOpen] = useState(false)

  const loadData = async () => {
    try {
      setLoading(true)
      const [queueRes, verRes, staffRes, bankRes] = await Promise.all([
        fetchVerificationQueue(),
        fetchVerifiers(),
        fetchStaffForReceivers(),
        fetchBankAccounts()
      ])

      if (queueRes.success && queueRes.data) {
        setQueue(queueRes.data)
        setPendingTotal(queueRes.pendingTotal)
        setVerifiedTotal(queueRes.verifiedTotal)
      }
      if (verRes.success && verRes.data) {
        setVerifiers(verRes.data)
        if (verRes.data.length > 0 && !activeVerifierId) {
          setActiveVerifierId(verRes.data[0].id)
        }
      }
      if (staffRes.success && staffRes.data) {
        setStaffOptions(staffRes.data)
      }
      if (bankRes.success && bankRes.data) {
        setBankAccounts(bankRes.data)
        if (bankRes.data.length > 0 && !newVerifierBankId) {
          setNewVerifierBankId(bankRes.data[0].id)
        }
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
      setNewVerifierRole(found.role.includes('Faculty') ? 'Academic Bursar' : found.role)
    }
  }

  const handleCreateVerifier = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newVerifierName || !newVerifierBankId) {
      alert('Please choose an existing employee and assign an authorized bank account.')
      return
    }

    const chosenBank = bankAccounts.find(b => b.id === newVerifierBankId) || bankAccounts[0]
    const chosenStaff = staffOptions.find(s => s.id === newStaffId)

    setSavingVerifier(true)
    try {
      const res = await saveVerifier({
        name: newVerifierName,
        employeeId: chosenStaff ? chosenStaff.id : `EMP-VER-${Math.floor(100 + Math.random() * 900)}`,
        role: newVerifierRole || 'Authorized Verifier',
        email: chosenStaff?.email || '',
        contact: chosenStaff?.contact || '',
        assignedBankName: chosenBank.bankName,
        assignedAccountNo: chosenBank.accountNo,
        status: 'Active'
      })

      if (res.success) {
        setToastMsg(`Verifier "${newVerifierName}" created and assigned to ${chosenBank.bankName}!`)
        setToastOpen(true)
        setTimeout(() => setToastOpen(false), 3000)
        setCreateVerifierModalOpen(false)
        setNewStaffId('')
        setNewVerifierName('')
        loadData()
      } else {
        alert(res.error || 'Failed to create verifier')
      }
    } catch (err: any) {
      alert(err.message || 'Error creating verifier')
    } finally {
      setSavingVerifier(false)
    }
  }

  // Filter queue
  const filteredQueue = queue.filter(item => {
    if (activeTab === 'PENDING' && item.status !== 'Pending') return false
    if (activeTab === 'VERIFIED' && item.status !== 'Verified & Deposited') return false

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      return (
        item.receiverName.toLowerCase().includes(q) ||
        item.studentName.toLowerCase().includes(q) ||
        item.receiptNo.toLowerCase().includes(q) ||
        item.bankName.toLowerCase().includes(q) ||
        (item.depositRef && item.depositRef.toLowerCase().includes(q))
      )
    }
    return true
  })

  const pendingCount = queue.filter(q => q.status === 'Pending').length

  return (
    <div className="flex flex-col gap-6 w-full pb-10 animate-in fade-in duration-300">
      
      {/* Header */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-black text-slate-800 dark:text-slate-100">Bank Transfer Verifier</h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
              Account-Authorized Reconciler
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Only authorized verifiers can verify transactions for their assigned bank accounts
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start md:self-auto">
          <button
            type="button"
            onClick={() => setCreateVerifierModalOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ Create Verifier (From Staff)</span>
          </button>
          <button
            type="button"
            onClick={loadData}
            className="flex items-center gap-1.5 px-3.5 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-2xs cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 text-teal-600" />
            <span>Sync</span>
          </button>
        </div>
      </div>

      {/* ACTIVE VERIFIER SESSION & AUTHORIZATION BANNER */}
      <div className="bg-linear-to-r from-blue-900 via-indigo-900 to-slate-900 text-white rounded-3xl p-5 shadow-lg border border-blue-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-teal-500 text-slate-900 font-black text-lg flex items-center justify-center shrink-0 shadow-md">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-teal-300">
                Active Verifier Session
              </span>
              <span className="px-2 py-0.2 rounded-full text-[9px] font-bold bg-white/20 text-white">
                Bank-Locked Verification
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 mt-1">
              <select
                value={activeVerifierId}
                onChange={e => setActiveVerifierId(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-bold text-xs outline-none cursor-pointer"
              >
                {verifiers.map(v => (
                  <option key={v.id} value={v.id} className="text-slate-900 bg-white">
                    {v.name} ({v.role}) - Assigned to: {v.assignedBankName}
                  </option>
                ))}
              </select>

              {activeVerifier && (
                <span className="text-xs font-semibold text-teal-200 flex items-center gap-1">
                  <Landmark className="w-3.5 h-3.5 text-teal-400" />
                  Assigned Account: <strong>{activeVerifier.assignedBankName}</strong> (A/C: {activeVerifier.assignedAccountNo})
                </span>
              )}
            </div>
          </div>
        </div>

        {activeVerifier && (
          <Link
            href={`/institute/payment-settings/verifiers/${activeVerifier.id}`}
            className="flex items-center gap-1.5 px-4 py-2 bg-teal-500 hover:bg-teal-400 text-slate-900 rounded-xl text-xs font-bold transition-all shadow-md self-end lg:self-auto shrink-0"
          >
            <User className="w-3.5 h-3.5" />
            <span>View {activeVerifier.name}'s Audit Details</span>
            <ExternalLink className="w-3.5 h-3.5 ml-0.5" />
          </Link>
        )}
      </div>

      {/* Prominent Pending Amount Alert Card */}
      <div className="bg-linear-to-r from-amber-500/15 via-orange-500/10 to-amber-500/5 dark:from-amber-950/40 dark:to-orange-950/20 border-2 border-amber-400/60 dark:border-amber-600/50 rounded-3xl p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center shadow-md shrink-0">
            <Coins className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <span className="text-[11px] font-black uppercase tracking-wider text-amber-800 dark:text-amber-300">
              Total Pending Cash Awaiting Verifier &amp; Bank Deposit
            </span>
            <div className="flex items-baseline gap-3 mt-1">
              <h2 className="text-3xl font-black text-amber-700 dark:text-amber-400">
                ₹{Math.round(pendingTotal).toLocaleString('en-IN')}/-
              </h2>
              <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-amber-200/60 text-amber-900 dark:bg-amber-800/60 dark:text-amber-200">
                {pendingCount} Vouchers Pending
              </span>
            </div>
            <p className="text-xs text-amber-900/80 dark:text-amber-300/80 mt-1">
              Cash has been collected at desk counters by authorized receivers and is pending bank deposit verification.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-end md:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('PENDING')}
            className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold shadow-md transition-all cursor-pointer flex items-center gap-2"
          >
            <span>Review Pending Vouchers</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Verifier Roster Cards */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-black text-slate-700 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-teal-600" />
            <span>Configured Verifiers &amp; Assigned Banks</span>
          </span>
          <span className="text-[10px] font-bold text-slate-400">Click any verifier to inspect full ledger</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {verifiers.map(v => (
            <Link
              key={v.id}
              href={`/institute/payment-settings/verifiers/${v.id}`}
              className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 hover:border-teal-500 hover:shadow-md transition-all group flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 font-black text-xs flex items-center justify-center">
                    {v.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100 group-hover:text-teal-600 transition-colors">
                      {v.name}
                    </h4>
                    <span className="text-[10px] text-slate-400 block">{v.role}</span>
                  </div>
                </div>
                <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Active
                </span>
              </div>

              <div className="bg-slate-50 dark:bg-slate-900/60 p-2.5 rounded-xl border border-slate-100 dark:border-slate-700 text-[11px] space-y-1">
                <div className="flex items-center gap-1 text-blue-600 font-bold">
                  <Landmark className="w-3.5 h-3.5" />
                  <span>{v.assignedBankName}</span>
                </div>
                <div className="flex justify-between text-slate-500 text-[10.5px]">
                  <span>A/C: {v.assignedAccountNo}</span>
                  <span className="font-bold text-amber-600">Pending: ₹{Math.round(v.totalPendingAmount).toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div className="flex items-center justify-between text-[10px] text-slate-400 border-t border-slate-100 dark:border-slate-700 pt-2">
                <span>Verified: ₹{Math.round(v.totalVerifiedAmount).toLocaleString('en-IN')}</span>
                <span className="text-teal-600 font-bold flex items-center gap-0.5 group-hover:underline">
                  Full Details <ArrowUpRight className="w-3 h-3" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Main Verification Queue Card */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-xs space-y-6">
        
        {/* Controls Bar: Tabs & Search */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-700 pb-4">
          
          {/* Tabs */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 w-fit">
            <button
              type="button"
              onClick={() => setActiveTab('PENDING')}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'PENDING'
                  ? 'bg-amber-500 text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              Pending Verification ({pendingCount})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('VERIFIED')}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'VERIFIED'
                  ? 'bg-emerald-600 text-white shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              Deposited to Bank
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('ALL')}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'ALL'
                  ? 'bg-slate-800 text-white shadow-2xs dark:bg-slate-200 dark:text-slate-900'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              All Records ({queue.length})
            </button>
          </div>

          {/* Search */}
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-3.5 h-3.5" />
            <input
              type="text"
              placeholder="Search receiver, student, receipt, bank..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs outline-none focus:border-teal-500 font-semibold w-full bg-white dark:bg-slate-900 shadow-2xs"
            />
          </div>

        </div>

        {/* Verification Queue Table */}
        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700 font-semibold">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="bg-slate-50 dark:bg-slate-900/80 font-black text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="px-4 py-3.5 w-12 text-center">S.No.</th>
                <th className="px-4 py-3.5">Collection Date</th>
                <th className="px-4 py-3.5">Receiver (Collector)</th>
                <th className="px-4 py-3.5">Student / Receipt No.</th>
                <th className="px-4 py-3.5">Fee Head</th>
                <th className="px-4 py-3.5 text-right">Cash Amount (₹)</th>
                <th className="px-4 py-3.5">Designated Deposit Bank</th>
                <th className="px-4 py-3.5 text-center">Status</th>
                <th className="px-4 py-3.5 text-center w-40">Verifier Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700 text-slate-700 dark:text-slate-200">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-teal-600" />
                    <span>Loading verification queue records...</span>
                  </td>
                </tr>
              ) : filteredQueue.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-slate-400 font-medium">
                    No cash collection records matching current filter.
                  </td>
                </tr>
              ) : (
                filteredQueue.map((item, idx) => {
                  const isAccountMatch = activeVerifier && item.bankName === activeVerifier.assignedBankName
                  const assignedVerifierForBank = verifiers.find(v => v.assignedBankName === item.bankName)

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-700/30 transition-colors">
                      <td className="px-4 py-4 text-center font-bold text-slate-400">{idx + 1}</td>
                      
                      <td className="px-4 py-4 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        {item.collectionDate}
                      </td>

                      <td className="px-4 py-4 font-bold text-slate-800 dark:text-slate-100">
                        <div>
                          <span>{item.receiverName}</span>
                          <span className="text-[10px] text-slate-400 block font-normal">{item.receiverRole}</span>
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        <div>
                          <span className="font-bold text-slate-800 dark:text-slate-100">{item.studentName}</span>
                          <span className="text-[10px] text-teal-600 block font-mono font-bold">{item.receiptNo}</span>
                        </div>
                      </td>

                      <td className="px-4 py-4 text-slate-600 dark:text-slate-300">
                        {item.feeType}
                      </td>

                      <td className="px-4 py-4 text-right font-black text-sm text-slate-900 dark:text-slate-100">
                        ₹{Math.round(item.amount).toLocaleString('en-IN')}/-
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
                          <Landmark className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                          <div>
                            <span className="font-bold">{item.bankName}</span>
                            <span className="text-[10px] text-slate-400 block font-mono">A/C: {item.bankAccountNo}</span>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-4 text-center">
                        {item.status === 'Pending' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                            <Clock className="w-3 h-3 text-amber-500" /> Pending Deposit
                          </span>
                        ) : item.status === 'Verified & Deposited' ? (
                          <div className="flex flex-col items-center">
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <Check className="w-3 h-3 text-emerald-600" /> Deposited to Bank
                            </span>
                            {item.depositRef && (
                              <span className="text-[9px] font-mono text-slate-400 mt-0.5">{item.depositRef}</span>
                            )}
                          </div>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                            Rejected
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-4 text-center">
                        {item.status === 'Pending' ? (
                          assignedVerifierForBank ? (
                            <Link
                              href={`/institute/payment-settings/verifiers/${assignedVerifierForBank.id}`}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-teal-50 hover:bg-teal-100 text-teal-700 dark:bg-teal-950/60 dark:hover:bg-teal-900 border border-teal-200 rounded-lg text-xs font-bold transition-all shadow-2xs mx-auto"
                              title={`Open ${assignedVerifierForBank.name}'s profile to verify`}
                            >
                              <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
                              <span>Verify on Profile</span>
                              <ArrowUpRight className="w-3 h-3 text-teal-600" />
                            </Link>
                          ) : (
                            <span className="text-[10px] text-amber-600 font-bold bg-amber-50 px-2 py-1 rounded-md border border-amber-200">
                              No Verifier Assigned
                            </span>
                          )
                        ) : (
                          <span className="text-[11px] text-emerald-600 font-bold flex items-center justify-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Cleared
                          </span>
                        )}
                      </td>

                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

      </div>

      {/* CREATE VERIFIER MODAL */}
      {createVerifierModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl w-full max-w-lg shadow-2xl p-6 space-y-6 animate-in zoom-in-95 duration-200">
            
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-teal-600" />
                <h3 className="text-base font-black text-slate-800 dark:text-slate-100">
                  Create Verifier From Existing Employee
                </h3>
              </div>
              <button 
                type="button"
                onClick={() => setCreateVerifierModalOpen(false)}
                className="w-8 h-8 rounded-full border border-slate-200 text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateVerifier} className="space-y-4 text-xs font-semibold">
              
              <div className="flex flex-col gap-1.5">
                <label className="text-slate-700 dark:text-slate-200 font-bold">Select Existing Staff / Employee *</label>
                <select
                  value={newStaffId}
                  onChange={e => handleStaffSelect(e.target.value)}
                  className="w-full px-4 py-2.5 border rounded-xl font-bold outline-none focus:border-teal-500 bg-white dark:bg-slate-900 text-xs"
                  required
                >
                  <option value="">-- Choose Staff Member --</option>
                  {staffOptions.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.role} - {s.type})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-slate-700 dark:text-slate-200 font-bold">Verifier Role Designation *</label>
                <input
                  type="text"
                  value={newVerifierRole}
                  onChange={e => setNewVerifierRole(e.target.value)}
                  placeholder="e.g. Chief Auditor / Bursar / Head Reconciler"
                  className="w-full px-4 py-2.5 border rounded-xl font-semibold outline-none focus:border-teal-500 bg-white dark:bg-slate-900"
                  required
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-slate-700 dark:text-slate-200 font-bold flex items-center gap-1.5">
                    <Landmark className="w-3.5 h-3.5 text-blue-600" />
                    <span>Authorized Bank Account (Exclusive Authority) *</span>
                  </label>
                  <Link href="/institute/payment-settings/banks" className="text-[10px] text-teal-600 hover:underline font-bold">
                    + Add/Manage Banks
                  </Link>
                </div>
                <select
                  value={newVerifierBankId}
                  onChange={e => setNewVerifierBankId(e.target.value)}
                  className="w-full px-4 py-2.5 border rounded-xl font-bold outline-none focus:border-teal-500 bg-white dark:bg-slate-900 text-xs text-blue-600"
                  required
                >
                  {bankAccounts.map(b => (
                    <option key={b.id} value={b.id}>
                      {b.bankName} - A/C: {b.accountNo}
                    </option>
                  ))}
                </select>
                <p className="text-[10.5px] text-slate-400 font-normal">
                  This verifier will hold exclusive permission to verify and deposit transactions routed to this bank account.
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setCreateVerifierModalOpen(false)}
                  className="px-5 py-2.5 border border-slate-200 dark:border-slate-700 text-slate-500 rounded-xl font-bold hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingVerifier}
                  className="flex items-center gap-2 px-6 py-2.5 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white rounded-xl font-bold transition-all shadow-md cursor-pointer"
                >
                  {savingVerifier ? <RefreshCw className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                  <span>Save &amp; Authorize Verifier</span>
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
