'use client'

import React, { useState, useEffect, useMemo } from 'react'
import {
  Search, Filter, UploadCloud, Eye, Pencil, Trash2, X, Download,
  CheckCircle2, ArrowUpRight, ArrowDownLeft, Building2, User, Calendar,
  CreditCard, RefreshCw, FileText, Check, ShieldCheck, Wallet, Receipt,
  RotateCcw, SlidersHorizontal, CalendarDays, Layers
} from 'lucide-react'
import { fetchServerLedgerSources, ServerLedgerRecord } from './actions'

export interface LedgerRecord {
  id: number | string
  referenceId: string
  txnId: string
  amount: string
  rawAmount: number
  txnType: 'CR' | 'DR'
  entryType: 'Fee' | 'Payroll' | 'Expenses' | 'Income'
  paymentMode: string
  date: string
  rawDate: string
  bankName: string
  partyName?: string
  notes?: string
}

export default function LedgerDashboardPage() {
  const [ledgers, setLedgers] = useState<LedgerRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')

  // Modal Dialogs
  const [detailsModalOpen, setDetailsModalOpen] = useState(false)
  const [selectedLedger, setSelectedLedger] = useState<LedgerRecord | null>(null)

  // Filter fields
  const [filterFrom, setFilterFrom] = useState('')
  const [filterTo, setFilterTo] = useState('')
  const [filterTxnType, setFilterTxnType] = useState('')
  const [filterEntryType, setFilterEntryType] = useState('')
  const [filterPaymentMode, setFilterPaymentMode] = useState('')
  const [activeCategoryTab, setActiveCategoryTab] = useState<'ALL' | 'Fee' | 'Payroll' | 'Income' | 'Expenses'>('ALL')
  const [filterDatePreset, setFilterDatePreset] = useState<'all' | 'this_month' | 'today' | 'custom'>('all')
  const [filterSession, setFilterSession] = useState('')
  const [filterTxnId, setFilterTxnId] = useState('')

  const [toastMsg, setToastMsg] = useState('')
  const [toastOpen, setToastOpen] = useState(false)

  const showToast = (msg: string) => {
    setToastMsg(msg)
    setToastOpen(true)
    setTimeout(() => setToastOpen(false), 3000)
  }

  // Load and compile unified ledger records from verified fees & payroll
  const loadLedgerData = async () => {
    setLoading(true)
    try {
      // 1. Fetch server-verified records (Payroll + Fee collections)
      const srvRes = await fetchServerLedgerSources()
      const serverPayrolls = srvRes.payrolls || []
      const serverFees = srvRes.fees || []

      // 2. Fetch client-side verified fees from school_all_fees
      const localFees: LedgerRecord[] = []
      if (typeof window !== 'undefined') {
        try {
          const rawAllFees = localStorage.getItem('school_all_fees')
          if (rawAllFees) {
            const parsedFees = JSON.parse(rawAllFees)
            if (Array.isArray(parsedFees)) {
              parsedFees.forEach((f: any, idx: number) => {
                const paidAmt = parseInt(String(f.paid || '0').replace(/[^\d]/g, ''), 10) || 0
                if (paidAmt > 0 && (f.status === 'Paid' || f.status === 'Partial')) {
                  const receipt = f.receiptNo || `REC-2026-${String(f.admissionNo || idx + 101).replace(/[^\d]/g, '')}`
                  const payDate = f.paymentDate || '2026-11-15'
                  const formattedDate = payDate.includes('/') 
                    ? payDate 
                    : new Date(payDate).toLocaleDateString('en-GB') + ' 11:30 AM'
                  
                  localFees.push({
                    id: `fee-local-${f.id || idx}`,
                    referenceId: `#FEE-${f.admissionNo ? f.admissionNo.replace('ADM-', '') : (idx + 700)}`,
                    txnId: `TXN-FEE-${receipt}`,
                    amount: `₹${paidAmt.toLocaleString('en-IN')}/-`,
                    rawAmount: paidAmt,
                    txnType: 'CR',
                    entryType: 'Fee',
                    paymentMode: f.paymentMode || 'UPI / NetBanking',
                    date: formattedDate,
                    rawDate: payDate,
                    bankName: 'HDFC Bank - Fee Collection A/C',
                    partyName: `${f.name} (${f.class || 'Student'} - ${f.admissionNo || 'ADM'})`,
                    notes: `Verified student fee collection (${f.receiptNo || receipt}) - ${f.remarks || 'Receipt cleared'}`
                  })
                }
              })
            }
          }
        } catch (e) {
          console.error('Error loading school_all_fees for ledger:', e)
        }
      }

      // 3. Fetch client-side verified incomes (school_incomes)
      const localIncomes: LedgerRecord[] = []
      if (typeof window !== 'undefined') {
        try {
          const rawIncomes = localStorage.getItem('school_incomes')
          if (rawIncomes) {
            const parsedIncomes = JSON.parse(rawIncomes)
            if (Array.isArray(parsedIncomes)) {
              parsedIncomes.forEach((inc: any, idx: number) => {
                const amt = parseInt(String(inc.amount || '0').replace(/[^\d]/g, ''), 10) || 0
                if (amt > 0) {
                  const incDate = inc.receivedDate || '2026-11-20'
                  localIncomes.push({
                    id: `inc-${inc.id || idx}`,
                    referenceId: `#INC-${idx + 101}`,
                    txnId: inc.transId || `TXN-INC-${Date.now().toString().slice(-5)}`,
                    amount: `₹${amt.toLocaleString('en-IN')}/-`,
                    rawAmount: amt,
                    txnType: 'CR',
                    entryType: 'Income',
                    paymentMode: inc.paymentMode || 'Bank Transfer',
                    date: incDate.includes('/') ? incDate : new Date(incDate).toLocaleDateString('en-GB') + ' 10:00 AM',
                    rawDate: incDate,
                    bankName: 'HDFC Bank Ltd',
                    partyName: inc.receivedFrom || inc.incomeType || 'Institutional Income',
                    notes: `Income category: ${inc.incomeType || 'General'}`
                  })
                }
              })
            }
          }
        } catch (e) {
          console.error('Error loading school_incomes:', e)
        }
      }

      // 4. Fetch client-side verified expenses (school_expenses)
      const localExpenses: LedgerRecord[] = []
      if (typeof window !== 'undefined') {
        try {
          const rawExpenses = localStorage.getItem('school_expenses')
          if (rawExpenses) {
            const parsedExpenses = JSON.parse(rawExpenses)
            if (Array.isArray(parsedExpenses)) {
              parsedExpenses.forEach((exp: any, idx: number) => {
                const amt = parseInt(String(exp.amount || '0').replace(/[^\d]/g, ''), 10) || 0
                if (amt > 0) {
                  const expDate = exp.expenseDate || '2026-11-22'
                  localExpenses.push({
                    id: `exp-${exp.id || idx}`,
                    referenceId: `#EXP-${idx + 101}`,
                    txnId: exp.referenceNo || `TXN-EXP-${Date.now().toString().slice(-5)}`,
                    amount: `₹${amt.toLocaleString('en-IN')}/-`,
                    rawAmount: amt,
                    txnType: 'DR',
                    entryType: 'Expenses',
                    paymentMode: exp.paymentMode || 'Bank Transfer',
                    date: expDate.includes('/') ? expDate : new Date(expDate).toLocaleDateString('en-GB') + ' 04:00 PM',
                    rawDate: expDate,
                    bankName: 'HDFC Bank Ltd',
                    partyName: exp.paidTo || exp.expenseType || 'Institutional Expense',
                    notes: `Expense category: ${exp.expenseType || 'Operational'}`
                  })
                }
              })
            }
          }
        } catch (e) {
          console.error('Error loading school_expenses:', e)
        }
      }

      // 5. Existing manual logs from school_ledgers
      const manualLogs: LedgerRecord[] = []
      if (typeof window !== 'undefined') {
        try {
          const savedLedgers = localStorage.getItem('school_ledgers')
          if (savedLedgers) {
            const parsed = JSON.parse(savedLedgers)
            if (Array.isArray(parsed)) {
              parsed.forEach((l: any) => {
                // If it's a manual entry not already covered
                if (l.id && !String(l.id).startsWith('fee-') && !String(l.id).startsWith('pay-') && !String(l.id).startsWith('inc-') && !String(l.id).startsWith('exp-')) {
                  const amt = parseInt(String(l.amount || '0').replace(/[^\d]/g, ''), 10) || 0
                  manualLogs.push({
                    id: l.id,
                    referenceId: l.referenceId || `#LOG-${l.id}`,
                    txnId: l.txnId,
                    amount: l.amount.startsWith('₹') ? l.amount : `₹${amt.toLocaleString('en-IN')}/-`,
                    rawAmount: amt,
                    txnType: l.txnType || 'CR',
                    entryType: l.entryType || 'Fee',
                    paymentMode: l.paymentMode || 'Bank Transfer',
                    date: l.date,
                    rawDate: l.date,
                    bankName: l.bankName || 'HDFC Bank Ltd',
                    partyName: l.partyName || 'Manual Entry',
                    notes: l.notes || ''
                  })
                }
              })
            }
          }
        } catch (e) {
          console.error('Error loading manual school_ledgers:', e)
        }
      }

      // Combine fee sources: prefer localFees if found, else use serverFees
      const feeSourceList: LedgerRecord[] = localFees.length > 0 ? localFees : serverFees.map(f => ({
        ...f,
        rawDate: f.date
      }))

      // Combine payroll sources: serverPayrolls
      const payrollSourceList: LedgerRecord[] = serverPayrolls.map(p => ({
        ...p,
        rawDate: p.date
      }))

      // Merge all transactions
      const rawCombined: LedgerRecord[] = [
        ...feeSourceList,
        ...payrollSourceList,
        ...localIncomes,
        ...localExpenses,
        ...manualLogs
      ]

      // Deduplicate by txnId
      const seenTxnIds = new Set<string>()
      const uniqueRecords: LedgerRecord[] = []
      rawCombined.forEach(rec => {
        if (!seenTxnIds.has(rec.txnId)) {
          seenTxnIds.add(rec.txnId)
          uniqueRecords.push(rec)
        }
      })

      // Sort chronologically descending (newest real transactions first)
      uniqueRecords.sort((a, b) => {
        const parseTs = (str: string) => {
          try {
            if (str.includes('/')) {
              const parts = str.split(' ')[0].split('/')
              if (parts.length === 3) {
                return new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10)).getTime()
              }
            }
            return new Date(str).getTime() || 0
          } catch {
            return 0
          }
        }
        return parseTs(b.rawDate || b.date) - parseTs(a.rawDate || a.date)
      })

      setLedgers(uniqueRecords)

      // Sync combined ledger into localStorage so Day Book and Bank Transfers pick it up
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('school_ledgers', JSON.stringify(uniqueRecords))
        } catch (e) {}
      }
    } catch (err) {
      console.error('Error loading unified ledger data:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadLedgerData()
  }, [])

  const handleDelete = (id: number | string) => {
    if (confirm('Are you sure you want to delete this ledger entry?')) {
      const updated = ledgers.filter(l => l.id !== id)
      setLedgers(updated)
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('school_ledgers', JSON.stringify(updated))
        } catch (e) {}
      }
      showToast('Ledger entry deleted successfully!')
    }
  }

  const handleClearFilters = () => {
    setSearchQuery('')
    setFilterFrom('')
    setFilterTo('')
    setFilterTxnType('')
    setFilterEntryType('')
    setFilterPaymentMode('')
    setActiveCategoryTab('ALL')
    setFilterDatePreset('all')
    setFilterSession('')
    setFilterTxnId('')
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

  const filtered = useMemo(() => {
    return ledgers.filter(l => {
      const q = searchQuery.toLowerCase()
      const matchesSearch = 
        !searchQuery ||
        l.entryType.toLowerCase().includes(q) ||
        l.paymentMode.toLowerCase().includes(q) ||
        l.txnId.toLowerCase().includes(q) ||
        l.referenceId.toLowerCase().includes(q) ||
        (l.partyName && l.partyName.toLowerCase().includes(q)) ||
        l.bankName.toLowerCase().includes(q)

      // Category tab
      const matchesCategoryTab = activeCategoryTab === 'ALL' || l.entryType === activeCategoryTab

      // Direct filters
      const matchesTxnType = !filterTxnType || l.txnType === filterTxnType
      const matchesEntryType = !filterEntryType || l.entryType === filterEntryType
      const matchesPaymentMode = !filterPaymentMode || l.paymentMode.toLowerCase().includes(filterPaymentMode.toLowerCase())
      const matchesTxnId = !filterTxnId || l.txnId.toLowerCase().includes(filterTxnId.toLowerCase())

      // Date filtering
      let matchesDate = true
      if (filterFrom || filterTo) {
        try {
          let recTime = 0
          if (l.date.includes('/')) {
            const parts = l.date.split(' ')[0].split('/')
            if (parts.length === 3) {
              recTime = new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, parseInt(parts[0], 10)).getTime()
            }
          } else {
            recTime = new Date(l.date).getTime()
          }

          if (filterFrom) {
            const fromTime = new Date(filterFrom).getTime()
            if (recTime < fromTime) matchesDate = false
          }
          if (filterTo) {
            const toTime = new Date(filterTo).getTime() + 86400000
            if (recTime > toTime) matchesDate = false
          }
        } catch {}
      }

      return matchesSearch && matchesCategoryTab && matchesTxnType && matchesEntryType && matchesPaymentMode && matchesTxnId && matchesDate
    })
  }, [ledgers, searchQuery, activeCategoryTab, filterTxnType, filterEntryType, filterPaymentMode, filterTxnId, filterFrom, filterTo])

  // Calculate Metrics from Ledgers
  const totalFeeReceived = useMemo(() => {
    return ledgers
      .filter(l => l.entryType === 'Fee' && l.txnType === 'CR')
      .reduce((acc, curr) => acc + curr.rawAmount, 0)
  }, [ledgers])

  const totalIncome = useMemo(() => {
    return ledgers
      .filter(l => l.entryType === 'Income' && l.txnType === 'CR')
      .reduce((acc, curr) => acc + curr.rawAmount, 0)
  }, [ledgers])

  const totalExpense = useMemo(() => {
    return ledgers
      .filter(l => l.txnType === 'DR')
      .reduce((acc, curr) => acc + curr.rawAmount, 0)
  }, [ledgers])

  const grossIncome = totalFeeReceived + totalIncome
  const netIncome = grossIncome - totalExpense

  // Category counts for visible tabs
  const counts = useMemo(() => {
    return {
      all: ledgers.length,
      fee: ledgers.filter(l => l.entryType === 'Fee').length,
      payroll: ledgers.filter(l => l.entryType === 'Payroll').length,
      income: ledgers.filter(l => l.entryType === 'Income').length,
      expenses: ledgers.filter(l => l.entryType === 'Expenses').length
    }
  }, [ledgers])

  // Format currency helper to avoid "0K" rendering as "OK"
  const formatCardAmount = (amt: number): string => {
    if (amt === 0) return '₹0'
    if (Math.abs(amt) >= 100000) {
      return `₹${(amt / 100000).toFixed(2)}L`
    }
    if (Math.abs(amt) >= 1000) {
      return `₹${(amt / 1000).toFixed(1)}K`
    }
    return `₹${amt.toLocaleString('en-IN')}`
  }

  // Export ledger to CSV
  const handleExportCSV = () => {
    if (filtered.length === 0) {
      alert('No ledger records to export.')
      return
    }

    const headers = ['S.No', 'ID', 'TXN ID', 'Party / Description', 'Amount', 'TXN Type', 'Entry Type', 'Payment Mode', 'Date', 'Bank Name']
    const rows = filtered.map((item, idx) => [
      idx + 1,
      `"${item.referenceId}"`,
      `"${item.txnId}"`,
      `"${item.partyName || ''}"`,
      `"${item.amount}"`,
      `"${item.txnType}"`,
      `"${item.entryType}"`,
      `"${item.paymentMode}"`,
      `"${item.date}"`,
      `"${item.bankName}"`
    ])

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `institutional_ledger_${new Date().toISOString().split('T')[0]}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    showToast('Ledger audit sheet exported successfully!')
  }

  return (
    <div className="flex flex-col gap-6 w-full pb-10 animate-in fade-in duration-300">
      
      {/* Header */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-black text-slate-800 dark:text-slate-100">Ledger</h1>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-50 text-teal-700 border border-teal-200/60 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" /> Verified Fee & Payroll
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">Automated double-entry transaction books powered by verified fee collections and processed staff payrolls</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadLedgerData}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all"
            title="Refresh Ledger"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-teal-600' : ''}`} />
            <span>Sync</span>
          </button>
        </div>
      </div>

      {/* Metrics Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        
        {/* Card 1: Total Fee Received */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
          <div className="space-y-1">
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Fee Received</p>
            <h3 className="text-lg font-black text-emerald-600">{formatCardAmount(totalFeeReceived)}</h3>
            <p className="text-[10px] text-slate-400 font-medium">Verified Receipts (CR)</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-sm shadow-sm">
            <ArrowDownLeft className="w-5 h-5 text-emerald-600" />
          </div>
        </div>

        {/* Card 2: Total Income */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
          <div className="space-y-1">
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Income</p>
            <h3 className="text-lg font-black text-rose-500">{formatCardAmount(totalIncome)}</h3>
            <p className="text-[10px] text-slate-400 font-medium">Other Operating (CR)</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center font-bold text-sm shadow-sm">
            ₹
          </div>
        </div>

        {/* Card 3: Gross Income */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
          <div className="space-y-1">
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Gross Income</p>
            <h3 className="text-lg font-black text-blue-600">{formatCardAmount(grossIncome)}</h3>
            <p className="text-[10px] text-slate-400 font-medium">Fee + Income</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-sm shadow-sm">
            <Wallet className="w-5 h-5 text-blue-600" />
          </div>
        </div>

        {/* Card 4: Total Expense */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
          <div className="space-y-1">
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Expense</p>
            <h3 className="text-lg font-black text-teal-600">{formatCardAmount(totalExpense)}</h3>
            <p className="text-[10px] text-slate-400 font-medium">Payroll + Outflows (DR)</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center font-bold text-sm shadow-sm">
            <ArrowUpRight className="w-5 h-5 text-teal-600" />
          </div>
        </div>

        {/* Card 5: Net Income */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
          <div className="space-y-1">
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Net Income</p>
            <h3 className={`text-lg font-black ${netIncome >= 0 ? 'text-purple-600' : 'text-rose-600'}`}>
              {formatCardAmount(netIncome)}
            </h3>
            <p className="text-[10px] text-slate-400 font-medium">Gross - Expenses</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold text-sm shadow-sm">
            ₹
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
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeCategoryTab === 'ALL'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>All Entries</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                activeCategoryTab === 'ALL' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
              }`}>
                {counts.all}
              </span>
            </button>

            <button
              onClick={() => setActiveCategoryTab('Fee')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeCategoryTab === 'Fee'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
              }`}
            >
              <ArrowDownLeft className="w-3.5 h-3.5" />
              <span>Fee Receipts (CR)</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                activeCategoryTab === 'Fee' ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-800'
              }`}>
                {counts.fee}
              </span>
            </button>

            <button
              onClick={() => setActiveCategoryTab('Payroll')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeCategoryTab === 'Payroll'
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'bg-purple-50 text-purple-700 hover:bg-purple-100'
              }`}
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>Staff Payroll (DR)</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                activeCategoryTab === 'Payroll' ? 'bg-white/20 text-white' : 'bg-purple-100 text-purple-800'
              }`}>
                {counts.payroll}
              </span>
            </button>

            <button
              onClick={() => setActiveCategoryTab('Income')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeCategoryTab === 'Income'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
              }`}
            >
              <span>Other Income (CR)</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                activeCategoryTab === 'Income' ? 'bg-white/20 text-white' : 'bg-emerald-100 text-emerald-800'
              }`}>
                {counts.income}
              </span>
            </button>

            <button
              onClick={() => setActiveCategoryTab('Expenses')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeCategoryTab === 'Expenses'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
              }`}
            >
              <span>Expenses (DR)</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                activeCategoryTab === 'Expenses' ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-800'
              }`}>
                {counts.expenses}
              </span>
            </button>
          </div>

          {/* Quick Date Presets */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-700/50 p-1 rounded-xl">
            <button
              onClick={() => handleApplyDatePreset('all')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                filterDatePreset === 'all'
                  ? 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              All Time
            </button>
            <button
              onClick={() => handleApplyDatePreset('this_month')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                filterDatePreset === 'this_month'
                  ? 'bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-400 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              This Month
            </button>
            <button
              onClick={() => handleApplyDatePreset('today')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                filterDatePreset === 'today'
                  ? 'bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-400 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Today
            </button>
          </div>
        </div>

        {/* Row 2: Visible Inline Inputs Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 items-end">
          
          {/* Search Input */}
          <div className="md:col-span-2 space-y-1">
            <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
              <Search className="w-3 h-3 text-slate-400" /> Search Transactions
            </label>
            <div className="relative">
              <input 
                type="text" 
                placeholder="Search TXN ID, student name, staff, bank, mode..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-3.5 pr-8 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold outline-none focus:border-teal-500 bg-white dark:bg-slate-900"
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

          {/* TXN Nature (CR / DR) */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
              <SlidersHorizontal className="w-3 h-3 text-slate-400" /> TXN Type
            </label>
            <select
              value={filterTxnType}
              onChange={e => setFilterTxnType(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold outline-none focus:border-teal-500 bg-white dark:bg-slate-900 cursor-pointer"
            >
              <option value="">All Types (CR & DR)</option>
              <option value="CR">Credit (CR) - Inflows</option>
              <option value="DR">Debit (DR) - Outflows</option>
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
              className="w-full px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold outline-none focus:border-teal-500 bg-white dark:bg-slate-900" 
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
              className="w-full px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold outline-none focus:border-teal-500 bg-white dark:bg-slate-900" 
            />
          </div>

        </div>

        {/* Row 3: Secondary filters + Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-100 dark:border-slate-700/60">
          
          <div className="flex flex-wrap items-center gap-3">
            {/* Payment Mode Selector */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-bold text-slate-400">Payment Mode:</span>
              <select
                value={filterPaymentMode}
                onChange={e => setFilterPaymentMode(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none focus:border-teal-500 cursor-pointer"
              >
                <option value="">All Payment Modes</option>
                <option value="UPI">UPI / NetBanking</option>
                <option value="NEFT">Direct Bank NEFT / RTGS</option>
                <option value="Bank">Bank Transfer / Deposit</option>
                <option value="Cash">Cash</option>
                <option value="Cheque">Cheque</option>
              </select>
            </div>

            {/* Active Filters Tag count & Reset */}
            {(searchQuery || filterTxnType || filterEntryType || filterPaymentMode || activeCategoryTab !== 'ALL' || filterFrom || filterTo || filterTxnId) && (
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

          {/* Export Action */}
          <div className="flex items-center gap-2">
            <button 
              type="button" 
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all shadow-xs"
              title="Export CSV Audit File"
            >
              <Download className="w-3.5 h-3.5 text-slate-600" />
              <span>Export Audit Sheet</span>
            </button>
          </div>

        </div>

      </div>

      {/* Grid listing table */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 shadow-sm">
        
        <div className="flex items-center justify-between pb-3 text-xs text-slate-500 font-semibold border-b mb-3">
          <span>Showing <strong className="text-slate-800 font-bold">{filtered.length}</strong> ledger records</span>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 text-[11px]">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span>
              Credit (CR): Inflows / Fees
            </span>
            <span className="flex items-center gap-1.5 text-[11px]">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block"></span>
              Debit (DR): Outflows / Payroll
            </span>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700 font-semibold">
          
          <table className="w-full text-xs text-center border-collapse">
            <thead className="bg-slate-50 dark:bg-slate-800/80 font-black text-slate-600 border-b">
              <tr>
                <th className="px-3 py-4 w-12">S. No.</th>
                <th className="px-3 py-4">ID</th>
                <th className="px-4 py-4 text-left">TXN ID & Party</th>
                <th className="px-4 py-4">Amount</th>
                <th className="px-3 py-4">TXN Type</th>
                <th className="px-3 py-4">Entry Type</th>
                <th className="px-4 py-4">Payment Mode</th>
                <th className="px-4 py-4">Date</th>
                <th className="px-4 py-4 text-left">Bank Name</th>
                <th className="px-3 py-4 w-12">Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item, idx) => (
                <tr 
                  key={item.id} 
                  className="border-b border-slate-100 last:border-0 hover:bg-slate-50/70 transition-colors font-semibold group cursor-pointer"
                  onClick={() => {
                    setSelectedLedger(item)
                    setDetailsModalOpen(true)
                  }}
                >
                  <td className="px-3 py-3.5 text-slate-500 font-medium">{idx + 1}.</td>
                  <td className="px-3 py-3.5 font-bold text-slate-600">
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[11px]">
                      {item.referenceId}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-left">
                    <div className="font-mono text-slate-800 font-bold">{item.txnId}</div>
                    {item.partyName && (
                      <div className="text-[11px] text-slate-400 font-medium truncate max-w-xs">{item.partyName}</div>
                    )}
                  </td>
                  <td className="px-4 py-3.5 font-black text-slate-900 text-sm">{item.amount}</td>
                  <td className="px-3 py-3.5">
                    <span className={`px-2.5 py-1 rounded-md text-[10px] font-black tracking-wide inline-flex items-center gap-1 ${
                      item.txnType === 'CR' 
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60' 
                        : 'bg-rose-50 text-rose-700 border border-rose-200/60'
                    }`}>
                      {item.txnType === 'CR' ? (
                        <ArrowDownLeft className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <ArrowUpRight className="w-3 h-3 text-rose-600" />
                      )}
                      {item.txnType}
                    </span>
                  </td>
                  <td className="px-3 py-3.5">
                    <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold ${
                      item.entryType === 'Fee'
                        ? 'bg-blue-50 text-blue-700 border border-blue-200/60'
                        : item.entryType === 'Payroll'
                        ? 'bg-purple-50 text-purple-700 border border-purple-200/60'
                        : item.entryType === 'Income'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60'
                        : 'bg-amber-50 text-amber-700 border border-amber-200/60'
                    }`}>
                      {item.entryType}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-slate-600">{item.paymentMode}</td>
                  <td className="px-4 py-3.5 text-slate-500 font-medium whitespace-nowrap">{item.date}</td>
                  <td className="px-4 py-3.5 text-left text-slate-600 font-medium">
                    <div className="truncate max-w-[150px]">{item.bankName}</div>
                  </td>
                  <td className="px-3 py-3.5" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => {
                        setSelectedLedger(item)
                        setDetailsModalOpen(true)
                      }}
                      className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors mx-auto"
                      title="View Voucher"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-400 font-bold">
                    <Receipt className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    No ledger transactions found matching the filter criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>

        </div>

      </div>

      {/* ================================== VOUCHER DETAILS MODAL ================================== */}
      {detailsModalOpen && selectedLedger && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden border border-slate-200 p-6 space-y-5 animate-in zoom-in-95 duration-200 relative">
            <button 
              onClick={() => {
                setDetailsModalOpen(false)
                setSelectedLedger(null)
              }}
              className="absolute top-4 right-4 w-7 h-7 flex items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 border-b pb-4">
              <div className={`w-11 h-11 rounded-2xl flex items-center justify-center font-black ${
                selectedLedger.txnType === 'CR' 
                  ? 'bg-emerald-50 text-emerald-600' 
                  : 'bg-rose-50 text-rose-600'
              }`}>
                {selectedLedger.txnType === 'CR' ? (
                  <ArrowDownLeft className="w-6 h-6" />
                ) : (
                  <ArrowUpRight className="w-6 h-6" />
                )}
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Ledger Voucher Record</span>
                <h3 className="text-base font-black text-slate-800">{selectedLedger.txnId}</h3>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-400 font-semibold">Ledger ID:</span>
                <span className="font-bold text-slate-700 font-mono">{selectedLedger.referenceId}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-400 font-semibold">Entry Classification:</span>
                <span className="font-bold text-slate-800">{selectedLedger.entryType}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-400 font-semibold">Transaction Nature:</span>
                <span className={`font-black ${selectedLedger.txnType === 'CR' ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {selectedLedger.txnType === 'CR' ? 'Credit (CR) - Receipt' : 'Debit (DR) - Disbursement'}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-400 font-semibold">Party / Beneficiary:</span>
                <span className="font-bold text-slate-800 text-right">{selectedLedger.partyName || 'Institutional General'}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-400 font-semibold">Payment Mode:</span>
                <span className="font-bold text-slate-700">{selectedLedger.paymentMode}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-400 font-semibold">Clearance Bank:</span>
                <span className="font-bold text-slate-700">{selectedLedger.bankName}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-400 font-semibold">Transaction Date:</span>
                <span className="font-bold text-slate-700">{selectedLedger.date}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-400 font-semibold">Voucher Amount:</span>
                <span className="font-black text-slate-900 text-base">{selectedLedger.amount}</span>
              </div>
              {selectedLedger.notes && (
                <div className="py-2 bg-slate-50 p-3 rounded-xl">
                  <span className="text-slate-400 font-semibold block text-[11px] mb-0.5">Voucher Narration:</span>
                  <p className="text-slate-700 font-medium text-[11px]">{selectedLedger.notes}</p>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button 
                onClick={() => setDetailsModalOpen(false)}
                className="px-6 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-colors"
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
