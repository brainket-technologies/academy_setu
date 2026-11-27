'use client'

import React, { useState, useEffect } from 'react'
import { Search, Trash2, CheckCircle2, Landmark, User, Plus, RefreshCw, AlertCircle, ShieldCheck, Wallet } from 'lucide-react'
import Link from 'next/link'
import {
  fetchStaffForReceivers,
  fetchBankAccounts,
  fetchCashReceivers,
  saveCashReceiver,
  deleteCashReceiver,
  StaffOption,
  BankAccountOption,
  CashReceiverRecord
} from '../actions'

export default function OfflinePaymentSetupPage() {
  const [receivers, setReceivers] = useState<CashReceiverRecord[]>([])
  const [staffOptions, setStaffOptions] = useState<StaffOption[]>([])
  const [bankAccounts, setBankAccounts] = useState<BankAccountOption[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  // Toggle & Form States
  const [acceptCash, setAcceptCash] = useState(true)
  const [selectedStaffId, setSelectedStaffId] = useState('')
  const [receiverRole, setReceiverRole] = useState('')
  const [receiverName, setReceiverName] = useState('')
  const [selectedBankId, setSelectedBankId] = useState('')
  const [feeType, setFeeType] = useState('All Fee')

  // Notification Toast
  const [toastMsg, setToastMsg] = useState('')
  const [toastOpen, setToastOpen] = useState(false)

  // Load initial data
  const loadData = async () => {
    try {
      setLoading(true)
      const [staffRes, bankRes, recRes] = await Promise.all([
        fetchStaffForReceivers(),
        fetchBankAccounts(),
        fetchCashReceivers()
      ])

      if (staffRes.success && staffRes.data) {
        setStaffOptions(staffRes.data)
      }
      if (bankRes.success && bankRes.data) {
        setBankAccounts(bankRes.data)
        if (bankRes.data.length > 0 && !selectedBankId) {
          setSelectedBankId(bankRes.data[0].id)
        }
      }
      if (recRes.success && recRes.data) {
        setReceivers(recRes.data)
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

    const chosenBank = bankAccounts.find(b => b.id === selectedBankId) || bankAccounts[0]

    setSubmitting(true)
    try {
      const res = await saveCashReceiver({
        receiverName,
        receiverRole,
        staffId: selectedStaffId,
        bankName: chosenBank ? chosenBank.bankName : 'HDFC Bank Ltd',
        bankAccountNo: chosenBank ? chosenBank.accountNo : '50100492817263',
        bankIfsc: chosenBank ? chosenBank.ifscCode : 'HDFC0001824',
        feeType,
        status: 'Active'
      })

      if (res.success) {
        setToastMsg(`Cash receiver "${receiverName}" configured successfully with ${chosenBank?.bankName}!`)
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

  // Filter list
  const filtered = receivers.filter(r =>
    r.receiverName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.receiverRole.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.bankName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.feeType.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const totalCashPending = receivers.reduce((sum, r) => sum + (r.walletBalance || 0), 0)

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
          <p className="text-xs text-slate-400 mt-0.5">Configure desk collections, assign staff cashiers, and map to institute deposit banks</p>
        </div>

        {/* Cash Status Indicator */}
        <div className="flex items-center gap-2 px-4 py-2 bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-300/60 rounded-xl text-xs font-bold shadow-2xs">
          <Wallet className="w-4 h-4 text-amber-600" />
          <span>Pending Verifier Deposit: ₹{Math.round(totalCashPending).toLocaleString('en-IN')}/-</span>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 flex items-center justify-center font-bold">
            <User className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Active Receivers</span>
            <p className="text-lg font-black text-slate-800 dark:text-slate-100">{receivers.length} Staff Members</p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center font-bold">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Cash In Hand (Pending)</span>
            <p className="text-lg font-black text-amber-600">₹{Math.round(totalCashPending).toLocaleString('en-IN')}/-</p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center font-bold">
            <Landmark className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Deposit Bank Accounts</span>
            <p className="text-lg font-black text-slate-800 dark:text-slate-100">{bankAccounts.length} Configured</p>
          </div>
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

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs font-semibold text-slate-700 dark:text-slate-200">
            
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
                <option value="Senior Accountant">Senior Accountant</option>
                <option value="Chief Cashier">Chief Cashier</option>
                <option value="Accounts Executive">Accounts Executive</option>
                <option value="Front Desk Cashier">Front Desk Cashier</option>
                <option value="Employee">Employee</option>
                <option value="Teacher">Teacher</option>
                <option value="Principal / Admin">Principal / Admin</option>
              </select>
            </div>

            {/* 3. Associated Deposit Bank Account */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label className="text-slate-600 dark:text-slate-300 font-bold flex items-center gap-1">
                  <Landmark className="w-3.5 h-3.5 text-blue-600" />
                  <span>Associated Deposit Bank *</span>
                </label>
                <Link href="/institute/payment-settings/banks" className="text-[10px] text-teal-600 hover:underline font-bold">
                  + Add/Manage Banks
                </Link>
              </div>
              <select 
                value={selectedBankId} 
                onChange={e => setSelectedBankId(e.target.value)} 
                className="w-full px-3.5 py-2.5 border rounded-xl bg-white dark:bg-slate-900 outline-none focus:border-teal-500 font-semibold text-xs"
              >
                {bankAccounts.map(b => (
                  <option key={b.id} value={b.id}>
                    {b.bankName} - {b.accountNo}
                  </option>
                ))}
              </select>
            </div>

            {/* 4. Select Fee Type */}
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

      {/* Offline Payment Ledger & Receivers Table */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 dark:border-slate-700 pb-3">
          <div>
            <h3 className="text-xs font-black text-slate-800 dark:text-slate-100 uppercase tracking-wider text-[#1b3a60]">
              Offline Cash Collection Receivers Data
            </h3>
            <p className="text-[11px] text-slate-400">Cash collected by receivers automatically routes to the Bank Transfer Verifier for deposit</p>
          </div>
          
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-3.5 h-3.5" />
            <input 
              type="text" 
              placeholder="Search by receiver, role, or bank..."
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
                <th className="px-4 py-3.5">Associated Deposit Bank</th>
                <th className="px-4 py-3.5">Authorized Fee Type</th>
                <th className="px-4 py-3.5 text-right">Cash In Hand (Pending)</th>
                <th className="px-4 py-3.5 text-center">Configured Date</th>
                <th className="px-4 py-3.5 text-center w-28">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700 text-slate-700 dark:text-slate-200">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-teal-600" />
                    <span>Loading cash collection configurations...</span>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400 font-medium">
                    No offline collection configurations recorded.
                  </td>
                </tr>
              ) : (
                filtered.map((r, idx) => (
                  <tr key={r.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-700/30 transition-colors">
                    <td className="px-4 py-4 text-center font-bold text-slate-400">{idx + 1}</td>
                    
                    <td className="px-4 py-4 font-bold text-slate-800 dark:text-slate-100">
                      <Link
                        href={`/institute/payment-settings/receivers/${r.id}`}
                        className="flex items-center gap-2 group hover:text-teal-600 transition-colors"
                      >
                        <div className="w-7 h-7 rounded-full bg-teal-100 group-hover:bg-teal-200 text-teal-800 font-black flex items-center justify-center text-[10px] transition-colors">
                          {r.receiverName.split(' ').map(n => n[0]).join('').slice(0, 2)}
                        </div>
                        <div>
                          <span className="group-hover:underline">{r.receiverName}</span>
                          {r.staffId && <span className="text-[10px] text-slate-400 block font-mono font-normal">{r.staffId}</span>}
                        </div>
                      </Link>
                    </td>

                    <td className="px-4 py-4">
                      <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-600">
                        {r.receiverRole}
                      </span>
                    </td>

                    <td className="px-4 py-4 font-semibold">
                      <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
                        <Landmark className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                        <div>
                          <span>{r.bankName}</span>
                          <span className="text-[10px] text-slate-400 block font-mono">A/C: {r.bankAccountNo}</span>
                        </div>
                      </div>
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
                          ₹0/- (Banked)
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
                          title="View Receiver Profile & Ledger"
                          className="px-2.5 py-1.5 rounded-lg text-teal-700 bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/60 dark:hover:bg-teal-900 border border-teal-200 transition-colors flex items-center gap-1.5 text-xs font-bold"
                        >
                          <User className="w-3.5 h-3.5" />
                          <span>Profile</span>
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
