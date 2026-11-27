'use client'

import React, { useState, useEffect, useRef } from 'react'
import {
  Check, Printer, Download, Save, RefreshCw, Eye, Sliders, Palette,
  Building2, School, Phone, Mail, MapPin, QrCode, FileText, CheckCircle2,
  Sparkles, Layers, ShieldCheck, ArrowRight, Copy, Share2, Stamp, Upload,
  X, CheckSquare, Square, AlertCircle, Sparkle, Image as ImageIcon
} from 'lucide-react'
import { toast } from 'sonner'

export interface InvoiceTemplateConfig {
  templateId: number
  schoolName: string
  tagline: string
  address: string
  affiliation: string
  phone: string
  email: string
  website: string
  logoUrl?: string
  receiptTitle: string
  receiptPrefix: string
  session: string
  currency: string
  accentColor: string
  watermarkEnabled: boolean
  watermarkText: string
  showQrCode: boolean
  showBarcode: boolean
  showDualCopy: boolean
  signatory1: string
  signature1Url?: string
  signatory2: string
  signature2Url?: string
  stampUrl?: string
  showStamp: boolean
  termsAndConditions: string
  footerNote: string
}

export const DEFAULT_CONFIG: InvoiceTemplateConfig = {
  templateId: 1,
  schoolName: 'Cosmopolitan International Academy',
  tagline: 'Excellence in Education & Character Building',
  address: 'Knowledge Park, Institutional Enclave, Sector 62, New Delhi - 110001',
  affiliation: 'Affiliated to CBSE Board • Affiliation No: 2130892 • School Code: 84920',
  phone: '+91 11 2894 5821 / +91 98765 43210',
  email: 'accounts@cosmopolitan.edu.in',
  website: 'www.cosmopolitan.edu.in',
  logoUrl: '',
  receiptTitle: 'STUDENT FEE RECEIPT',
  receiptPrefix: 'REC-2026-',
  session: '2026-27',
  currency: '₹',
  accentColor: '#0f766e',
  watermarkEnabled: true,
  watermarkText: 'PAID',
  showQrCode: true,
  showBarcode: true,
  showDualCopy: false,
  signatory1: 'Authorized Cashier / Accountant',
  signature1Url: '',
  signatory2: 'Principal / Bursar',
  signature2Url: '',
  stampUrl: '',
  showStamp: true,
  termsAndConditions: '1. Fees once paid are non-refundable.\n2. Please preserve this receipt for future administrative reference.\n3. Dishonored cheques/reversals are subject to a ₹500 penalty.',
  footerNote: 'This is a computer-generated fee receipt and does not require a physical signature if verified digitally.'
}

export const SAMPLE_STUDENT = {
  name: 'Arjun Kumar',
  class: 'Class X',
  section: 'A',
  rollNo: '42',
  admissionNo: 'ADM-2026-9041',
  fatherName: 'Anuj Kumar',
  motherName: 'Sunita Devi',
  mobile: '+91 98765 43210',
  receiptNo: 'REC-2026-10482',
  date: '27/11/2026',
  monthPeriod: 'November 2026',
  paymentMode: 'Online UPI (GPay)',
  txnId: 'UPI-9821739281',
  items: [
    { type: 'Monthly Tuition Fee', gross: 6000, fine: 0, due: 0, discount: 500, net: 5500 },
    { type: 'Transportation Fee (Route 4)', gross: 2500, fine: 0, due: 0, discount: 0, net: 2500 },
    { type: 'Computer & Lab Practical Fee', gross: 1200, fine: 0, due: 0, discount: 0, net: 1200 },
    { type: 'Library & Learning Resource Fee', gross: 800, fine: 0, due: 0, discount: 0, net: 800 },
    { type: 'Examination & Assessment Fee', gross: 700, fine: 0, due: 0, discount: 0, net: 700 }
  ],
  amountInWords: 'Ten Thousand Seven Hundred Rupees Only'
}

// Circular Rubber Verification Stamp component
export function OfficialStampSeal({ schoolName, color = '#dc2626' }: { schoolName: string; color?: string }) {
  return (
    <div
      className="w-22 h-22 rounded-full border-[3px] border-dashed p-1 flex items-center justify-center rotate-[-7deg] opacity-90 select-none shrink-0"
      style={{ borderColor: color, color }}
    >
      <div
        className="w-full h-full rounded-full border-2 p-1 flex flex-col items-center justify-center text-center leading-none"
        style={{ borderColor: color }}
      >
        <span className="text-[6px] font-black uppercase tracking-wider block max-w-[65px] truncate">
          {schoolName || 'ACADEMY SETU'}
        </span>
        <div className="my-0.5 border-t border-b w-full py-0.5 flex items-center justify-center">
          <span className="text-[7px] font-black tracking-widest uppercase">★ PAID ★</span>
        </div>
        <span className="text-[5.5px] font-bold tracking-tight uppercase">FEES VERIFIED</span>
        <span className="text-[4.5px] font-mono tracking-tighter opacity-80 mt-0.5">REGISTRAR SEAL</span>
      </div>
    </div>
  )
}

