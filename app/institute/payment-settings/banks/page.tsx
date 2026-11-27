'use client'

import React, { useState, useEffect } from 'react'
import {
  Landmark, Plus, Search, Pencil, Trash2, CheckCircle2, Copy, Check,
  X, ShieldCheck, User, RefreshCw, AlertCircle, ArrowUpRight, Coins
} from 'lucide-react'
import Link from 'next/link'
import {
  fetchBankAccounts,
  saveBankAccount,
  deleteBankAccount,
  BankAccountOption
} from '../actions'

const COMMON_BANKS = [
  'HDFC Bank Ltd',
  'State Bank of India',
  'ICICI Bank Ltd',
  'Axis Bank Ltd',
  'Punjab National Bank',
  'Bank of Baroda',
  'Kotak Mahindra Bank',
  'Canara Bank',
  'Union Bank of India'
]

export default function BankAccountsPage() {
  const [bankAccounts, setBankAccounts] = useState<BankAccountOption[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')

  // Modal State
  const [modalOpen, setModalOpen] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [bankName, setBankName] = useState('HDFC Bank Ltd')
  const [customBankName, setCustomBankName] = useState('')
  const [accountHolderName, setAccountHolderName] = useState('Cosmopolitan Institute Fee Account')
  const [accountNo, setAccountNo] = useState('')
  const [ifscCode, setIfscCode] = useState('')
  const [branchName, setBranchName] = useState('')
  const [upiId, setUpiId] = useState('')
  const [openingBalance, setOpeningBalance] = useState('')
  const [status, setStatus] = useState<'Active' | 'Inactive'>('Active')
  const [saving, setSaving] = useState(false)

  // Toast
  const [toastMsg, setToastMsg] = useState('')
  const [toastOpen, setToastOpen] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const loadData = async () => {
    try {
      setLoading(true)
      const res = await fetchBankAccounts()
      if (res.success && res.data) {
        setBankAccounts(res.data)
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

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const handleOpenAdd = () => {
    setEditId(null)
    setBankName('HDFC Bank Ltd')
    setCustomBankName('')
    setAccountHolderName('Cosmopolitan Institute Fee Account')
    setAccountNo('')
    setIfscCode('')
    setBranchName('Knowledge Park, New Delhi')
    setUpiId('')
    setOpeningBalance('0')
    setStatus('Active')
    setModalOpen(true)
  }

  const handleOpenEdit = (b: BankAccountOption) => {
    setEditId(b.id)
    if (COMMON_BANKS.includes(b.bankName)) {
      setBankName(b.bankName)
      setCustomBankName('')
    } else {
      setBankName('Other')
      setCustomBankName(b.bankName)
    }
    setAccountHolderName(b.accountHolderName)
    setAccountNo(b.accountNo)
    setIfscCode(b.ifscCode)
    setBranchName(b.branchName)
    setUpiId(b.upiId || '')
    setOpeningBalance(String(b.openingBalance || 0))
    setStatus(b.status || 'Active')
    setModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()

    const finalBankName = bankName === 'Other' ? customBankName.trim() : bankName
    if (!finalBankName || !accountHolderName.trim() || !accountNo.trim() || !ifscCode.trim()) {
      alert('Please fill in Bank Name, Account Holder Name, Account Number, and IFSC Code.')
      return
    }

    setSaving(true)
    try {
      const res = await saveBankAccount({
        id: editId || undefined,
        bankName: finalBankName,
        accountHolderName: accountHolderName.trim(),
        accountNo: accountNo.trim(),
        ifscCode: ifscCode.trim().toUpperCase(),
        branchName: branchName.trim(),
        upiId: upiId.trim(),
        openingBalance: parseFloat(openingBalance) || 0,
        status
      })

      if (res.success) {
        setToastMsg(editId ? 'Bank account updated successfully!' : 'New bank account added and live across fee collect, receivers & verifiers!')
        setToastOpen(true)
        setTimeout(() => setToastOpen(false), 3000)
        setModalOpen(false)
        loadData()
      } else {
        alert(res.error || 'Failed to save bank account')
      }
    } catch (err: any) {
      alert(err.message || 'Error saving bank account')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete ${name}? This bank will no longer be available for fee collections.`)) {
      try {
        const res = await deleteBankAccount(id)
        if (res.success) {
          setToastMsg(`Bank account "${name}" removed.`)
          setToastOpen(true)
          setTimeout(() => setToastOpen(false), 2500)
          loadData()
        } else {
          alert(res.error || 'Failed to delete bank account')
        }
      } catch (e: any) {
        alert(e.message || 'Error deleting bank account')
      }
    }
  }

  const filtered = bankAccounts.filter(b =>
    b.bankName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    b.accountHolderName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    b.accountNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
    b.ifscCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
    b.branchName.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const totalPending = bankAccounts.reduce((sum, b) => sum + (b.pendingTotal || 0), 0)
  const totalVerified = bankAccounts.reduce((sum, b) => sum + (b.verifiedTotal || 0), 0)

  return (
    <div className="flex flex-col gap-6 w-full pb-10 animate-in fade-in duration-300">
      
      {/* Header */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-black text-slate-800 dark:text-slate-100">Institute Bank Accounts</h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
              Master Banking Hub
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Configure official institute accounts. These banks automatically populate across Cash Receivers, Verifiers, and Fee Collection.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start md:self-auto">
          <button
            type="button"
            onClick={handleOpenAdd}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>+ Add New Bank Account</span>
          </button>
          <button
            type="button"
            onClick={loadData}
            className="p-2.5 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-2xs cursor-pointer"
            title="Refresh bank accounts"
          >
            <RefreshCw className="w-4 h-4 text-teal-600" />
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center font-bold">
            <Landmark className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Active Bank Accounts</span>
            <p className="text-xl font-black text-slate-800 dark:text-slate-100">{bankAccounts.length} Accounts</p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center font-bold">
            <Coins className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Pending Cash to be Banked</span>
            <p className="text-xl font-black text-amber-600">₹{Math.round(totalPending).toLocaleString('en-IN')}/-</p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center font-bold">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Verified &amp; Banked</span>
            <p className="text-xl font-black text-emerald-600">₹{Math.round(totalVerified).toLocaleString('en-IN')}/-</p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 flex items-center justify-center font-bold">
            <User className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Connected Roles</span>
            <p className="text-xl font-black text-slate-800 dark:text-slate-100">
              {bankAccounts.reduce((acc, b) => acc + (b.receiverCount || 0) + (b.verifierCount || 0), 0)} Staff Linked
            </p>
          </div>
        </div>

      </div>

      {/* Main Bank Accounts List Table */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-xs space-y-6">
        
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 dark:border-slate-700 pb-3">
          <div>
            <h3 className="text-xs font-black text-slate-800 dark:text-slate-100 uppercase tracking-wider text-[#1b3a60]">
              Configured Bank Accounts Roster
            </h3>
            <p className="text-[11px] text-slate-400">
              Receivers collect cash for these accounts, and Verifiers clear deposits matching these accounts
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-3.5 h-3.5" />
            <input 
              type="text" 
              placeholder="Search by bank, account, holder, IFSC..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs outline-none focus:border-teal-500 font-semibold w-full bg-white dark:bg-slate-900 shadow-2xs"
            />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700 font-semibold">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="bg-slate-50 dark:bg-slate-900/80 font-black text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="px-4 py-3.5 w-12 text-center">S.No.</th>
                <th className="px-4 py-3.5">Bank &amp; Branch</th>
                <th className="px-4 py-3.5">Account Holder (Beneficiary)</th>
                <th className="px-4 py-3.5">Account Number</th>
                <th className="px-4 py-3.5">IFSC &amp; UPI VPA</th>
                <th className="px-4 py-3.5 text-center">Linked Staff</th>
                <th className="px-4 py-3.5 text-right">Pending Cash (₹)</th>
                <th className="px-4 py-3.5 text-center">Status</th>
                <th className="px-4 py-3.5 text-center w-28">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700 text-slate-700 dark:text-slate-200">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-teal-600" />
                    <span>Loading bank accounts...</span>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-slate-400 font-medium">
                    No bank accounts found matching search criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((b, idx) => (
                  <tr key={b.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-700/30 transition-colors">
                    <td className="px-4 py-4 text-center font-bold text-slate-400">{idx + 1}</td>
                    
                    <td className="px-4 py-4 font-bold text-slate-800 dark:text-slate-100">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center shrink-0">
                          <Landmark className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="font-extrabold text-slate-900 dark:text-slate-100">{b.bankName}</span>
                          <span className="text-[10px] text-slate-400 block font-normal">{b.branchName || 'Main Branch'}</span>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4 font-bold text-slate-700 dark:text-slate-200">
                      {b.accountHolderName}
                    </td>

                    <td className="px-4 py-4">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-sm text-blue-700 dark:text-blue-300">
                          {b.accountNo}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(b.accountNo, b.id + '-acc')}
                          className="p-1 text-slate-400 hover:text-slate-700 rounded transition-colors cursor-pointer"
                          title="Copy Account Number"
                        >
                          {copiedId === b.id + '-acc' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <div>
                        <span className="font-mono text-[11px] font-bold text-slate-700 dark:text-slate-200 block">
                          {b.ifscCode}
                        </span>
                        {b.upiId && (
                          <span className="font-mono text-[10px] text-teal-600 font-semibold block mt-0.5">
                            {b.upiId}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-4 text-center">
                      <div className="flex flex-col items-center gap-1">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                          {b.receiverCount || 0} Receivers
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-800 border border-blue-200">
                          {b.verifierCount || 0} Verifiers
                        </span>
                      </div>
                    </td>

                    <td className="px-4 py-4 text-right">
                      {(b.pendingTotal || 0) > 0 ? (
                        <span className="font-black text-amber-600 text-sm">
                          ₹{Math.round(b.pendingTotal || 0).toLocaleString('en-IN')}/-
                        </span>
                      ) : (
                        <span className="font-bold text-emerald-600 text-[11px] bg-emerald-50 px-2 py-0.5 rounded">
                          ₹0/- (Clear)
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-4 text-center">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        b.status === 'Active' 
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                          : 'bg-slate-100 text-slate-500'
                      }`}>
                        {b.status || 'Active'}
                      </span>
                    </td>

                    <td className="px-4 py-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(b)}
                          className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
                          title="Edit Account"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(b.id, b.bankName)}
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 border border-rose-200 transition-colors cursor-pointer"
                          title="Delete Account"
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

      {/* ADD / EDIT BANK MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl w-full max-w-lg shadow-2xl p-6 space-y-6 animate-in zoom-in-95 duration-200">
            
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
              <div className="flex items-center gap-2">
                <Landmark className="w-5 h-5 text-teal-600" />
                <h3 className="text-base font-black text-slate-800 dark:text-slate-100">
                  {editId ? 'Edit Bank Account' : 'Add New Bank Account'}
                </h3>
              </div>
              <button 
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 rounded-full border border-slate-200 text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-xs font-semibold">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Bank Name Selector */}
                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <label className="text-slate-700 dark:text-slate-200 font-bold">Select Bank *</label>
                  <select
                    value={bankName}
                    onChange={e => setBankName(e.target.value)}
                    className="w-full px-4 py-2.5 border rounded-xl font-bold outline-none focus:border-teal-500 bg-white dark:bg-slate-900 text-xs"
                    required
                  >
                    {COMMON_BANKS.map(b => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                    <option value="Other">Other Bank (Enter Custom Name)</option>
                  </select>
                </div>

                {bankName === 'Other' && (
                  <div className="flex flex-col gap-1.5 sm:col-span-2">
                    <label className="text-slate-700 dark:text-slate-200 font-bold">Custom Bank Name *</label>
                    <input
                      type="text"
                      placeholder="e.g. Bank of Maharashtra / Cooperative Bank"
                      value={customBankName}
                      onChange={e => setCustomBankName(e.target.value)}
                      className="w-full px-4 py-2.5 border rounded-xl font-bold outline-none focus:border-teal-500 bg-white dark:bg-slate-900"
                      required
                    />
                  </div>
                )}

                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <label className="text-slate-700 dark:text-slate-200 font-bold">Account Holder Name *</label>
                  <input
                    type="text"
                    placeholder="e.g. Cosmopolitan Institute Fee Account"
                    value={accountHolderName}
                    onChange={e => setAccountHolderName(e.target.value)}
                    className="w-full px-4 py-2.5 border rounded-xl font-bold outline-none focus:border-teal-500 bg-white dark:bg-slate-900"
                    required
                  />
                </div>

                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <label className="text-slate-700 dark:text-slate-200 font-bold">Account Number *</label>
                  <input
                    type="text"
                    placeholder="e.g. 50100492817263"
                    value={accountNo}
                    onChange={e => setAccountNo(e.target.value)}
                    className="w-full px-4 py-2.5 border rounded-xl font-mono font-bold outline-none focus:border-teal-500 bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300"
                    required
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-slate-700 dark:text-slate-200 font-bold">IFSC Code *</label>
                  <input
                    type="text"
                    placeholder="e.g. HDFC0001824"
                    value={ifscCode}
                    onChange={e => setIfscCode(e.target.value.toUpperCase())}
                    className="w-full px-4 py-2.5 border rounded-xl font-mono font-bold outline-none focus:border-teal-500 bg-white dark:bg-slate-900 uppercase"
                    required
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-slate-700 dark:text-slate-200 font-bold">Branch Name &amp; City</label>
                  <input
                    type="text"
                    placeholder="e.g. Knowledge Park, New Delhi"
                    value={branchName}
                    onChange={e => setBranchName(e.target.value)}
                    className="w-full px-4 py-2.5 border rounded-xl font-semibold outline-none focus:border-teal-500 bg-white dark:bg-slate-900"
                  />
                </div>

                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <label className="text-slate-700 dark:text-slate-200 font-bold">Instant UPI ID (VPA)</label>
                  <input
                    type="text"
                    placeholder="e.g. cosmopolitan.inst@okhdfcbank"
                    value={upiId}
                    onChange={e => setUpiId(e.target.value)}
                    className="w-full px-4 py-2.5 border rounded-xl font-mono font-bold outline-none focus:border-teal-500 bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300"
                  />
                </div>

              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-5 py-2.5 border border-slate-200 dark:border-slate-700 text-slate-500 rounded-xl font-bold hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 px-6 py-2.5 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white rounded-xl font-bold transition-all shadow-md cursor-pointer"
                >
                  {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  <span>{editId ? 'Update Bank Account' : 'Save & Publish Bank'}</span>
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
