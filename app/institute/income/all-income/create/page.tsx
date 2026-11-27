'use client'

import React, { useState, useEffect } from 'react'
import { ArrowLeft, CheckCircle2, RefreshCw, Check } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { fetchIncomeCategories, saveIncome, IncomeCategoryItem } from '../../actions'

export default function CreateIncomePage() {
  const router = useRouter()
  const [categories, setCategories] = useState<IncomeCategoryItem[]>([])
  const [loadingCats, setLoadingCats] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  // Income details form states
  const [incomeCategory, setIncomeCategory] = useState('')
  const [referenceNo, setReferenceNo] = useState('')
  const [receivedDate, setReceivedDate] = useState('')

  const [paymentMode, setPaymentMode] = useState('Bank Transfer')
  const [totalAmount, setTotalAmount] = useState('')
  const [paymentAccount, setPaymentAccount] = useState('HDFC Bank Ltd')
  const [receivedFrom, setReceivedFrom] = useState('')
  const [notes, setNotes] = useState('')

  const [toastMsg, setToastMsg] = useState('')
  const [toastOpen, setToastOpen] = useState(false)

  useEffect(() => {
    const init = async () => {
      try {
        const res = await fetchIncomeCategories()
        if (res.success && res.data && res.data.length > 0) {
          setCategories(res.data)
          setIncomeCategory(res.data[0].name)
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
    setReceivedDate(todayStr)
    setReferenceNo(`INC-2026-${Math.floor(1000 + Math.random() * 9000)}`)
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!incomeCategory || !referenceNo || !receivedDate || !paymentMode || !totalAmount || !receivedFrom) {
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
      const res = await saveIncome({
        transId: referenceNo,
        category: incomeCategory,
        amount: amtNum,
        paymentMode,
        incomeDate: receivedDate,
        receivedFrom,
        paymentAccount,
        status: 'Paid',
        notes
      })

      if (res.success) {
        // Also sync local storage for legacy ledger components if present
        try {
          const newRecord = {
            id: res.id || String(Date.now()),
            transId: referenceNo,
            incomeType: incomeCategory,
            amount: `₹${Math.round(amtNum).toLocaleString('en-IN')}/-`,
            paymentMode,
            receivedDate,
            receivedFrom,
            status: 'Paid'
          }
          const saved = localStorage.getItem('school_incomes')
          let currentLogs = []
          if (saved) {
            try { currentLogs = JSON.parse(saved) } catch (err) {}
          }
          localStorage.setItem('school_incomes', JSON.stringify([...currentLogs, newRecord]))
        } catch (e) {
          console.error(e)
        }

        setToastMsg('Income record logged successfully!')
        setToastOpen(true)
        setTimeout(() => {
          setToastOpen(false)
          router.push('/institute/income/all-income')
        }, 1200)
      } else {
        alert(res.error || 'Failed to save income record')
      }
    } catch (err: any) {
      alert(err.message || 'Error submitting income record')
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
            href="/institute/income/all-income"
            className="w-8 h-8 flex items-center justify-center rounded-full border border-slate-250 text-slate-500 hover:bg-slate-50 transition-colors bg-white shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-black text-slate-800 dark:text-slate-100">Add Income</h1>
            <p className="text-xs text-slate-400">Log a new school operational income voucher</p>
          </div>
        </div>
      </div>

      {/* Main Form container */}
      <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-8 shadow-sm space-y-8 text-xs font-semibold text-slate-700">
        
        <div className="space-y-4">
          <h3 className="text-xs font-black text-slate-800 border-b pb-2 uppercase tracking-wider text-[#1b3a60]">Income Details</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-700">Income Category *</label>
              <select 
                value={incomeCategory} 
                onChange={e => setIncomeCategory(e.target.value)} 
                className="w-full px-4 py-2.5 border rounded-xl bg-white outline-none font-semibold focus:border-teal-500"
                required
              >
                {categories.map(c => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-700">Transaction ID / Reference No. *</label>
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
              <label className="text-xs font-bold text-slate-700">Received Date *</label>
              <input 
                type="date" 
                value={receivedDate} 
                onChange={e => setReceivedDate(e.target.value)} 
                className="w-full px-4 py-2 border rounded-xl font-semibold outline-none focus:border-teal-500" 
                required 
              />
            </div>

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
              <label className="text-xs font-bold text-slate-700">Deposited Bank / Account</label>
              <select 
                value={paymentAccount} 
                onChange={e => setPaymentAccount(e.target.value)} 
                className="w-full px-4 py-2.5 border rounded-xl bg-white outline-none font-semibold focus:border-teal-500"
              >
                <option value="HDFC Bank Ltd">HDFC Bank Ltd - Main Operating Account</option>
                <option value="State Bank of India">State Bank of India - Collection Account</option>
                <option value="Cash Counter">Cash Counter / Petty Cash</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5 md:col-span-2">
              <label className="text-xs font-bold text-slate-700">Received From (Payer / Organization) *</label>
              <input 
                type="text" 
                placeholder="Enter donor, vendor, organization, or student family name..." 
                value={receivedFrom} 
                onChange={e => setReceivedFrom(e.target.value)} 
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
            placeholder="Details of income source, receipt serial numbers, acknowledgment notes..." 
            value={notes} 
            onChange={e => setNotes(e.target.value)}
            className="w-full px-4 py-2.5 border rounded-xl outline-none focus:border-teal-500 font-normal resize-none"
          />
        </div>

        {/* Submit Actions */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t">
          <Link 
            href="/institute/income/all-income"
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
            <span>Save & Log Income</span>
          </button>
        </div>

      </form>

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