export default function InvoiceDesignPage() {
  const [config, setConfig] = useState<InvoiceTemplateConfig>(DEFAULT_CONFIG)
  const [activeTab, setActiveTab] = useState<'TEMPLATES' | 'CUSTOMIZE' | 'PREVIEW'>('TEMPLATES')
  const [mounted, setMounted] = useState(false)
  const [previewZoom, setPreviewZoom] = useState<number>(80)
  const printRef = useRef<HTMLDivElement>(null)

  // Load from localStorage on mount
  useEffect(() => {
    setMounted(true)
    try {
      const saved = localStorage.getItem('school_fee_invoice_design_config')
      if (saved) {
        setConfig(prev => ({ ...prev, ...JSON.parse(saved) }))
      }
      const savedTid = localStorage.getItem('school_fee_invoice_template_id')
      if (savedTid) {
        const tid = parseInt(savedTid, 10)
        if (!isNaN(tid)) setConfig(prev => ({ ...prev, templateId: tid }))
      }
    } catch (e) {
      console.error('Failed to load invoice config from storage', e)
    }
  }, [])

  // Save to localStorage
  const handleSaveConfig = () => {
    try {
      localStorage.setItem('school_fee_invoice_design_config', JSON.stringify(config))
      localStorage.setItem('school_fee_invoice_template_id', String(config.templateId))
      toast.success(`Template ${config.templateId} settings saved successfully! Active for all receipts.`)
    } catch (e) {
      toast.error('Failed to save settings to local storage')
    }
  }

  const handlePrint = () => {
    window.print()
  }

  const handleReset = () => {
    if (confirm('Are you sure you want to reset invoice design settings to default?')) {
      setConfig(DEFAULT_CONFIG)
      localStorage.removeItem('school_fee_invoice_design_config')
      toast.success('Reset to default configuration')
    }
  }

  // File Upload Helper (converts to Base64 data URL)
  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'logoUrl' | 'signature1Url' | 'signature2Url' | 'stampUrl'
  ) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 3 * 1024 * 1024) {
      toast.error('File size must be under 3MB')
      return
    }
    const reader = new FileReader()
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string
      setConfig(prev => ({ ...prev, [field]: dataUrl }))
      const label = field === 'logoUrl' ? 'Logo' : field === 'stampUrl' ? 'Stamp' : 'Signature'
      toast.success(`${label} uploaded and applied!`)
    }
    reader.readAsDataURL(file)
  }

  const totalGross = SAMPLE_STUDENT.items.reduce((s, i) => s + i.gross, 0)
  const totalDiscount = SAMPLE_STUDENT.items.reduce((s, i) => s + i.discount, 0)
  const totalNet = SAMPLE_STUDENT.items.reduce((s, i) => s + i.net, 0)

  // Preset Colors
  const COLOR_OPTIONS = [
    { label: 'Deep Teal', value: '#0f766e' },
    { label: 'Classic Slate / Orange', value: '#ea580c' },
    { label: 'Royal Navy / Indigo', value: '#3730a3' },
    { label: 'Emerald Green', value: '#059669' },
    { label: 'Burgundy / Rose', value: '#be123c' },
    { label: 'Charcoal Dark', value: '#1e293b' },
    { label: 'Electric Blue', value: '#2563eb' },
    { label: 'Warm Amber', value: '#d97706' },
  ]

  // QR Code URL for UPI verification
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(
    `upi://pay?pa=accounts@okhdfcbank&pn=${encodeURIComponent(config.schoolName)}&am=${totalNet}&cu=INR&tn=${encodeURIComponent(SAMPLE_STUDENT.receiptNo)}`
  )}`

  if (!mounted) return null

  // Reusable Template Renderer (used for Live Preview and Full Print Preview)
  const renderReceiptTemplate = (tId: number, isMini = false) => {
    return (
      <div className={`relative z-10 font-sans ${isMini ? 'space-y-3 text-[11px]' : 'space-y-6 text-xs'}`}>
        
        {/* ── TEMPLATE 1: EXECUTIVE MODERN ── */}
        {tId === 1 && (
          <>
            <div className={`relative rounded-2xl overflow-hidden bg-slate-900 text-white shadow-md ${isMini ? 'p-4' : 'p-6'}`}>
              <div
                className="absolute top-0 right-0 w-2/3 h-full opacity-90 transition-colors duration-300"
                style={{
                  backgroundColor: config.accentColor,
                  clipPath: 'polygon(25% 0, 100% 0, 100% 100%, 0% 100%)'
                }}
              />
              <div className="relative z-10 flex justify-between items-start">
                <div className="flex items-center gap-3 max-w-md">
                  {config.logoUrl ? (
                    <div className="w-12 h-12 rounded-xl bg-white p-1 shrink-0 shadow-xs flex items-center justify-center">
                      <img src={config.logoUrl} alt="Logo" className="w-full h-full object-contain" />
                    </div>
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-white/10 text-white flex items-center justify-center font-black shrink-0">
                      <School className="w-6 h-6" />
                    </div>
                  )}
                  <div className="space-y-0.5">
                    <span className="text-[9px] uppercase font-black tracking-widest text-orange-200 block">
                      OFFICIAL RECEIPT &bull; {config.session}
                    </span>
                    <h2 className={`font-black tracking-tight ${isMini ? 'text-base' : 'text-2xl'}`}>{config.schoolName}</h2>
                    <p className={`text-slate-300 ${isMini ? 'text-[10px]' : 'text-xs'}`}>{config.address}</p>
                    <p className="text-[10px] text-orange-200 font-semibold">{config.affiliation}</p>
                  </div>
                </div>

                <div className="text-right space-y-1 shrink-0">
                  <span className="inline-block px-3 py-1 rounded-full bg-white text-slate-900 font-black text-xs uppercase shadow-sm">
                    {config.receiptTitle}
                  </span>
                  <div className="text-xs font-mono font-bold text-white pt-1">
                    No: {SAMPLE_STUDENT.receiptNo}
                  </div>
                  <div className="text-xs text-white/90">
                    Date: {SAMPLE_STUDENT.date}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Student Name</span>
                <strong className="text-slate-900 font-black">{SAMPLE_STUDENT.name}</strong>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Class &amp; Section</span>
                <strong className="text-slate-900 font-bold">{SAMPLE_STUDENT.class} - {SAMPLE_STUDENT.section} (Roll: {SAMPLE_STUDENT.rollNo})</strong>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Admission / Scholar No</span>
                <strong className="text-slate-900 font-mono font-bold">{SAMPLE_STUDENT.admissionNo}</strong>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Father / Guardian</span>
                <strong className="text-slate-900 font-bold">{SAMPLE_STUDENT.fatherName}</strong>
              </div>
            </div>
          </>
        )}

        {/* ── TEMPLATE 2: CORPORATE MINIMALIST ── */}
        {tId === 2 && (
          <>
            <div className="border-b-2 border-slate-900 pb-4 flex flex-col sm:flex-row justify-between items-start gap-4">
              <div className="flex items-center gap-3">
                {config.logoUrl ? (
                  <div className="w-14 h-14 rounded-xl border border-slate-200 bg-white p-1 shrink-0 shadow-xs flex items-center justify-center">
                    <img src={config.logoUrl} alt="Logo" className="w-full h-full object-contain" />
                  </div>
                ) : (
                  <div className="w-10 h-10 rounded-lg text-white flex items-center justify-center font-black shrink-0" style={{ backgroundColor: config.accentColor }}>
                    <School className="w-6 h-6" />
                  </div>
                )}
                <div className="space-y-0.5">
                  <h2 className={`font-black tracking-tight ${isMini ? 'text-lg' : 'text-2xl'}`} style={{ color: config.accentColor }}>
                    {config.schoolName}
                  </h2>
                  <p className="text-xs text-slate-500 font-medium">{config.address}</p>
                  <p className="text-[11px] font-semibold" style={{ color: config.accentColor }}>{config.affiliation}</p>
                </div>
              </div>

              <div className="sm:text-right space-y-1 shrink-0">
                <span className="inline-block px-3 py-1 rounded-lg text-white font-black text-xs uppercase" style={{ backgroundColor: config.accentColor }}>
                  {config.receiptTitle}
                </span>
                <div className="text-xs font-mono font-bold text-slate-800">
                  Invoice No: {SAMPLE_STUDENT.receiptNo}
                </div>
                <div className="text-xs text-slate-500">
                  Issued: {SAMPLE_STUDENT.date} &bull; Session: {config.session}
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl border grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs" style={{ backgroundColor: `${config.accentColor}0a`, borderColor: `${config.accentColor}30` }}>
              <div>
                <span className="text-[10px] uppercase font-bold block" style={{ color: config.accentColor }}>Student</span>
                <strong className="text-slate-900 font-black">{SAMPLE_STUDENT.name}</strong>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold block" style={{ color: config.accentColor }}>Class &bull; Roll</span>
                <strong className="text-slate-900 font-bold">{SAMPLE_STUDENT.class} ({SAMPLE_STUDENT.rollNo})</strong>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold block" style={{ color: config.accentColor }}>Adm No.</span>
                <strong className="text-slate-900 font-mono font-bold">{SAMPLE_STUDENT.admissionNo}</strong>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold block" style={{ color: config.accentColor }}>Guardian</span>
                <strong className="text-slate-900 font-bold">{SAMPLE_STUDENT.fatherName}</strong>
              </div>
            </div>
          </>
        )}

        {/* ── TEMPLATE 3: ROYAL ACADEMY ── */}
        {tId === 3 && (
          <>
            <div className={`rounded-2xl border-2 border-indigo-950 bg-gradient-to-br from-indigo-950 to-slate-900 text-white text-center space-y-2 shadow-md ${isMini ? 'p-4' : 'p-6'}`}>
              {config.logoUrl ? (
                <div className="w-12 h-12 rounded-full bg-white p-1 mx-auto shadow-md flex items-center justify-center">
                  <img src={config.logoUrl} alt="Logo" className="w-full h-full object-contain rounded-full" />
                </div>
              ) : (
                <div className="w-10 h-10 rounded-full bg-amber-400 mx-auto flex items-center justify-center text-indigo-950 shadow-md">
                  <School className="w-5 h-5" />
                </div>
              )}
              <h2 className={`font-serif font-black tracking-wide text-amber-300 ${isMini ? 'text-lg' : 'text-2xl'}`}>
                {config.schoolName}
              </h2>
              <p className="text-xs text-indigo-200 max-w-xl mx-auto">{config.address}</p>
              <div className="flex items-center justify-center gap-4 text-[11px] text-amber-200/90 font-medium pt-1">
                <span>{config.affiliation}</span>
                <span>&bull;</span>
                <span>Session: {config.session}</span>
              </div>
            </div>

            <div className="border border-indigo-900 rounded-xl p-3 bg-indigo-50/50 flex justify-between items-center text-xs">
              <div className="flex items-center gap-2.5">
                <span className="px-2.5 py-1 rounded bg-indigo-900 text-amber-300 font-black text-xs uppercase tracking-wider">
                  {config.receiptTitle}
                </span>
                <span className="font-bold text-indigo-950">
                  Scholar: <strong>{SAMPLE_STUDENT.name}</strong> ({SAMPLE_STUDENT.class} - {SAMPLE_STUDENT.section})
                </span>
              </div>
              <div className="text-right text-indigo-900 font-bold">
                <span>Receipt: {SAMPLE_STUDENT.receiptNo} &bull; Date: {SAMPLE_STUDENT.date}</span>
              </div>
            </div>
          </>
        )}

        {/* ── TEMPLATE 4: SMART DIGITAL QR & BARCODE ── */}
        {tId === 4 && (
          <>
            <div className="border-b-2 pb-4 flex flex-col sm:flex-row justify-between items-center gap-4" style={{ borderColor: config.accentColor }}>
              <div className="flex items-center gap-3">
                {config.logoUrl ? (
                  <div className="w-14 h-14 rounded-xl border border-slate-200 bg-white p-1 shrink-0 shadow-xs flex items-center justify-center">
                    <img src={config.logoUrl} alt="Logo" className="w-full h-full object-contain" />
                  </div>
                ) : (
                  <div className="w-10 h-10 rounded-lg text-white flex items-center justify-center font-black shrink-0" style={{ backgroundColor: config.accentColor }}>
                    <School className="w-6 h-6" />
                  </div>
                )}
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-white text-[9px] font-black uppercase" style={{ backgroundColor: config.accentColor }}>
                      E-INVOICE &bull; GSTIN VALIDATED
                    </span>
                    <span className="text-xs text-slate-400 font-mono">CODE: 84920</span>
                  </div>
                  <h2 className={`font-black tracking-tight ${isMini ? 'text-lg' : 'text-2xl'}`} style={{ color: config.accentColor }}>
                    {config.schoolName}
                  </h2>
                  <p className="text-xs text-slate-500">{config.address}</p>
                  <p className="text-[11px] font-semibold" style={{ color: config.accentColor }}>{config.affiliation}</p>
                </div>
              </div>

              {config.showQrCode && (
                <div className="flex items-center gap-2.5 p-2 rounded-xl border shrink-0 bg-slate-50" style={{ borderColor: `${config.accentColor}40` }}>
                  <img
                    src={qrUrl}
                    alt="Verification QR"
                    className="w-13 h-13 object-contain rounded-lg border bg-white"
                  />
                  <div className="text-[10px] space-y-0.5" style={{ color: config.accentColor }}>
                    <strong className="block font-black">SCAN TO VERIFY</strong>
                    <span>UPI Verified Payment</span>
                    <span className="block font-mono text-[9px] text-slate-400">REC-OK</span>
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Student</span>
                <strong className="text-slate-900 font-black">{SAMPLE_STUDENT.name}</strong>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Class &bull; Roll</span>
                <strong className="text-slate-900 font-bold">{SAMPLE_STUDENT.class} - {SAMPLE_STUDENT.section} (R: {SAMPLE_STUDENT.rollNo})</strong>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Receipt ID</span>
                <strong className="text-slate-900 font-mono font-bold">{SAMPLE_STUDENT.receiptNo}</strong>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Payment Mode</span>
                <strong className="font-bold" style={{ color: config.accentColor }}>{SAMPLE_STUDENT.paymentMode}</strong>
              </div>
            </div>
          </>
        )}

        {/* ── ITEMIZED FEE PARTICULARS TABLE ── */}
        <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
          <table className="w-full text-xs text-left border-collapse">
            <thead
              className="text-white text-[11px] font-black uppercase tracking-wider"
              style={{ backgroundColor: config.accentColor }}
            >
              <tr>
                <th className="py-2.5 px-3.5 w-10 text-center">#</th>
                <th className="py-2.5 px-3.5">Fee Particulars</th>
                <th className="py-2.5 px-3.5 text-right">Gross Fee</th>
                <th className="py-2.5 px-3.5 text-right">Discount</th>
                <th className="py-2.5 px-3.5 text-right">Net Payable</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
              {SAMPLE_STUDENT.items.map((item, idx) => (
                <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/60'}>
                  <td className="py-2 px-3.5 text-center font-bold text-slate-400 text-[11px]">
                    {idx + 1}
                  </td>
                  <td className="py-2 px-3.5 font-bold text-slate-800">
                    {item.type}
                  </td>
                  <td className="py-2 px-3.5 text-right font-mono">
                    {config.currency}{item.gross.toLocaleString('en-IN')}/-
                  </td>
                  <td className="py-2 px-3.5 text-right font-mono text-emerald-600 font-bold">
                    {item.discount > 0 ? `-${config.currency}${item.discount.toLocaleString('en-IN')}/-` : '—'}
                  </td>
                  <td className="py-2 px-3.5 text-right font-mono font-black text-slate-900">
                    {config.currency}{item.net.toLocaleString('en-IN')}/-
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t-2 border-slate-200 bg-slate-50 font-black text-slate-900">
              <tr>
                <td colSpan={2} className="py-2.5 px-3.5 text-slate-700 uppercase tracking-wider text-xs">
                  Grand Total
                </td>
                <td className="py-2.5 px-3.5 text-right font-mono text-xs">
                  {config.currency}{totalGross.toLocaleString('en-IN')}/-
                </td>
                <td className="py-2.5 px-3.5 text-right font-mono text-xs text-emerald-600">
                  -{config.currency}{totalDiscount.toLocaleString('en-IN')}/-
                </td>
                <td
                  className="py-2.5 px-3.5 text-right font-mono text-sm font-black text-white"
                  style={{ backgroundColor: config.accentColor }}
                >
                  {config.currency}{totalNet.toLocaleString('en-IN')}/-
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Amount in words & Transaction detail banner */}
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-xs">
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Amount In Words:</span>
            <span className="font-bold text-slate-800 italic">
              {SAMPLE_STUDENT.amountInWords}
            </span>
          </div>
          <div className="sm:text-right">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Payment Mode &bull; Ref:</span>
            <span className="font-bold font-mono" style={{ color: config.accentColor }}>
              {SAMPLE_STUDENT.paymentMode} ({SAMPLE_STUDENT.txnId})
            </span>
          </div>
        </div>

        {/* Barcode Ref */}
        {config.showBarcode && (
          <div className="flex items-center justify-between p-2 rounded-xl bg-slate-100/70 border border-slate-200 text-[10px] text-slate-500">
            <span className="font-mono tracking-widest text-sm font-bold text-slate-800">
              * {SAMPLE_STUDENT.receiptNo} *
            </span>
            <span className="text-slate-400">
              Official Fee Reconciliation Token &bull; Cosmopolitan Setu
            </span>
          </div>
        )}

        {/* Terms and Conditions */}
        {config.termsAndConditions && (
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-[10px] text-slate-500 leading-relaxed whitespace-pre-line">
            <strong className="text-slate-700 block mb-0.5">Terms &amp; Instructions:</strong>
            {config.termsAndConditions}
          </div>
        )}

        {/* ── SIGNATURES & OFFICIAL STAMP SECTION ── */}
        <div className={`flex justify-between items-end text-xs relative ${isMini ? 'pt-5' : 'pt-7'}`}>
          
          {/* Signatory 1: Cashier */}
          <div className="text-center space-y-1 z-10">
            <div className="h-10 flex items-end justify-center">
              {config.signature1Url ? (
                <img src={config.signature1Url} alt="Cashier Sign" className="h-9 max-w-[120px] object-contain -mb-1" />
              ) : (
                <span className="font-serif italic text-xs text-slate-400 block select-none">Cashier Sign</span>
              )}
            </div>
            <div className="w-36 border-b border-slate-400 pb-1 font-bold text-slate-800">
              {config.signatory1}
            </div>
            <span className="text-[10px] text-slate-400 block">Desk Cashier / Accounts</span>
          </div>

          {/* Center: Official Rubber Stamp */}
          {config.showStamp && (
            <div className="absolute left-1/2 -translate-x-1/2 bottom-0 flex items-center justify-center pointer-events-none z-10">
              {config.stampUrl ? (
                <img
                  src={config.stampUrl}
                  alt="Official Seal"
                  className="w-22 h-22 object-contain rotate-[-6deg] opacity-90 mix-blend-multiply"
                />
              ) : (
                <OfficialStampSeal schoolName={config.schoolName} color={config.accentColor || '#dc2626'} />
              )}
            </div>
          )}

          {/* Signatory 2: Principal / Bursar */}
          <div className="text-center space-y-1 z-10">
            <div className="h-10 flex items-end justify-center">
              {config.signature2Url ? (
                <img src={config.signature2Url} alt="Principal Sign" className="h-9 max-w-[120px] object-contain -mb-1" />
              ) : (
                <span className="font-serif italic text-xs text-slate-400 block select-none">Principal Sign</span>
              )}
            </div>
            <div className="w-36 border-b border-slate-400 pb-1 font-bold text-slate-800">
              {config.signatory2}
            </div>
            <span className="text-[10px] text-slate-400 block">Institution Seal &bull; Registrar</span>
          </div>

        </div>

        {/* Computer Generated Footer Note */}
        <div className="pt-2 border-t border-slate-100 text-center text-[10px] text-slate-400">
          {config.footerNote}
        </div>

      </div>
    )
  }

  return (
    <div className="w-full pb-16 space-y-6 animate-in fade-in duration-300">
      
      {/* ── TOP HEADER & ACTIONS ── */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-black text-[#0f766e] dark:text-teal-400 uppercase tracking-wider">
            <Sliders className="w-4 h-4" />
            <span>Fees Collection &bull; Invoice Customization</span>
          </div>
          <h1 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white mt-1">
            Invoice Design &amp; Receipt Templates
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Choose from 4 professional templates, upload institute logo &amp; signatures, select custom brand colors, and configure printed receipts.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={handleReset}
            className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          
          <button
            type="button"
            onClick={handlePrint}
            className="px-4 py-2 rounded-xl border border-[#0f766e] text-[#0f766e] dark:text-teal-300 bg-teal-50/50 dark:bg-teal-950/40 hover:bg-teal-100/60 text-xs font-black flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>Print Sample</span>
          </button>

          <button
            type="button"
            onClick={handleSaveConfig}
            className="px-5 py-2.5 rounded-xl bg-[#0f766e] hover:bg-teal-700 text-white text-xs font-black flex items-center gap-2 shadow-md transition-all active:scale-[0.99] cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save Settings</span>
          </button>
        </div>
      </div>

      {/* ── TOP NAV TABS ── */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-700 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('TEMPLATES')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black cursor-pointer transition-all ${
            activeTab === 'TEMPLATES'
              ? 'bg-[#0f766e] text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>4 Templates Grid</span>
          <span className="px-1.5 py-0.5 rounded text-[10px] bg-white/20 text-white">
            T{config.templateId} Active
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('CUSTOMIZE')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black cursor-pointer transition-all ${
            activeTab === 'CUSTOMIZE'
              ? 'bg-[#0f766e] text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>Edit &amp; Customize</span>
          {config.logoUrl && <span className="w-2 h-2 rounded-full bg-emerald-400" />}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('PREVIEW')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black cursor-pointer transition-all ${
            activeTab === 'PREVIEW'
              ? 'bg-[#0f766e] text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Eye className="w-4 h-4" />
          <span>Live Full-Size Preview</span>
        </button>
      </div>

      {/* ===================================================================== */}
      {/* VIEW 1: 4 TEMPLATES GRID SELECTION */}
      {/* ===================================================================== */}
      {activeTab === 'TEMPLATES' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
            {[
              {
                id: 1,
                name: 'Executive Modern',
                desc: 'Bold geometric header, high-contrast slate subtotal block, dynamic accent color ribbon. Perfect for secondary schools & institutes.',
                accent: config.accentColor || '#ea580c',
                features: ['Angled Accent Banner', 'Student Meta Box', 'Double Signature Slots', 'Watermark Supported']
              },
              {
                id: 2,
                name: 'Corporate Minimalist',
                desc: 'Clean and modern layout with clean border aesthetics, clear fee head lines, discount chips, and organized student meta.',
                accent: config.accentColor || '#0f766e',
                features: ['Minimalist Border Lines', 'High Contrast Data Cells', 'Clean Ledger Look', 'Instant Print Ready']
              },
              {
                id: 3,
                name: 'Royal Academy',
                desc: 'Prestigious heritage aesthetic, deep navy banner with gold insignia, serif academic typography, and formal registrar verification.',
                accent: '#3730a3',
                features: ['Heritage Royal Style', 'Academic Crest Frame', 'Traditional Fee Heads', 'Gold Accent Ribbons']
              },
              {
                id: 4,
                name: 'Smart Digital QR',
                desc: 'Smart digital fee receipt featuring dynamic UPI QR code, barcode graphics, GSTIN tax validation, and online verification badge.',
                accent: '#059669',
                features: ['Live UPI QR Verification', 'Barcode Reference Token', 'E-Receipt Tax Layout', 'Mobile App Sync Ready']
              }
            ].map(tpl => (
              <div
                key={tpl.id}
                onClick={() => {
                  setConfig(prev => ({ ...prev, templateId: tpl.id }))
                  toast.success(`Template ${tpl.id} selected as active!`)
                }}
                className={`group bg-white dark:bg-slate-800 rounded-2xl border-2 p-4 flex flex-col justify-between transition-all duration-200 cursor-pointer shadow-xs hover:shadow-md ${
                  config.templateId === tpl.id
                    ? 'border-[#0f766e] dark:border-teal-400 ring-4 ring-teal-500/10 dark:ring-teal-400/10'
                    : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: tpl.accent }} />
                      <span>Template {tpl.id} &bull; {tpl.name}</span>
                    </span>
                    {config.templateId === tpl.id ? (
                      <span className="px-2 py-0.5 rounded-full bg-teal-50 text-[#0f766e] text-[10px] font-black border border-teal-200 flex items-center gap-1">
                        <Check className="w-3 h-3" /> Active
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-400 font-bold group-hover:text-teal-600">
                        Click to select
                      </span>
                    )}
                  </div>

                  {/* Thumbnail Scaled Document */}
                  <div className="w-full aspect-[1/1.25] rounded-xl border border-slate-200 dark:border-slate-700 bg-white p-2.5 shadow-2xs flex flex-col justify-between text-[7px] text-slate-800 overflow-hidden">
                    <div className="border-b pb-1 text-center">
                      <div className="flex items-center justify-center gap-1 mb-0.5">
                        {config.logoUrl ? (
                          <img src={config.logoUrl} alt="Logo" className="w-4 h-4 object-contain" />
                        ) : (
                          <div className="w-3.5 h-3.5 rounded text-white flex items-center justify-center text-[5px]" style={{ backgroundColor: config.accentColor }}>★</div>
                        )}
                        <strong className="text-[8px] truncate max-w-[130px]" style={{ color: config.accentColor }}>{config.schoolName}</strong>
                      </div>
                      <span className="text-[6px] text-slate-400 uppercase font-bold tracking-wider block">{config.receiptTitle}</span>
                    </div>

                    <div className="my-1 p-1 rounded bg-slate-50 border flex justify-between text-[5.5px]">
                      <div>Student: <strong>{SAMPLE_STUDENT.name}</strong></div>
                      <div>Roll: <strong>{SAMPLE_STUDENT.rollNo}</strong></div>
                      <div>Rec: <strong>{SAMPLE_STUDENT.receiptNo}</strong></div>
                    </div>

                    <div className="flex-1 border rounded flex flex-col overflow-hidden text-[6px]">
                      <div className="text-white font-bold p-0.5 flex justify-between" style={{ backgroundColor: config.accentColor }}>
                        <span>Fee Item</span>
                        <span>Net</span>
                      </div>
                      <div className="p-1 space-y-0.5 text-slate-600">
                        <div className="flex justify-between"><span>Tuition Fee</span><span>₹5,500</span></div>
                        <div className="flex justify-between"><span>Transport Fee</span><span>₹2,500</span></div>
                        <div className="flex justify-between"><span>Practical Fee</span><span>₹1,200</span></div>
                      </div>
                      <div className="mt-auto border-t p-0.5 flex justify-between font-black text-[6.5px]" style={{ color: config.accentColor }}>
                        <span>TOTAL:</span>
                        <span>₹{totalNet.toLocaleString('en-IN')}/-</span>
                      </div>
                    </div>

                    <div className="mt-1 flex justify-between items-center text-[5px] text-slate-400 border-t pt-1">
                      <span>{config.signatory1}</span>
                      <span className="text-[6px] text-red-500 font-bold">★ SEAL</span>
                      <span>{config.signatory2}</span>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    {tpl.desc}
                  </p>

                  <div className="space-y-1">
                    {tpl.features.map((f, i) => (
                      <div key={i} className="flex items-center gap-1.5 text-[10px] text-slate-600 dark:text-slate-300">
                        <CheckCircle2 className="w-3 h-3 text-[#0f766e]" />
                        <span>{f}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-700 flex gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      setConfig(prev => ({ ...prev, templateId: tpl.id }))
                      setActiveTab('CUSTOMIZE')
                    }}
                    className="flex-1 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Sliders className="w-3 h-3" />
                    <span>Customize</span>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      setConfig(prev => ({ ...prev, templateId: tpl.id }))
                      setActiveTab('PREVIEW')
                    }}
                    className="py-1.5 px-3 rounded-lg bg-teal-50 dark:bg-teal-950 text-[#0f766e] dark:text-teal-300 hover:bg-teal-100 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Eye className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* VIEW 2: EDIT & CUSTOMIZE WITH FULL-FIDELITY LIVE PREVIEW */}
      {/* ===================================================================== */}
      {activeTab === 'CUSTOMIZE' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          
          {/* LEFT 6 COLS: FORM CONTROLS */}
          <div className="xl:col-span-6 space-y-6">

            {/* Template Switcher Bar */}
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-black text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-[#0f766e]" />
                <span>Currently Customizing:</span>
              </span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {[
                  { id: 1, name: 'Executive Modern' },
                  { id: 2, name: 'Minimalist' },
                  { id: 3, name: 'Royal Academy' },
                  { id: 4, name: 'Smart Digital QR' },
                ].map(t => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setConfig(prev => ({ ...prev, templateId: t.id }))}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer transition-all ${
                      config.templateId === t.id
                        ? 'bg-[#0f766e] text-white shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                    }`}
                  >
                    Template {t.id} ({t.name})
                  </button>
                ))}
              </div>
            </div>
            
            {/* 1. School Information & Logo Card */}
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 shadow-xs space-y-4">
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-100 dark:border-slate-700 pb-2">
                <School className="w-4 h-4 text-[#0f766e]" />
                <span>1. Institute Header, Branding &amp; Logo</span>
              </h3>

              {/* Logo Upload Card */}
              <div className="p-4 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-900/40 space-y-2">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {config.logoUrl ? (
                      <div className="w-16 h-16 rounded-xl border border-slate-200 bg-white p-1.5 flex items-center justify-center shrink-0 shadow-xs">
                        <img src={config.logoUrl} alt="Logo" className="w-full h-full object-contain" />
                      </div>
                    ) : (
                      <div className="w-16 h-16 rounded-xl border border-dashed border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 flex flex-col items-center justify-center text-slate-400 shrink-0">
                        <School className="w-7 h-7 text-slate-400" />
                      </div>
                    )}
                    <div>
                      <h4 className="text-xs font-black text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                        <span>Institute Official Crest / Logo</span>
                        {config.logoUrl && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                      </h4>
                      <p className="text-[11px] text-slate-400">
                        {config.logoUrl ? 'Active logo applied to all template headers' : 'Upload school crest / logo (PNG, JPG, SVG up to 3MB)'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="px-3.5 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{config.logoUrl ? 'Change Logo' : 'Upload Logo'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={e => handleFileUpload(e, 'logoUrl')}
                      />
                    </label>

                    {config.logoUrl && (
                      <button
                        type="button"
                        onClick={() => setConfig(prev => ({ ...prev, logoUrl: '' }))}
                        className="px-3 py-1.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-bold cursor-pointer transition-colors"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div className="md:col-span-2 space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
                    Institute / School Legal Name *
                  </label>
                  <input
                    type="text"
                    value={config.schoolName}
                    onChange={e => setConfig(prev => ({ ...prev, schoolName: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-teal-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
                    Tagline / Motto
                  </label>
                  <input
                    type="text"
                    value={config.tagline}
                    onChange={e => setConfig(prev => ({ ...prev, tagline: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-teal-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
                    Board Affiliation &amp; Code
                  </label>
                  <input
                    type="text"
                    value={config.affiliation}
                    onChange={e => setConfig(prev => ({ ...prev, affiliation: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white outline-none focus:border-teal-500"
                  />
                </div>

                <div className="md:col-span-2 space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
                    Complete Address Line
                  </label>
                  <input
                    type="text"
                    value={config.address}
                    onChange={e => setConfig(prev => ({ ...prev, address: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-teal-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
                    Phone Numbers
                  </label>
                  <input
                    type="text"
                    value={config.phone}
                    onChange={e => setConfig(prev => ({ ...prev, phone: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-teal-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
                    Accounts Email &amp; Web
                  </label>
                  <input
                    type="text"
                    value={config.email}
                    onChange={e => setConfig(prev => ({ ...prev, email: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-teal-500"
                  />
                </div>
              </div>
            </div>

            {/* 2. Receipt Layout, Custom Color & Brand Settings */}
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 shadow-xs space-y-4">
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2 border-b border-slate-100 dark:border-slate-700 pb-2">
                <Palette className="w-4 h-4 text-[#0f766e]" />
                <span>2. Receipt Branding, Custom Colors &amp; Format</span>
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
                    Receipt Heading / Title
                  </label>
                  <input
                    type="text"
                    value={config.receiptTitle}
                    onChange={e => setConfig(prev => ({ ...prev, receiptTitle: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-teal-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
                    Receipt Prefix
                  </label>
                  <input
                    type="text"
                    value={config.receiptPrefix}
                    onChange={e => setConfig(prev => ({ ...prev, receiptPrefix: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-teal-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
                    Academic Session
                  </label>
                  <input
                    type="text"
                    value={config.session}
                    onChange={e => setConfig(prev => ({ ...prev, session: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-teal-500"
                  />
                </div>

                {/* Color Palette Selector + Custom Color Picker */}
                <div className="md:col-span-3 space-y-2 pt-1 border-t border-slate-100 dark:border-slate-700">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
                      Primary Accent Color &amp; Custom Brand Color
                    </label>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono font-bold text-slate-500">{config.accentColor}</span>
                      <span className="w-4 h-4 rounded border shadow-2xs" style={{ backgroundColor: config.accentColor }} />
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    {COLOR_OPTIONS.map(c => (
                      <button
                        key={c.value}
                        type="button"
                        onClick={() => setConfig(prev => ({ ...prev, accentColor: c.value }))}
                        className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-black cursor-pointer transition-all ${
                          config.accentColor.toLowerCase() === c.value.toLowerCase()
                            ? 'border-slate-900 dark:border-white shadow-xs scale-105 ring-2 ring-teal-500/20'
                            : 'border-slate-200 dark:border-slate-700 hover:border-slate-400'
                        }`}
                      >
                        <span className="w-3.5 h-3.5 rounded-full shadow-2xs" style={{ backgroundColor: c.value }} />
                        <span className="text-slate-800 dark:text-slate-200">{c.label}</span>
                      </button>
                    ))}

                    {/* Custom Color Input & Color Picker */}
                    <div className="flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-700">
                      <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:border-teal-500 cursor-pointer shadow-2xs text-xs font-bold">
                        <input
                          type="color"
                          value={config.accentColor.startsWith('#') && config.accentColor.length === 7 ? config.accentColor : '#0f766e'}
                          onChange={e => setConfig(prev => ({ ...prev, accentColor: e.target.value }))}
                          className="w-5 h-5 rounded cursor-pointer border-0 p-0 bg-transparent"
                        />
                        <span className="text-slate-700 dark:text-slate-200">Custom Color</span>
                      </label>

                      <input
                        type="text"
                        value={config.accentColor}
                        onChange={e => setConfig(prev => ({ ...prev, accentColor: e.target.value }))}
                        placeholder="#0f766e"
                        className="w-24 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-mono font-bold text-slate-800 dark:text-white outline-none focus:border-teal-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Toggles */}
                <div className="md:col-span-3 grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                  <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.watermarkEnabled}
                      onChange={e => setConfig(prev => ({ ...prev, watermarkEnabled: e.target.checked }))}
                      className="w-4 h-4 text-teal-600 rounded"
                    />
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      Watermark ({config.watermarkText})
                    </div>
                  </label>

                  <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.showQrCode}
                      onChange={e => setConfig(prev => ({ ...prev, showQrCode: e.target.checked }))}
                      className="w-4 h-4 text-teal-600 rounded"
                    />
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      Include UPI QR Code
                    </div>
                  </label>

                  <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.showBarcode}
                      onChange={e => setConfig(prev => ({ ...prev, showBarcode: e.target.checked }))}
                      className="w-4 h-4 text-teal-600 rounded"
                    />
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      Include Barcode Ref
                    </div>
                  </label>
                </div>
              </div>
            </div>

            {/* 3. Signatures, Stamp & Signed Receipt Settings */}
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-2">
                <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Stamp className="w-4 h-4 text-[#0f766e]" />
                  <span>3. Signed Receipt: Signatures &amp; Official Rubber Stamp</span>
                </h3>
                <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={config.showStamp}
                    onChange={e => setConfig(prev => ({ ...prev, showStamp: e.target.checked }))}
                    className="w-4 h-4 text-teal-600 rounded"
                  />
                  <span>Show Official Stamp on Receipt</span>
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Signatory 1 (Cashier / Desk) */}
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 space-y-2.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
                    Left Signatory (Cashier)
                  </label>
                  <input
                    type="text"
                    value={config.signatory1}
                    onChange={e => setConfig(prev => ({ ...prev, signatory1: e.target.value }))}
                    className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-teal-500"
                  />
                  
                  {/* Signature 1 Upload */}
                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200 dark:border-slate-700">
                    <div className="flex items-center gap-2">
                      {config.signature1Url ? (
                        <img src={config.signature1Url} alt="Signature 1" className="h-8 max-w-[80px] object-contain border rounded bg-white p-0.5" />
                      ) : (
                        <span className="text-[11px] text-slate-400 italic">No signature file</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <label className="px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-950 text-[#0f766e] dark:text-teal-300 border border-teal-200 dark:border-teal-800 text-[11px] font-bold cursor-pointer hover:bg-teal-100">
                        <span>{config.signature1Url ? 'Replace' : 'Upload'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={e => handleFileUpload(e, 'signature1Url')}
                        />
                      </label>
                      {config.signature1Url && (
                        <button
                          type="button"
                          onClick={() => setConfig(prev => ({ ...prev, signature1Url: '' }))}
                          className="p-1 text-rose-500 hover:text-rose-700"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Center: Official Stamp / Seal */}
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 space-y-2.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
                    Institution Rubber Stamp
                  </label>
                  <div className="text-[11px] text-slate-400">
                    Overlaps receipt verification section
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200 dark:border-slate-700">
                    <div className="flex items-center gap-2">
                      {config.stampUrl ? (
                        <img src={config.stampUrl} alt="Stamp" className="w-8 h-8 object-contain border rounded-full bg-white p-0.5" />
                      ) : (
                        <span className="text-[11px] text-teal-600 font-bold">Auto Setu Seal</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <label className="px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-950 text-[#0f766e] dark:text-teal-300 border border-teal-200 dark:border-teal-800 text-[11px] font-bold cursor-pointer hover:bg-teal-100">
                        <span>{config.stampUrl ? 'Replace' : 'Upload Stamp'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={e => handleFileUpload(e, 'stampUrl')}
                        />
                      </label>
                      {config.stampUrl && (
                        <button
                          type="button"
                          onClick={() => setConfig(prev => ({ ...prev, stampUrl: '' }))}
                          className="p-1 text-rose-500 hover:text-rose-700"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Signatory 2 (Principal / Bursar) */}
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 space-y-2.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
                    Right Signatory (Principal)
                  </label>
                  <input
                    type="text"
                    value={config.signatory2}
                    onChange={e => setConfig(prev => ({ ...prev, signatory2: e.target.value }))}
                    className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-teal-500"
                  />
                  
                  {/* Signature 2 Upload */}
                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200 dark:border-slate-700">
                    <div className="flex items-center gap-2">
                      {config.signature2Url ? (
                        <img src={config.signature2Url} alt="Signature 2" className="h-8 max-w-[80px] object-contain border rounded bg-white p-0.5" />
                      ) : (
                        <span className="text-[11px] text-slate-400 italic">No signature file</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <label className="px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-950 text-[#0f766e] dark:text-teal-300 border border-teal-200 dark:border-teal-800 text-[11px] font-bold cursor-pointer hover:bg-teal-100">
                        <span>{config.signature2Url ? 'Replace' : 'Upload'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={e => handleFileUpload(e, 'signature2Url')}
                        />
                      </label>
                      {config.signature2Url && (
                        <button
                          type="button"
                          onClick={() => setConfig(prev => ({ ...prev, signature2Url: '' }))}
                          className="p-1 text-rose-500 hover:text-rose-700"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="md:col-span-3 space-y-1 pt-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
                    Terms &amp; Instructions (Printed at bottom)
                  </label>
                  <textarea
                    rows={3}
                    value={config.termsAndConditions}
                    onChange={e => setConfig(prev => ({ ...prev, termsAndConditions: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-teal-500"
                  />
                </div>

                <div className="md:col-span-3 space-y-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
                    Computer Generated Disclaimer Note
                  </label>
                  <input
                    type="text"
                    value={config.footerNote}
                    onChange={e => setConfig(prev => ({ ...prev, footerNote: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-teal-500"
                  />
                </div>
              </div>
            </div>

          </div>

          {/* RIGHT 6 COLS: LIVE FULL-FIDELITY PREVIEW & QUICK ACTIONS */}
          <div className="xl:col-span-6 space-y-3 sticky top-4">
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-xs space-y-3">
              
              {/* Header with Template Selector & Zoom */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-700 pb-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5 text-[#0f766e]" /> Live Preview
                  </span>
                  <span className="px-2 py-0.5 rounded bg-teal-50 dark:bg-teal-950 text-[#0f766e] dark:text-teal-300 text-[10px] font-black border border-teal-200">
                    Template {config.templateId}
                  </span>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {/* Template Switcher Pills */}
                  <div className="flex items-center gap-0.5 bg-slate-100 dark:bg-slate-700/60 p-0.5 rounded-lg text-[10px] font-bold">
                    {[
                      { id: 1, label: 'T1' },
                      { id: 2, label: 'T2' },
                      { id: 3, label: 'T3' },
                      { id: 4, label: 'T4' },
                    ].map(t => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setConfig(prev => ({ ...prev, templateId: t.id }))}
                        className={`px-2 py-0.5 rounded cursor-pointer transition-all ${
                          config.templateId === t.id
                            ? 'bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-300 font-black shadow-2xs'
                            : 'text-slate-500 hover:text-slate-900'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  {/* Zoom Controls */}
                  <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-700/60 p-0.5 rounded-lg text-[11px] font-mono">
                    <button
                      type="button"
                      onClick={() => setPreviewZoom(prev => Math.max(50, prev - 10))}
                      className="px-1.5 py-0.5 rounded hover:bg-white text-slate-600 font-bold cursor-pointer"
                      title="Zoom Out"
                    >
                      -
                    </button>
                    <span className="font-bold text-[10px] px-1 text-slate-700 dark:text-slate-200">{previewZoom}%</span>
                    <button
                      type="button"
                      onClick={() => setPreviewZoom(prev => Math.min(120, prev + 10))}
                      className="px-1.5 py-0.5 rounded hover:bg-white text-slate-600 font-bold cursor-pointer"
                      title="Zoom In"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewZoom(78)}
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer ${previewZoom === 78 ? 'bg-white shadow-2xs text-teal-700' : 'text-slate-500'}`}
                      title="Fit full receipt on screen"
                    >
                      Fit Page
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewZoom(100)}
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer ${previewZoom === 100 ? 'bg-white shadow-2xs text-teal-700' : 'text-slate-500'}`}
                    >
                      100%
                    </button>
                  </div>
                </div>
              </div>

              {/* Full-Fidelity Scaled Live Preview Canvas */}
              <div className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-900/80 p-3 sm:p-5 overflow-auto shadow-inner max-h-[calc(100vh-140px)] flex justify-center">
                <div
                  style={{
                    transform: `scale(${previewZoom / 100})`,
                    transformOrigin: 'top center',
                    width: '620px',
                    marginBottom: `${Math.min(0, (previewZoom - 100) * 8.5)}px`
                  }}
                  className="bg-white text-slate-900 rounded-2xl shadow-xl border border-slate-200 p-6 sm:p-8 relative select-none shrink-0 transition-transform duration-150"
                >
                  {/* Watermark overlay */}
                  {config.watermarkEnabled && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0 opacity-[0.04] select-none rotate-[-30deg]">
                      <span className="text-[100px] font-black uppercase tracking-widest text-slate-900">
                        {config.watermarkText}
                      </span>
                    </div>
                  )}

                  {/* Render the full authentic template */}
                  {renderReceiptTemplate(config.templateId, false)}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleSaveConfig}
                  className="flex-1 py-2.5 rounded-xl bg-[#0f766e] hover:bg-teal-700 text-white font-black text-xs flex items-center justify-center gap-2 shadow-md cursor-pointer transition-all"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Configuration</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Sample</span>
                </button>
              </div>
            </div>
          </div>

        </div>
      )}

      {/* ===================================================================== */}
      {/* VIEW 3: FULL-SIZE PRINTABLE INVOICE PREVIEW */}
      {/* ===================================================================== */}
      {activeTab === 'PREVIEW' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-slate-100 dark:bg-slate-800/80 p-3 rounded-xl">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
              Showing active print preview for: <strong>Template {config.templateId}</strong>
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrint}
                className="px-4 py-1.5 rounded-lg bg-[#0f766e] hover:bg-teal-700 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Invoice</span>
              </button>
            </div>
          </div>

          {/* Printable Invoice Container */}
          <div
            ref={printRef}
            id="printable-invoice"
            className="w-full max-w-4xl mx-auto bg-white text-slate-900 rounded-3xl shadow-xl border border-slate-200 p-8 sm:p-12 relative overflow-hidden font-sans"
          >
            {/* Watermark overlay */}
            {config.watermarkEnabled && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0 opacity-[0.04] select-none rotate-[-30deg]">
                <span className="text-[130px] font-black uppercase tracking-widest text-slate-900">
                  {config.watermarkText}
                </span>
              </div>
            )}

            {renderReceiptTemplate(config.templateId, false)}
          </div>
        </div>
      )}

    </div>
  )
}
