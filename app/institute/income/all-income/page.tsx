'use client'

import React, { useState, useEffect, useMemo } from 'react'
import {
  Search, Filter, UploadCloud, Plus, Eye, Pencil, Trash2, X, Download,
  CheckCircle2, ArrowDownLeft, Calendar, CreditCard, RotateCcw, Building2,
  User, Check, RefreshCw, FileText, Printer, Wallet, Tag, Layers
} from 'lucide-react'
import Link from 'next/link'
import {
  fetchIncomes,
  saveIncome,
  deleteIncome,
  fetchIncomeCategories,
  IncomeItem,
  IncomeCategoryItem
} from '../actions'

export default function AllIncomePage() {
  const [incomes, setIncomes] = useState<IncomeItem[]>([])
  const [categories, setCategories] = useState<IncomeCategoryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')

  // Visible Filter States
  const [activeCategoryTab, setActiveCategoryTab] = useState<string>('ALL')
  const [filterFrom, setFilterFrom] = useState('')
  const [filterTo, setFilterTo] = useState('')
  const [filterPaymentMode, setFilterPaymentMode] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [filterDatePreset, setFilterDatePreset] = useState<'all' | 'this_month' | 'today' | 'custom'>('all')

  // Modals
  const [detailsModalOpen, setDetailsModalOpen] = useState(false)
  const [selectedIncome, setSelectedIncome] = useState<IncomeItem | null>(null)
  
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [editingIncome, setEditingIncome] = useState<IncomeItem | null>(null)
  const [submittingEdit, setSubmittingEdit] = useState(false)

  // Form Fields for Add / Edit Modal
  const [formCategory, setFormCategory] = useState('')
  const [formAmount, setFormAmount] = useState('')
  const [formDate, setFormDate] = useState('')
  const [formMode, setFormMode] = useState('Bank Transfer')
  const [formReceivedFrom, setFormReceivedFrom] = useState('')
  const [formAccount, setFormAccount] = useState('HDFC Bank Ltd')
  const [formStatus, setFormStatus] = useState<'Paid' | 'Unpaid'>('Paid')
  const [formNotes, setFormNotes] = useState('')

  const [toastMsg, setToastMsg] = useState('')
  const [toastOpen, setToastOpen] = useState(false)

  const showToast = (msg: string) => {
    setToastMsg(msg)
    setToastOpen(true)
    setTimeout(() => setToastOpen(false), 3000)
  }

  // Load incomes and categories
  const loadData = async () => {
    setLoading(true)
    try {
      const [incRes, catRes] = await Promise.all([
        fetchIncomes(),
        fetchIncomeCategories()
      ])

      if (incRes.success && incRes.data) {
        setIncomes(incRes.data)
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem('school_incomes', JSON.stringify(incRes.data))
          } catch {}
        }
      }

      if (catRes.success && catRes.data) {
        setCategories(catRes.data)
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

  // Open modal for Create or Edit
  const handleOpenAdd = () => {
    setEditingIncome(null)
    setFormCategory(categories[0]?.name || 'Canteen & Cafeteria Lease')
    setFormAmount('')
    const now = new Date()
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
    setFormDate(todayStr)
    setFormMode('Bank Transfer')
    setFormReceivedFrom('')
    setFormAccount('HDFC Bank Ltd')
    setFormStatus('Paid')
    setFormNotes('')
    setEditModalOpen(true)
  }

  const handleOpenEdit = (item: IncomeItem) => {
    setEditingIncome(item)
    setFormCategory(item.incomeType)
    setFormAmount(String(item.rawAmount || item.amount.replace(/[^\d]/g, '')))
    setFormDate(item.receivedDate)
    setFormMode(item.paymentMode || 'Bank Transfer')
    setFormReceivedFrom(item.receivedFrom || '')
    setFormAccount(item.paymentAccount || 'HDFC Bank Ltd')
    setFormStatus(item.status || 'Paid')
    setFormNotes(item.notes || '')
    setEditModalOpen(true)
  }

  const handleSaveIncome = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formCategory || !formAmount || !formDate || !formReceivedFrom) {
      alert('Please fill in Category, Amount, Date, and Received From fields.')
      return
    }

    const amtNum = parseFloat(formAmount)
    if (isNaN(amtNum) || amtNum <= 0) {
      alert('Please enter a valid income amount.')
      return
    }

    setSubmittingEdit(true)
    try {
      const res = await saveIncome({
        id: editingIncome ? editingIncome.id : undefined,
        transId: editingIncome ? editingIncome.transId : undefined,
        category: formCategory,
        amount: amtNum,
        paymentMode: formMode,
        incomeDate: formDate,
        receivedFrom: formReceivedFrom,
        paymentAccount: formAccount,
        status: formStatus,
        notes: formNotes
      })

      if (res.success) {
        showToast(editingIncome ? 'Income updated successfully!' : 'Income logged successfully!')
        setEditModalOpen(false)
        await loadData()
      } else {
        alert(res.error || 'Failed to save income')
      }
    } catch (err: any) {
      alert(err.message || 'Error saving income')
    } finally {
      setSubmittingEdit(false)
    }
  }

  const handleDelete = async (id: string, transId: string) => {
    if (confirm(`Are you sure you want to delete income voucher "${transId}"?`)) {
      try {
        const res = await deleteIncome(id)
        if (res.success) {
          showToast('Income record deleted successfully!')
          await loadData()
        } else {
          alert(res.error || 'Failed to delete income')
        }
      } catch (err: any) {
        alert(err.message || 'Error deleting income')
      }
    }
  }

  const handleApplyDatePreset = (preset: 'all' | 'this_month' | 'today') => {
    setFilterDatePreset(preset)
    const now = new Date()
    const pad = (n: number) => String(n).padStart(2, '0')
    const todayStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`

    if (preset === 'all') {
      setFilterFrom('')
      setFilterTo('')
    } else if (preset === 'today') {
      setFilterFrom(todayStr)
      setFilterTo(todayStr)
    } else if (preset === 'this_month') {
      const firstDay = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-01`
      const lastDayNum = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
      const lastDay = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(lastDayNum)}`
      setFilterFrom(firstDay)
      setFilterTo(lastDay)
    }
  }

  const handleClearFilters = () => {
    setSearchQuery('')
    setActiveCategoryTab('ALL')
    setFilterFrom('')
    setFilterTo('')
    setFilterPaymentMode('')
    setFilterStatus('')
    setFilterDatePreset('all')
  }

  // Filtered incomes
  const filtered = useMemo(() => {
    return incomes.filter(inc => {
      const q = searchQuery.toLowerCase()
      const matchesSearch = 
        !searchQuery ||
        inc.incomeType.toLowerCase().includes(q) || 
        inc.receivedFrom.toLowerCase().includes(q) ||
        inc.transId.toLowerCase().includes(q) ||
        (inc.paymentAccount && inc.paymentAccount.toLowerCase().includes(q))

      const matchesCategoryTab = activeCategoryTab === 'ALL' || inc.incomeType === activeCategoryTab
      const matchesMode = !filterPaymentMode || inc.paymentMode.toLowerCase().includes(filterPaymentMode.toLowerCase())
      const matchesStatus = !filterStatus || inc.status === filterStatus

      let matchesDate = true
      if (filterFrom || filterTo) {
        const itemTime = new Date(inc.receivedDate).getTime()
        if (filterFrom) {
          const fromTime = new Date(filterFrom).getTime()
          if (itemTime < fromTime) matchesDate = false
        }
        if (filterTo) {
          const toTime = new Date(filterTo).getTime() + 86400000
          if (itemTime > toTime) matchesDate = false
        }
      }

      return matchesSearch && matchesCategoryTab && matchesMode && matchesStatus && matchesDate
    })
  }, [incomes, searchQuery, activeCategoryTab, filterPaymentMode, filterStatus, filterFrom, filterTo])

  // Summary Metrics
  const totalAmount = useMemo(() => {
    return incomes.reduce((sum, i) => sum + i.rawAmount, 0)
  }, [incomes])

  const paidAmount = useMemo(() => {
    return incomes.filter(i => i.status === 'Paid').reduce((sum, i) => sum + i.rawAmount, 0)
  }, [incomes])

  const unpaidAmount = useMemo(() => {
    return incomes.filter(i => i.status !== 'Paid').reduce((sum, i) => sum + i.rawAmount, 0)
  }, [incomes])

  const thisMonthAmount = useMemo(() => {
    const curYM = new Date().toISOString().slice(0, 7) // '2026-11'
    return incomes
      .filter(i => i.receivedDate.startsWith(curYM))
      .reduce((sum, i) => sum + i.rawAmount, 0)
  }, [incomes])

  // Export to CSV
  const handleExportCSV = () => {
    if (filtered.length === 0) {
      alert('No income records to export.')
      return
    }

    const headers = ['S.No', 'Transaction ID', 'Income Category', 'Amount', 'Payment Mode', 'Received Date', 'Received From', 'Status', 'Payment Account']
    const rows = filtered.map((item, idx) => [
      idx + 1,
      `"${item.transId}"`,
      `"${item.incomeType}"`,
      `"${item.amount}"`,
      `"${item.paymentMode}"`,
      `"${item.receivedDate}"`,
      `"${item.receivedFrom}"`,
      `"${item.status}"`,
      `"${item.paymentAccount || ''}"`
    ])

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `school_incomes_${new Date().toISOString().split('T')[0]}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    showToast('Income audit statement exported successfully!')
  }

  return (
    <div className="flex flex-col gap-6 w-full pb-10 animate-in fade-in duration-300">
      
      {/* Header */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-black text-slate-800 dark:text-slate-100">All Income</h1>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/60">
              {incomes.length} Income Receipts
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">Record and monitor non-fee institutional revenues, sponsorships, donations, and cafeteria leases</p>
        </div>

        <div className="flex items-center gap-2.5">
          <button 
            onClick={loadData}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
            title="Refresh Records"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-emerald-600' : ''}`} />
            <span>Sync</span>
          </button>

          <Link
            href="/institute/income/category"
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all"
          >
            <Tag className="w-3.5 h-3.5" />
            <span>Manage Categories</span>
          </Link>

          <button 
            onClick={handleOpenAdd}
            className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Income</span>
          </button>
        </div>
      </div>

      {/* ── REPORTING SUMMARY CARDS ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        
        {/* Total Income */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Income</p>
            <h3 className="text-xl font-black text-slate-800 dark:text-slate-100 mt-0.5">
              ₹{Math.round(totalAmount).toLocaleString('en-IN')}
            </h3>
            <p className="text-[10px] text-slate-400 font-medium">{incomes.length} Total vouchers</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold">
            <Wallet className="w-5 h-5" />
          </div>
        </div>

        {/* Received / Cleared */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Received / Cleared</p>
            <h3 className="text-xl font-black text-emerald-600 mt-0.5">
              ₹{Math.round(paidAmount).toLocaleString('en-IN')}
            </h3>
            <p className="text-[10px] text-slate-400 font-medium">Deposited to bank account</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <ArrowDownLeft className="w-5 h-5 text-emerald-600" />
          </div>
        </div>

        {/* Pending / Due */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Pending / Due</p>
            <h3 className="text-xl font-black text-amber-600 mt-0.5">
              ₹{Math.round(unpaidAmount).toLocaleString('en-IN')}
            </h3>
            <p className="text-[10px] text-slate-400 font-medium">Receivable amount</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
            <CreditCard className="w-5 h-5 text-amber-600" />
          </div>
        </div>

        {/* This Month Inflow */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">This Month Inflows</p>
            <h3 className="text-xl font-black text-blue-600 mt-0.5">
              ₹{Math.round(thisMonthAmount).toLocaleString('en-IN')}
            </h3>
            <p className="text-[10px] text-slate-400 font-medium">November 2026 cycle</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <Calendar className="w-5 h-5 text-blue-600" />
          </div>
        </div>

      </div>

      {/* ── PROPER VISIBLE FILTER PANEL ── */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 shadow-sm space-y-4">
        
        {/* Row 1: Visible Category Pills / Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-700/60 pb-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setActiveCategoryTab('ALL')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeCategoryTab === 'ALL'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>All Income</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                activeCategoryTab === 'ALL' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
              }`}>
                {incomes.length}
              </span>
            </button>

            {categories.slice(0, 5).map(cat => {
              const catCount = incomes.filter(i => i.incomeType === cat.name).length
              return (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategoryTab(cat.name)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                    activeCategoryTab === cat.name
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                  }`}
                >
                  <Tag className="w-3 h-3" />
                  <span className="truncate max-w-[140px]">{cat.name}</span>
                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                    activeCategoryTab === cat.name ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-800'
                  }`}>
                    {catCount}
                  </span>
                </button>
              )
            })}
          </div>

          {/* Quick Date Presets */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-700/50 p-1 rounded-xl">
            <button
              onClick={() => handleApplyDatePreset('all')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                filterDatePreset === 'all'
                  ? 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              All Time
            </button>
            <button
              onClick={() => handleApplyDatePreset('this_month')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                filterDatePreset === 'this_month'
                  ? 'bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              This Month
            </button>
            <button
              onClick={() => handleApplyDatePreset('today')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                filterDatePreset === 'today'
                  ? 'bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Today
            </button>
          </div>
        </div>

        {/* Row 2: Visible Inline Inputs Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 items-end">
          
          {/* Search */}
          <div className="md:col-span-2 space-y-1">
            <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
              <Search className="w-3 h-3 text-slate-400" /> Search Incomes
            </label>
            <div className="relative">
              <input 
                type="text" 
                placeholder="Search transaction ID, received from, bank..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-3.5 pr-8 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold outline-none focus:border-emerald-500 bg-white dark:bg-slate-900"
              />
              {searchQuery && (
                <button 
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Payment Mode */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
              <CreditCard className="w-3 h-3 text-slate-400" /> Payment Mode
            </label>
            <select
              value={filterPaymentMode}
              onChange={e => setFilterPaymentMode(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold outline-none focus:border-emerald-500 bg-white dark:bg-slate-900 cursor-pointer"
            >
              <option value="">All Payment Modes</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="UPI">UPI / NetBanking</option>
              <option value="Cash">Cash Counter</option>
              <option value="RTGS">RTGS / NEFT</option>
              <option value="Cheque">Cheque</option>
            </select>
          </div>

          {/* From Date */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
              <Calendar className="w-3 h-3 text-slate-400" /> From Date
            </label>
            <input 
              type="date" 
              value={filterFrom} 
              onChange={e => {
                setFilterFrom(e.target.value)
                setFilterDatePreset('custom')
              }}
              className="w-full px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold outline-none focus:border-emerald-500 bg-white dark:bg-slate-900" 
            />
          </div>

          {/* To Date */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
              <Calendar className="w-3 h-3 text-slate-400" /> To Date
            </label>
            <input 
              type="date" 
              value={filterTo} 
              onChange={e => {
                setFilterTo(e.target.value)
                setFilterDatePreset('custom')
              }}
              className="w-full px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold outline-none focus:border-emerald-500 bg-white dark:bg-slate-900" 
            />
          </div>

        </div>

        {/* Row 3: Status filter + Reset + Export */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-100 dark:border-slate-700/60">
          <div className="flex flex-wrap items-center gap-3">
            {/* Status Selector */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-bold text-slate-400">Payment Status:</span>
              <select
                value={filterStatus}
                onChange={e => setFilterStatus(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none focus:border-emerald-500 cursor-pointer"
              >
                <option value="">All Status</option>
                <option value="Paid">Paid / Received Only</option>
                <option value="Unpaid">Unpaid / Due Only</option>
              </select>
            </div>

            {/* Clear All Filters */}
            {(searchQuery || activeCategoryTab !== 'ALL' || filterPaymentMode || filterStatus || filterFrom || filterTo) && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer border border-rose-200/60"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset All Filters</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button 
              type="button" 
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
              title="Export CSV Audit File"
            >
              <Download className="w-3.5 h-3.5 text-slate-600" />
              <span>Export Audit Sheet</span>
            </button>
          </div>
        </div>

      </div>

      {/* ── INCOMES LISTING TABLE ── */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 shadow-sm">
        
        <div className="flex items-center justify-between pb-3 text-xs text-slate-500 font-semibold border-b mb-3">
          <span>Showing <strong className="text-slate-800 font-bold">{filtered.length}</strong> revenue receipts</span>
          <span className="text-slate-400 text-[11px]">Click any row to view full income receipt voucher</span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700 font-semibold">
          <table className="w-full text-xs text-center border-collapse">
            <thead className="bg-slate-50 dark:bg-slate-800/80 font-black text-slate-600 border-b">
              <tr>
                <th className="px-3 py-4 w-12">S. No.</th>
                <th className="px-3 py-4">TXN ID</th>
                <th className="px-4 py-4 text-left">Income Category</th>
                <th className="px-4 py-4">Amount</th>
                <th className="px-3 py-4">Payment Mode</th>
                <th className="px-4 py-4">Received Date</th>
                <th className="px-4 py-4 text-left">Received From</th>
                <th className="px-3 py-4">Status</th>
                <th className="px-4 py-4 w-28">Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item, idx) => (
                <tr 
                  key={item.id} 
                  className="border-b border-slate-100 last:border-0 hover:bg-slate-50/70 transition-colors font-semibold group cursor-pointer"
                  onClick={() => {
                    setSelectedIncome(item)
                    setDetailsModalOpen(true)
                  }}
                >
                  <td className="px-3 py-3.5 text-slate-400 font-medium">{idx + 1}.</td>
                  <td className="px-3 py-3.5">
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[11px] font-bold">
                      {item.transId}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-left">
                    <div className="font-bold text-slate-800">{item.incomeType}</div>
                    {item.notes && (
                      <div className="text-[11px] text-slate-400 font-normal truncate max-w-xs">{item.notes}</div>
                    )}
                  </td>
                  <td className="px-4 py-3.5 font-black text-slate-900 text-sm">{item.amount}</td>
                  <td className="px-3 py-3.5 text-slate-600 font-medium">{item.paymentMode}</td>
                  <td className="px-4 py-3.5 text-slate-500 whitespace-nowrap">{item.receivedDate}</td>
                  <td className="px-4 py-3.5 text-left text-slate-900 font-bold">{item.receivedFrom}</td>
                  <td className="px-3 py-3.5">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1 ${
                      item.status === 'Paid' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60' : 'bg-amber-50 text-amber-700 border border-amber-200/60'
                    }`}>
                      ● {item.status}
                    </span>
                  </td>
                  <td className="px-4 py-3.5" onClick={e => e.stopPropagation()}>
                    <div className="flex items-center justify-center gap-1.5">
                      <button 
                        onClick={() => {
                          setSelectedIncome(item)
                          setDetailsModalOpen(true)
                        }}
                        className="w-7 h-7 rounded-lg bg-sky-50 text-sky-600 hover:bg-sky-100 flex items-center justify-center transition-colors"
                        title="View Receipt"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button 
                        onClick={() => handleOpenEdit(item)}
                        className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100 flex items-center justify-center transition-colors"
                        title="Edit Income"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button 
                        onClick={() => handleDelete(item.id, item.transId)}
                        className="w-7 h-7 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 flex items-center justify-center transition-colors"
                        title="Delete Record"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400 font-bold">
                    <Wallet className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    No income records found matching the selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

      </div>

      {/* ── ADD / EDIT INCOME MODAL ── */}
      {editModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden border border-slate-200 p-6 space-y-5 animate-in zoom-in-95 duration-200 relative">
            <button 
              onClick={() => setEditModalOpen(false)}
              className="absolute top-4 right-4 w-7 h-7 flex items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400"
            >
              <X className="w-4 h-4" />
            </button>

            <div>
              <h3 className="text-base font-black text-slate-800">
                {editingIncome ? 'Edit Income Record' : 'Record New Miscellaneous Income'}
              </h3>
              <p className="text-xs text-slate-400">Log institutional revenue voucher with payment method and receipt details</p>
            </div>

            <form onSubmit={handleSaveIncome} className="space-y-4 text-xs font-semibold text-slate-700">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Category */}
                <div className="space-y-1">
                  <label className="text-slate-600 font-bold">Income Category *</label>
                  <select
                    value={formCategory}
                    onChange={e => setFormCategory(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl outline-none focus:border-emerald-500 font-semibold bg-white"
                    required
                  >
                    {categories.map(c => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </div>

                {/* Amount */}
                <div className="space-y-1">
                  <label className="text-slate-600 font-bold">Amount (₹) *</label>
                  <input 
                    type="number"
                    step="0.01"
                    placeholder="Enter amount"
                    value={formAmount}
                    onChange={e => setFormAmount(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl outline-none focus:border-emerald-500 font-bold"
                    required
                  />
                </div>

                {/* Date */}
                <div className="space-y-1">
                  <label className="text-slate-600 font-bold">Received Date *</label>
                  <input 
                    type="date"
                    value={formDate}
                    onChange={e => setFormDate(e.target.value)}
                    className="w-full px-3 py-1.5 border rounded-xl outline-none focus:border-emerald-500 font-semibold"
                    required
                  />
                </div>

                {/* Payment Mode */}
                <div className="space-y-1">
                  <label className="text-slate-600 font-bold">Payment Mode *</label>
                  <select
                    value={formMode}
                    onChange={e => setFormMode(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl outline-none focus:border-emerald-500 font-semibold bg-white"
                  >
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="UPI">UPI / NetBanking</option>
                    <option value="Cash">Cash Counter</option>
                    <option value="RTGS">RTGS / NEFT</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                </div>

                {/* Received From */}
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-slate-600 font-bold">Received From (Payer / Organization) *</label>
                  <input 
                    type="text"
                    placeholder="e.g. Canteen Operator, Alumni Trust, Sponsor"
                    value={formReceivedFrom}
                    onChange={e => setFormReceivedFrom(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl outline-none focus:border-emerald-500 font-bold"
                    required
                  />
                </div>

                {/* Payment Account */}
                <div className="space-y-1">
                  <label className="text-slate-600 font-bold">Deposit Account</label>
                  <select
                    value={formAccount}
                    onChange={e => setFormAccount(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl outline-none focus:border-emerald-500 font-semibold bg-white"
                  >
                    <option value="HDFC Bank Ltd">HDFC Bank Ltd (Institutional A/C)</option>
                    <option value="State Bank of India">State Bank of India (Operating A/C)</option>
                    <option value="Cash Counter">Cash Counter / Safe</option>
                  </select>
                </div>

                {/* Status */}
                <div className="space-y-1">
                  <label className="text-slate-600 font-bold">Receipt Status *</label>
                  <select
                    value={formStatus}
                    onChange={e => setFormStatus(e.target.value as any)}
                    className="w-full px-3 py-2 border rounded-xl outline-none focus:border-emerald-500 font-bold bg-white"
                  >
                    <option value="Paid">Paid / Received</option>
                    <option value="Unpaid">Unpaid / Receivable</option>
                  </select>
                </div>

              </div>

              {/* Notes */}
              <div className="space-y-1 pt-1">
                <label className="text-slate-600 font-bold">Receipt Narration / Remarks</label>
                <textarea 
                  rows={2}
                  placeholder="Details of revenue receipt, agreement references, terms..."
                  value={formNotes}
                  onChange={e => setFormNotes(e.target.value)}
                  className="w-full px-3.5 py-2 border rounded-xl outline-none focus:border-emerald-500 resize-none font-normal"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="px-5 py-2 border border-slate-200 text-slate-600 rounded-xl font-bold hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingEdit}
                  className="px-6 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-xl font-bold transition-all shadow-sm flex items-center gap-1.5"
                >
                  {submittingEdit ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                  <span>{editingIncome ? 'Save Changes' : 'Confirm & Log Income'}</span>
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* ── INCOME RECEIPT DETAILS MODAL ── */}
      {detailsModalOpen && selectedIncome && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden border border-slate-200 p-6 space-y-5 animate-in zoom-in-95 duration-200 relative">
            <button 
              onClick={() => {
                setDetailsModalOpen(false)
                setSelectedIncome(null)
              }}
              className="absolute top-4 right-4 w-7 h-7 flex items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 border-b pb-4">
              <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-black">
                <ArrowDownLeft className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Institutional Income Voucher</span>
                <h3 className="text-base font-black text-slate-800">{selectedIncome.transId}</h3>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-400 font-semibold">Revenue Head:</span>
                <span className="font-bold text-slate-800">{selectedIncome.incomeType}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-400 font-semibold">Received From:</span>
                <span className="font-black text-slate-900">{selectedIncome.receivedFrom}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-400 font-semibold">Payment Mode:</span>
                <span className="font-bold text-slate-700">{selectedIncome.paymentMode}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-400 font-semibold">Deposited Account:</span>
                <span className="font-bold text-slate-700">{selectedIncome.paymentAccount || 'School Bank Account'}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-400 font-semibold">Received Date:</span>
                <span className="font-bold text-slate-700">{selectedIncome.receivedDate}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-400 font-semibold">Receipt Status:</span>
                <span className={`font-black ${selectedIncome.status === 'Paid' ? 'text-emerald-600' : 'text-amber-600'}`}>
                  ● {selectedIncome.status}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-400 font-semibold">Receipt Amount:</span>
                <span className="font-black text-slate-900 text-base">{selectedIncome.amount}</span>
              </div>
              {selectedIncome.notes && (
                <div className="py-2 bg-slate-50 p-3 rounded-xl">
                  <span className="text-slate-400 font-semibold block text-[11px] mb-0.5">Receipt Narration:</span>
                  <p className="text-slate-700 font-medium text-[11px]">{selectedIncome.notes}</p>
                </div>
              )}
            </div>

            <div className="flex justify-between items-center pt-2">
              <button 
                onClick={() => window.print()}
                className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors"
              >
                <Printer className="w-3.5 h-3.5" /> Print Receipt
              </button>
              <button 
                onClick={() => setDetailsModalOpen(false)}
                className="px-6 py-2 bg-slate-900 text-white hover:bg-slate-800 rounded-xl text-xs font-bold transition-colors"
              >
                Close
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
