'use client'

import React, { useState, useEffect } from 'react'
import { ArrowLeft, CheckCircle2, Paperclip, Upload, RefreshCw, Check } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { fetchExpenseCategories, saveExpense, ExpenseCategoryItem } from '../../actions'

export default function CreateExpensePage() {
  const router = useRouter()
  const [categories, setCategories] = useState<ExpenseCategoryItem[]>([])
  const [loadingCats, setLoadingCats] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  // Expenses Details
  const [expenseCategory, setExpenseCategory] = useState('')
  const [referenceNo, setReferenceNo] = useState('')
  const [expenseDate, setExpenseDate] = useState('')

  // Payment Details
  const [paymentMode, setPaymentMode] = useState('Bank Transfer')
  const [totalAmount, setTotalAmount] = useState('')
  const [paymentAccount, setPaymentAccount] = useState('HDFC Bank Ltd')
  const [paidBy, setPaidBy] = useState('Accounts Office')
  const [paidTo, setPaidTo] = useState('')
  const [notes, setNotes] = useState('')

  const [toastMsg, setToastMsg] = useState('')
  const [toastOpen, setToastOpen] = useState(false)

  useEffect(() => {
    const init = async () => {
      try {
        const res = await fetchExpenseCategories()
        if (res.success && res.data && res.data.length > 0) {
          setCategories(res.data)
          setExpenseCategory(res.data[0].name)
        }
      } catch (e) {
        console.error(e)
      } finally {
        setLoadingCats(false)
      }
    }
    init()

    const now = new Date()
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
    setExpenseDate(todayStr)
    setReferenceNo(`EXP-2026-${Math.floor(1000 + Math.random() * 9000)}`)
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!expenseCategory || !expenseDate || !paymentMode || !totalAmount || !paidBy || !paidTo) {
      alert('Please fill in all mandatory fields.')
      return
    }

    const amtNum = parseFloat(totalAmount)
    if (isNaN(amtNum) || amtNum <= 0) {
      alert('Please enter a valid amount.')
      return
    }

    setSubmitting(true)
    try {
      const res = await saveExpense({
        referenceNo,
        category: expenseCategory,
        amount: amtNum,
        paymentMode,
        expenseDate,
        paidBy,
        paidTo,
        paymentAccount,
        status: 'Paid',
        notes
      })

      if (res.success) {
        setToastMsg('Expense record logged successfully!')
        setToastOpen(true)
        setTimeout(() => {
          setToastOpen(false)
          router.push('/institute/expenses/all-expenses')
        }, 1200)
      } else {
        alert(res.error || 'Failed to save expense')
      }
    } catch (err: any) {
      alert(err.message || 'Error submitting expense')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex flex-col gap-6 w-full pb-10 animate-in fade-in duration-300">
      
      {/* Header */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link 
            href="/institute/expenses/all-expenses"
            className="w-8 h-8 flex items-center justify-center rounded-full border border-slate-250 text-slate-500 hover:bg-slate-50 transition-colors bg-white shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-black text-slate-800 dark:text-slate-100">Add Expenses</h1>
            <p className="text-xs text-slate-400">Log a new school operational expenditure</p>
          </div>
        </div>
      </div>

      {/* Main Form container */}
      <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-8 shadow-sm space-y-8 text-xs font-semibold text-slate-700">
        
        {/* Expenses Details */}
        <div className="space-y-4">
          <h3 className="text-xs font-black text-slate-800 border-b pb-2 uppercase tracking-wider text-[#1b3a60]">Expenses Details</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-700">Expense Category *</label>
              <select 
                value={expenseCategory} 
                onChange={e => setExpenseCategory(e.target.value)} 
                className="w-full px-4 py-2.5 border rounded-xl bg-white outline-none font-semibold focus:border-teal-500"
                required
              >
                {categories.map(c => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-700">Reference No. *</label>
              <input 
                type="text" 
                placeholder="Enter Reference No." 
                value={referenceNo} 
                onChange={e => setReferenceNo(e.target.value)} 
                className="w-full px-4 py-2.5 border rounded-xl font-bold outline-none focus:border-teal-500 font-mono" 
                required 
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-700">Expense Date *</label>
              <input 
                type="date" 
                value={expenseDate} 
                onChange={e => setExpenseDate(e.target.value)} 
                className="w-full px-4 py-2 border rounded-xl font-semibold outline-none focus:border-teal-500" 
                required 
              />
            </div>
          </div>
        </div>

        {/* Payment Details */}
        <div className="space-y-4">
          <h3 className="text-xs font-black text-slate-800 border-b pb-2 uppercase tracking-wider text-[#1b3a60]">Payment Details</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-700">Payment Mode *</label>
              <select 
                value={paymentMode} 
                onChange={e => setPaymentMode(e.target.value)} 
                className="w-full px-4 py-2.5 border rounded-xl bg-white outline-none font-semibold focus:border-teal-500"
              >
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="UPI">UPI / NetBanking</option>
                <option value="Cash">Cash Counter</option>
                <option value="RTGS">RTGS / NEFT</option>
                <option value="Cheque">Cheque</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-700">Total Amount (₹) *</label>
              <input 
                type="number" 
                step="0.01" 
                placeholder="Enter Amount" 
                value={totalAmount} 
                onChange={e => setTotalAmount(e.target.value)} 
                className="w-full px-4 py-2.5 border rounded-xl font-black outline-none focus:border-teal-500 text-sm" 
                required 
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-700">Payment Account</label>
              <select 
                value={paymentAccount} 
                onChange={e => setPaymentAccount(e.target.value)} 
                className="w-full px-4 py-2.5 border rounded-xl bg-white outline-none font-semibold focus:border-teal-500"
              >
                <option value="HDFC Bank Ltd">HDFC Bank Ltd</option>
                <option value="State Bank of India">State Bank of India</option>
                <option value="Cash Counter">Cash Counter / Petty Cash</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-700">Paid By *</label>
              <input 
                type="text" 
                placeholder="Disbursed by..." 
                value={paidBy} 
                onChange={e => setPaidBy(e.target.value)} 
                className="w-full px-4 py-2.5 border rounded-xl font-semibold outline-none focus:border-teal-500" 
                required 
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-700">Paid To (Beneficiary / Vendor) *</label>
              <input 
                type="text" 
                placeholder="Vendor or recipient name..." 
                value={paidTo} 
                onChange={e => setPaidTo(e.target.value)} 
                className="w-full px-4 py-2.5 border rounded-xl font-bold outline-none focus:border-teal-500" 
                required 
              />
            </div>
          </div>
        </div>

        {/* Remarks / Narration */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-700">Narration / Voucher Notes</label>
          <textarea 
            rows={3} 
            placeholder="Details of expense, invoice numbers, purpose of expenditure..."
            value={notes} 
            onChange={e => setNotes(e.target.value)}
            className="w-full px-4 py-2.5 border rounded-xl outline-none focus:border-teal-500 font-normal resize-none"
          />
        </div>

        {/* Action Controls */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t">
          <Link 
            href="/institute/expenses/all-expenses"
            className="px-6 py-2.5 border border-slate-250 text-slate-600 rounded-xl font-bold hover:bg-slate-50 transition-colors"
          >
            Cancel
          </Link>
          <button 
            type="submit" 
            disabled={submitting}
            className="flex items-center gap-2 px-8 py-2.5 bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white rounded-xl font-bold transition-all shadow-md cursor-pointer"
          >
            {submitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            <span>Save & Log Expense</span>
          </button>
        </div>

      </form>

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
