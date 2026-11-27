'use client'

import React, { useState, useEffect } from 'react'
import {
  Landmark, QrCode, CheckCircle2, Copy, Check, Upload,
  ShieldCheck, Eye, RefreshCw, AlertCircle, Sparkles, Building2
} from 'lucide-react'
import {
  fetchOnlineManualSettings,
  saveOnlineManualSettings,
  OnlineManualSettings
} from '../actions'

export default function OnlineManualSettingsPage() {
  const [enabled, setEnabled] = useState(true)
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

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [toastMsg, setToastMsg] = useState('')
  const [toastOpen, setToastOpen] = useState(false)
  const [copiedField, setCopiedField] = useState<string | null>(null)

  useEffect(() => {
    const init = async () => {
      try {
        setLoading(true)
        const res = await fetchOnlineManualSettings()
        if (res.success && res.data) {
          const d = res.data
          setEnabled(d.enabled)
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
    init()
  }, [])

  const handleCopy = (text: string, field: string) => {
    navigator.clipboard.writeText(text)
    setCopiedField(field)
    setTimeout(() => setCopiedField(null), 2000)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!receiverName || !bankName || !accountNo || !ifscCode) {
      alert('Please fill in Receiver Name, Bank Name, Account Number, and IFSC Code.')
      return
    }

    setSaving(true)
    try {
      const payload: OnlineManualSettings = {
        enabled,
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
        setToastMsg('Online Manual Payment Settings saved & live for parents/students!')
        setToastOpen(true)
        setTimeout(() => setToastOpen(false), 3000)
      } else {
        alert(res.error || 'Failed to save settings')
      }
    } catch (err: any) {
      alert(err.message || 'Error saving settings')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-6 w-full pb-10 animate-in fade-in duration-300">
      
      {/* Header */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-black text-slate-800 dark:text-slate-100">Online Manual Payment Settings</h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200">
              Parent & Student Portal Setup
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Configure the institute bank account and UPI details displayed to parents and students for direct online manual payments
          </p>
        </div>
      </div>

      {/* Main Grid: Settings Form & Live Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Form: 7 cols */}
        <form onSubmit={handleSave} className="lg:col-span-7 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-xs space-y-6 text-xs font-semibold text-slate-700 dark:text-slate-200">
          
          {/* Master Toggle */}
          <div className="bg-slate-50 dark:bg-slate-900/60 p-4 border border-slate-200 dark:border-slate-700 rounded-2xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button 
                type="button" 
                onClick={() => setEnabled(!enabled)}
                className={`w-11 h-6 rounded-full relative transition-colors cursor-pointer ${enabled ? 'bg-teal-600' : 'bg-slate-300 dark:bg-slate-600'}`}
              >
                <div className={`w-5 h-5 bg-white rounded-full absolute top-0.5 transition-all shadow-sm ${enabled ? 'left-5.5' : 'left-0.5'}`}></div>
              </button>
              <div>
                <span className="text-xs font-black text-[#1b3a60] dark:text-slate-200">
                  Accept Online Manual Payment from Parents & Students
                </span>
                <p className="text-[11px] text-slate-400 font-medium">
                  When enabled, parents see these verified bank details in their portal to transfer fees directly.
                </p>
              </div>
            </div>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${enabled ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-200 text-slate-500'}`}>
              {enabled ? 'Active' : 'Disabled'}
            </span>
          </div>

          {/* Visibility to Students Toggle */}
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
              Display Bank Account & QR at Fee Collection Modal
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

          {/* Bank & Receiver Fields */}
          <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-700">
            <h3 className="text-xs font-black text-[#1b3a60] dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
              <Landmark className="w-4 h-4 text-blue-600" />
              <span>Institute Bank Account & Receiver Details</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label className="text-slate-600 dark:text-slate-300 font-bold">Receiver / Account Holder Name *</label>
                <input
                  type="text"
                  value={receiverName}
                  onChange={e => setReceiverName(e.target.value)}
                  placeholder="e.g. Cosmopolitan Institute Fee Desk"
                  className="w-full px-4 py-2.5 border rounded-xl font-bold outline-none focus:border-teal-500 bg-white dark:bg-slate-900"
                  required
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-slate-600 dark:text-slate-300 font-bold">Bank Name *</label>
                <input
                  type="text"
                  value={bankName}
                  onChange={e => setBankName(e.target.value)}
                  placeholder="e.g. HDFC Bank Ltd"
                  className="w-full px-4 py-2.5 border rounded-xl font-bold outline-none focus:border-teal-500 bg-white dark:bg-slate-900"
                  required
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-slate-600 dark:text-slate-300 font-bold">Account Number *</label>
                <input
                  type="text"
                  value={accountNo}
                  onChange={e => setAccountNo(e.target.value)}
                  placeholder="e.g. 50100492817263"
                  className="w-full px-4 py-2.5 border rounded-xl font-mono font-bold outline-none focus:border-teal-500 bg-white dark:bg-slate-900"
                  required
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-slate-600 dark:text-slate-300 font-bold">IFSC Code *</label>
                <input
                  type="text"
                  value={ifscCode}
                  onChange={e => setIfscCode(e.target.value.toUpperCase())}
                  placeholder="e.g. HDFC0001824"
                  className="w-full px-4 py-2.5 border rounded-xl font-mono font-bold outline-none focus:border-teal-500 bg-white dark:bg-slate-900 uppercase"
                  required
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-slate-600 dark:text-slate-300 font-bold">Branch Name</label>
                <input
                  type="text"
                  value={branchName}
                  onChange={e => setBranchName(e.target.value)}
                  placeholder="e.g. Knowledge Park, New Delhi"
                  className="w-full px-4 py-2.5 border rounded-xl font-semibold outline-none focus:border-teal-500 bg-white dark:bg-slate-900"
                />
              </div>

              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label className="text-slate-600 dark:text-slate-300 font-bold">Institute UPI ID (VPA)</label>
                <input
                  type="text"
                  value={upiId}
                  onChange={e => setUpiId(e.target.value)}
                  placeholder="e.g. cosmopolitan.inst@okhdfcbank"
                  className="w-full px-4 py-2.5 border rounded-xl font-mono font-bold outline-none focus:border-teal-500 bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300"
                />
              </div>

              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label className="text-slate-600 dark:text-slate-300 font-bold">Instructions for Parents & Students</label>
                <textarea
                  rows={3}
                  value={instructions}
                  onChange={e => setInstructions(e.target.value)}
                  className="w-full px-4 py-2.5 border rounded-xl font-normal outline-none focus:border-teal-500 bg-white dark:bg-slate-900 resize-none"
                />
              </div>

            </div>
          </div>

          {/* Submit */}
          <div className="flex items-center justify-end pt-4 border-t border-slate-100 dark:border-slate-700">
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-8 py-2.5 bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white rounded-xl text-xs font-bold shadow-md transition-all cursor-pointer"
            >
              {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
              <span>Save & Publish to Parents</span>
            </button>
          </div>

        </form>

        {/* Right: Live Parent / Student Preview: 5 cols */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-slate-800 dark:text-slate-100 uppercase tracking-wider flex items-center gap-1.5">
              <Eye className="w-4 h-4 text-teal-600" />
              <span>Parent / Student View Preview</span>
            </span>
            <span className="text-[10px] font-bold text-slate-400">Live Preview</span>
          </div>

          <div className="bg-linear-to-b from-slate-900 to-[#12243d] text-white rounded-3xl p-6 shadow-xl border border-slate-800 relative overflow-hidden space-y-5">
            
            {/* Watermark / Badge */}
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

            {/* Account Details Box */}
            <div className="space-y-3 text-xs bg-white/5 p-4 rounded-2xl border border-white/10">
              
              <div>
                <span className="text-[10px] text-slate-400 block font-semibold">Account Holder / Receiver Name</span>
                <span className="text-sm font-bold text-white">{receiverName || 'Cosmopolitan Institute Fee Desk'}</span>
              </div>

              <div className="flex items-center justify-between pt-1">
                <div>
                  <span className="text-[10px] text-slate-400 block font-semibold">Account Number</span>
                  <span className="text-base font-black font-mono tracking-wider text-teal-300">
                    {accountNo || '50100492817263'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(accountNo, 'acc')}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 transition-colors cursor-pointer"
                  title="Copy Account Number"
                >
                  {copiedField === 'acc' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>

              <div className="flex items-center justify-between pt-1">
                <div>
                  <span className="text-[10px] text-slate-400 block font-semibold">IFSC Code</span>
                  <span className="text-xs font-mono font-bold text-white">
                    {ifscCode || 'HDFC0001824'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(ifscCode, 'ifsc')}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 transition-colors cursor-pointer"
                  title="Copy IFSC Code"
                >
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
                  <button
                    type="button"
                    onClick={() => handleCopy(upiId, 'upi')}
                    className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 transition-colors cursor-pointer"
                    title="Copy UPI VPA"
                  >
                    {copiedField === 'upi' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              )}

            </div>

            {/* Instructions box */}
            <div className="p-3 bg-white/5 rounded-xl border border-white/10 text-[11px] text-slate-300 space-y-1">
              <span className="font-bold text-white flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-teal-400" /> Instructions for Parents:
              </span>
              <p className="text-[10.5px] text-slate-300 leading-relaxed">
                {instructions}
              </p>
            </div>

          </div>
        </div>

      </div>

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
