'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  FileText, Check, Printer, Sparkles, Eye, ArrowLeft,
  CheckCircle2, Info, Building2, ShieldCheck, Palette,
  Sliders, RotateCcw, Save, CheckSquare, Square, Settings,
  Type, HelpCircle, Phone, Mail, Award, X, AlignLeft, AlignCenter
} from 'lucide-react'
import PayrollSlipTemplate, {
  PayrollSlipData,
  PayrollSlipCustomization
} from '@/components/payroll/PayrollSlipTemplate'

// Default sample employee data for live interactive preview
const SAMPLE_PREVIEW_DATA: PayrollSlipData = {
  schoolName: 'COSMOPOLITAN INSTITUTE OF ACADEMICS',
  schoolAddress: 'Campus Avenue, Sector 14, Educational Enclave, New Delhi - 110001',
  schoolAffiliation: 'Affiliated to CBSE Board • Affiliation No. 1930482 • Code: DEL-8812',
  schoolPhone: '+91 98765 43210',
  schoolEmail: 'accounts@cosmopolitan.edu.in',
  monthYear: '2026-11',
  employeeName: 'Dr. Sarah Mukherjee',
  employeeId: 'EMP-TCH-0142',
  designation: 'Senior Faculty - Mathematics & Physics',
  department: 'Senior Secondary Science Wing',
  userType: 'Teacher',
  joiningDate: '12 Aug 2021',
  bankName: 'HDFC Bank Ltd',
  accountNo: '•••• •••• 9284',
  ifscCode: 'HDFC0001429',
  panNo: 'ABCDE1234F',
  uanNo: '100928374651',
  totalDays: 30,
  presentDays: 28,
  paidLeave: 2,
  absentDays: 0,
  paidDays: 30,
  basicSalary: 32000,
  hra: 6400,
  da: 3200,
  allowances: 3400,
  grossSalary: 45000,
  leaveDeduction: 0,
  pfDeduction: 1800,
  taxDeduction: 1200,
  totalDeductions: 3000,
  netSalary: 42000,
  status: 'Paid',
  paymentDate: '27 Nov 2026',
  paymentMethod: 'Direct Bank NEFT / RTGS',
  transactionId: 'TXN-PAY-202611-9841'
}

// 8 curated color presets
const COLOR_PRESETS = [
  { name: 'Teal & Mint', primary: '#0d9488', accent: '#14b8a6', bgBadge: 'bg-teal-500' },
  { name: 'Royal Navy', primary: '#1e3a8a', accent: '#3b82f6', bgBadge: 'bg-blue-800' },
  { name: 'Corporate Indigo', primary: '#4338ca', accent: '#6366f1', bgBadge: 'bg-indigo-700' },
  { name: 'Imperial Purple', primary: '#6b21a8', accent: '#a855f7', bgBadge: 'bg-purple-700' },
  { name: 'Emerald Forest', primary: '#059669', accent: '#10b981', bgBadge: 'bg-emerald-600' },
  { name: 'Crimson Rose', primary: '#881337', accent: '#f43f5e', bgBadge: 'bg-rose-900' },
  { name: 'Executive Slate', primary: '#1e293b', accent: '#64748b', bgBadge: 'bg-slate-800' },
  { name: 'Amber Gold', primary: '#b45309', accent: '#f59e0b', bgBadge: 'bg-amber-600' },
]

interface TemplateOption {
  id: number
  name: string
  tag: string
  colorTheme: string
  accentBadge: string
  description: string
  keyFeatures: string[]
}

const TEMPLATE_OPTIONS: TemplateOption[] = [
  {
    id: 1,
    name: 'Modern Corporate',
    tag: 'Recommended • Most Popular',
    colorTheme: 'from-teal-600 to-emerald-700',
    accentBadge: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/40 dark:text-teal-300 dark:border-teal-800',
    description: 'Crisp contemporary layout featuring clean header accents, badge indicators, structured earnings & deductions columns, and net disbursement block.',
    keyFeatures: ['Dual earnings & deductions breakdown', 'Employee profile grid with attendance stats', 'Disbursement transaction block', 'Standard dual authorization signatures']
  },
  {
    id: 2,
    name: 'Classic Navy Crest',
    tag: 'Formal Institutional',
    colorTheme: 'from-blue-900 to-indigo-950',
    accentBadge: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800',
    description: 'Authoritative traditional institutional format with crest emblem, gold sub-borders, double box frames, and legal seal placeholder.',
    keyFeatures: ['Institutional seal & crest emblem', 'Formal tabular grid with shaded subtotals', 'Official university/board alignment', 'Legal clearance & stamp placeholder']
  },
  {
    id: 3,
    name: 'Executive Minimalist',
    tag: 'Tech & Audit Ready',
    colorTheme: 'from-slate-800 to-zinc-950',
    accentBadge: 'bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700',
    description: 'Contemporary high-density slip designed for tech-forward institutions, featuring scannable QR verification code, barcode, and audit trail metadata.',
    keyFeatures: ['Scannable QR & Barcode verification', 'Compact high-information density', 'Monospace financial audit formatting', 'Streamlined paper-saving print profile']
  },
  {
    id: 4,
    name: 'Dual-Tone Voucher',
    tag: 'Executive Elegance',
    colorTheme: 'from-rose-900 to-amber-900',
    accentBadge: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800',
    description: 'Premium dual-tone design with royal border ribbon, full currency amount spelled out in words, bank account details, and executive signatures.',
    keyFeatures: ['Total net salary spelled out in words', 'Prominent disbursement voucher banner', 'Comprehensive banking & tax registry', 'Accountant & Principal dual authorization']
  }
]

const DEFAULT_CUSTOMIZATION: PayrollSlipCustomization = {
  primaryColor: '#0d9488',
  secondaryColor: '#1e293b',
  accentColor: '#14b8a6',
  slipTitle: 'Monthly Salary Slip',
  schoolName: 'COSMOPOLITAN INSTITUTE OF ACADEMICS',
  schoolAddress: 'Campus Avenue, Sector 14, Educational Enclave, New Delhi - 110001',
  schoolAffiliation: 'Affiliated to CBSE Board • Affiliation No. 1930482 • Code: DEL-8812',
  schoolPhone: '+91 98765 43210',
  schoolEmail: 'accounts@cosmopolitan.edu.in',
  leftSignLabel: 'Authorized Signatory / Principal',
  rightSignLabel: 'Employee Signature / Acknowledgement',
  footerNote: 'This is a computer-generated salary slip and requires no physical signature.',
  showAttendance: true,
  showBankDetails: true,
  showTaxDetails: true,
  showQrCode: true,
  showAmountInWords: true,
  showWatermark: false,
  watermarkText: 'CONFIDENTIAL',
  schoolNameSize: 18,
  addressSize: 11,
  bodySize: 12,
  slipTitleSize: 10,
  netSalarySize: 24,
  headerAlignment: 'left'
}

export default function PayrollSlipDesignPage() {
  const [selectedTemplate, setSelectedTemplate] = useState<number>(1)
  const [customization, setCustomization] = useState<PayrollSlipCustomization>(DEFAULT_CUSTOMIZATION)
  const [isSaved, setIsSaved] = useState<boolean>(false)
  const [previewFullModal, setPreviewFullModal] = useState<number | null>(null)
  const [isCustomizerOpen, setIsCustomizerOpen] = useState<boolean>(false)

  // Load saved preference from localStorage
  useEffect(() => {
    try {
      const savedTpl = localStorage.getItem('payroll_slip_design')
      if (savedTpl) {
        const parsed = parseInt(savedTpl, 10)
        if (parsed >= 1 && parsed <= 4) {
          setSelectedTemplate(parsed)
        }
      }

      const savedCust = localStorage.getItem('payroll_slip_customization')
      if (savedCust) {
        const parsedCust = JSON.parse(savedCust)
        setCustomization(prev => ({ ...prev, ...parsedCust }))
      }
    } catch {
      // Ignore localStorage errors
    }
  }, [])

  const handleSelectTemplate = (id: number) => {
    setSelectedTemplate(id)
    try {
      localStorage.setItem('payroll_slip_design', id.toString())
      setIsSaved(true)
      setTimeout(() => setIsSaved(false), 2500)
    } catch {
      // Ignore
    }
  }

  const handleSaveCustomization = () => {
    try {
      localStorage.setItem('payroll_slip_design', selectedTemplate.toString())
      localStorage.setItem('payroll_slip_customization', JSON.stringify(customization))
      setIsSaved(true)
      setTimeout(() => setIsSaved(false), 3000)
    } catch {
      // Ignore
    }
  }

  const handleResetDefaults = () => {
    setCustomization(DEFAULT_CUSTOMIZATION)
    try {
      localStorage.removeItem('payroll_slip_customization')
      setIsSaved(true)
      setTimeout(() => setIsSaved(false), 2500)
    } catch {
      // Ignore
    }
  }

  const handleApplyPreset = (preset: typeof COLOR_PRESETS[0]) => {
    setCustomization(prev => ({
      ...prev,
      primaryColor: preset.primary,
      accentColor: preset.accent
    }))
  }

  const handlePrintPreview = () => {
    window.print()
  }

  return (
    <div className="flex flex-col gap-6 w-full pb-16 animate-in fade-in duration-300">
      
      {/* ── Print-specific global styling ── */}
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #printable-slip-preview, #printable-slip-preview * {
            visibility: visible !important;
          }
          #printable-slip-preview {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 24px !important;
            background: #ffffff !important;
          }
        }
      `}</style>

      {/* ── Hidden Dedicated Print Container ── */}
      <div id="printable-slip-preview" className="hidden print:block">
        <PayrollSlipTemplate 
          templateId={selectedTemplate} 
          data={SAMPLE_PREVIEW_DATA} 
          customization={customization}
        />
      </div>

      {/* ── Header Bar ── */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
            <Link href="/institute/payroll" className="hover:text-teal-600 transition-colors flex items-center gap-1">
              <ArrowLeft className="w-3.5 h-3.5" />
              Payroll Management
            </Link>
            <span>/</span>
            <span className="text-teal-600 dark:text-teal-400 font-bold">Salary Slip Design</span>
          </div>
          <h1 className="text-xl md:text-2xl font-black text-slate-800 dark:text-slate-100 flex items-center gap-2.5">
            <FileText className="w-6 h-6 text-teal-600" />
            Payroll Slip Design &amp; Customizer
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Select your preferred template and customize colors, text sizes (institute name, address, tables), titles, visibility toggles, and signatures.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {isSaved && (
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-3 py-1.5 rounded-xl flex items-center gap-1.5 animate-in fade-in">
              <Check className="w-4 h-4 text-emerald-600" />
              Settings &amp; Template Saved!
            </span>
          )}

          <button
            type="button"
            onClick={() => setIsCustomizerOpen(prev => !prev)}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 shadow-xs cursor-pointer ${
              isCustomizerOpen
                ? 'bg-teal-600 text-white'
                : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50'
            }`}
          >
            <Palette className="w-4 h-4 text-teal-500" />
            <span>{isCustomizerOpen ? 'Hide Customizer' : 'Edit Colors & Sizes'}</span>
          </button>

          <button
            type="button"
            onClick={handlePrintPreview}
            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-700 transition-all flex items-center gap-2 shadow-xs cursor-pointer"
            title="Test Print Selected Template"
          >
            <Printer className="w-4 h-4 text-teal-600" />
            <span>Test Print</span>
          </button>

          <button
            type="button"
            onClick={handleSaveCustomization}
            className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition-all flex items-center gap-2 shadow-sm cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save All Changes</span>
          </button>
        </div>
      </div>

      {/* ── COLLAPSIBLE REAL-TIME CUSTOMIZATION PANEL ── */}
      {isCustomizerOpen && (
        <div className="bg-white dark:bg-slate-800 border-2 border-teal-500/30 rounded-3xl p-6 shadow-xl space-y-6 animate-in slide-in-from-top-4 duration-300">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400 flex items-center justify-center">
                <Sliders className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-black text-slate-900 dark:text-white">
                  Live Template Customizer
                </h2>
                <p className="text-xs text-slate-500">
                  Tweak colors, text sizes, titles, and layout toggles. Previews update in real time.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetDefaults}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-700 text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Defaults</span>
              </button>
              <button
                type="button"
                onClick={() => setIsCustomizerOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 1. Color Palette & Custom Pickers */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                <Palette className="w-4 h-4 text-teal-600" />
                <span>1. Color Theme &amp; Accents</span>
              </label>
              <span className="text-[11px] text-slate-400">Click any preset or pick custom hex colors</span>
            </div>

            {/* Presets row */}
            <div className="flex flex-wrap items-center gap-2">
              {COLOR_PRESETS.map((preset, idx) => {
                const isActive = customization.primaryColor === preset.primary
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleApplyPreset(preset)}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                      isActive
                        ? 'border-teal-500 ring-2 ring-teal-500/20 shadow-xs scale-105'
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <span className={`w-3.5 h-3.5 rounded-full ${preset.bgBadge} shadow-xs`} />
                    <span className="text-slate-700 dark:text-slate-200">{preset.name}</span>
                  </button>
                )
              })}
            </div>

            {/* Custom Color Pickers */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-2">
              <div className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40">
                <input
                  type="color"
                  value={customization.primaryColor || '#0d9488'}
                  onChange={(e) => setCustomization(prev => ({ ...prev, primaryColor: e.target.value }))}
                  className="w-9 h-9 rounded-lg border-0 cursor-pointer p-0 bg-transparent"
                />
                <div className="flex-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Primary Theme Color</span>
                  <input
                    type="text"
                    value={customization.primaryColor || '#0d9488'}
                    onChange={(e) => setCustomization(prev => ({ ...prev, primaryColor: e.target.value }))}
                    className="w-full text-xs font-mono font-bold text-slate-800 dark:text-slate-200 bg-transparent border-0 p-0 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40">
                <input
                  type="color"
                  value={customization.accentColor || '#14b8a6'}
                  onChange={(e) => setCustomization(prev => ({ ...prev, accentColor: e.target.value }))}
                  className="w-9 h-9 rounded-lg border-0 cursor-pointer p-0 bg-transparent"
                />
                <div className="flex-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Accent Highlight Color</span>
                  <input
                    type="text"
                    value={customization.accentColor || '#14b8a6'}
                    onChange={(e) => setCustomization(prev => ({ ...prev, accentColor: e.target.value }))}
                    className="w-full text-xs font-mono font-bold text-slate-800 dark:text-slate-200 bg-transparent border-0 p-0 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40">
                <div className="flex-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Slip Title Banner</span>
                  <input
                    type="text"
                    value={customization.slipTitle || ''}
                    placeholder="Monthly Salary Slip"
                    onChange={(e) => setCustomization(prev => ({ ...prev, slipTitle: e.target.value }))}
                    className="w-full text-xs font-bold text-slate-800 dark:text-slate-200 bg-transparent border-0 p-0 focus:outline-hidden"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 2. Institution Header & Credentials */}
          <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-700">
            <label className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-teal-600" />
              <span>2. Institute Information &amp; Header</span>
            </label>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">School / Institute Name</span>
                <input
                  type="text"
                  value={customization.schoolName || ''}
                  placeholder="COSMOPOLITAN INSTITUTE OF ACADEMICS"
                  onChange={(e) => setCustomization(prev => ({ ...prev, schoolName: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-teal-500"
                />
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Affiliation / Tagline</span>
                <input
                  type="text"
                  value={customization.schoolAffiliation || ''}
                  placeholder="Affiliated to CBSE Board • Affiliation No. 1930482"
                  onChange={(e) => setCustomization(prev => ({ ...prev, schoolAffiliation: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200 focus:outline-teal-500"
                />
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Campus Address</span>
                <input
                  type="text"
                  value={customization.schoolAddress || ''}
                  placeholder="Campus Avenue, Sector 14, Educational Enclave, City - 110001"
                  onChange={(e) => setCustomization(prev => ({ ...prev, schoolAddress: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200 focus:outline-teal-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Contact Phone Number</span>
                <input
                  type="text"
                  value={customization.schoolPhone || ''}
                  placeholder="+91 98765 43210 / 011-23456789"
                  onChange={(e) => setCustomization(prev => ({ ...prev, schoolPhone: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200 focus:outline-teal-500"
                />
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Official Accounts Email</span>
                <input
                  type="text"
                  value={customization.schoolEmail || ''}
                  placeholder="accounts@cosmopolitan.edu.in"
                  onChange={(e) => setCustomization(prev => ({ ...prev, schoolEmail: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200 focus:outline-teal-500"
                />
              </div>
            </div>
          </div>

          {/* 3. Typography & Text Sizing (Requested by User) */}
          <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-700">
            <div className="flex items-center justify-between">
              <label className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                <Type className="w-4 h-4 text-teal-600" />
                <span>3. Typography &amp; Text Sizing</span>
              </label>
              <span className="text-[11px] text-slate-400">Scale text sizes up or down to fit long school names and data perfectly</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* 1. School Name Size */}
              <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Institute Name Size</span>
                  <span className="text-xs font-mono font-bold text-teal-600 bg-teal-50 dark:bg-teal-950 px-2 py-0.5 rounded border border-teal-200 dark:border-teal-800">
                    {customization.schoolNameSize || 18}px
                  </span>
                </div>
                <input
                  type="range"
                  min={12}
                  max={28}
                  step={1}
                  value={customization.schoolNameSize || 18}
                  onChange={(e) => setCustomization(prev => ({ ...prev, schoolNameSize: Number(e.target.value) }))}
                  className="w-full accent-teal-600 cursor-pointer"
                />
                <div className="flex items-center justify-between gap-1 text-[10px]">
                  {[
                    { label: 'Sm (14)', val: 14 },
                    { label: 'Md (18)', val: 18 },
                    { label: 'Lg (22)', val: 22 },
                    { label: 'XL (26)', val: 26 },
                  ].map(p => (
                    <button
                      key={p.val}
                      type="button"
                      onClick={() => setCustomization(prev => ({ ...prev, schoolNameSize: p.val }))}
                      className={`px-1.5 py-0.5 rounded font-bold transition-all cursor-pointer ${
                        (customization.schoolNameSize || 18) === p.val
                          ? 'bg-teal-600 text-white'
                          : 'text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 2. Address & Subtitle Size */}
              <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Address &amp; Tagline</span>
                  <span className="text-xs font-mono font-bold text-teal-600 bg-teal-50 dark:bg-teal-950 px-2 py-0.5 rounded border border-teal-200 dark:border-teal-800">
                    {customization.addressSize || 11}px
                  </span>
                </div>
                <input
                  type="range"
                  min={8}
                  max={14}
                  step={1}
                  value={customization.addressSize || 11}
                  onChange={(e) => setCustomization(prev => ({ ...prev, addressSize: Number(e.target.value) }))}
                  className="w-full accent-teal-600 cursor-pointer"
                />
                <div className="flex items-center justify-between gap-1 text-[10px]">
                  {[
                    { label: 'Compact (9)', val: 9 },
                    { label: 'Standard (11)', val: 11 },
                    { label: 'Large (13)', val: 13 },
                  ].map(p => (
                    <button
                      key={p.val}
                      type="button"
                      onClick={() => setCustomization(prev => ({ ...prev, addressSize: p.val }))}
                      className={`px-2 py-0.5 rounded font-bold transition-all cursor-pointer ${
                        (customization.addressSize || 11) === p.val
                          ? 'bg-teal-600 text-white'
                          : 'text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. Table & Body Content Size */}
              <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Table &amp; Body Text</span>
                  <span className="text-xs font-mono font-bold text-teal-600 bg-teal-50 dark:bg-teal-950 px-2 py-0.5 rounded border border-teal-200 dark:border-teal-800">
                    {customization.bodySize || 12}px
                  </span>
                </div>
                <input
                  type="range"
                  min={9}
                  max={14}
                  step={1}
                  value={customization.bodySize || 12}
                  onChange={(e) => setCustomization(prev => ({ ...prev, bodySize: Number(e.target.value) }))}
                  className="w-full accent-teal-600 cursor-pointer"
                />
                <div className="flex items-center justify-between gap-1 text-[10px]">
                  {[
                    { label: 'Small (10)', val: 10 },
                    { label: 'Regular (12)', val: 12 },
                    { label: 'Spacious (13)', val: 13 },
                  ].map(p => (
                    <button
                      key={p.val}
                      type="button"
                      onClick={() => setCustomization(prev => ({ ...prev, bodySize: p.val }))}
                      className={`px-2 py-0.5 rounded font-bold transition-all cursor-pointer ${
                        (customization.bodySize || 12) === p.val
                          ? 'bg-teal-600 text-white'
                          : 'text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 4. Net Salary Amount Size */}
              <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Net Salary Amount</span>
                  <span className="text-xs font-mono font-bold text-teal-600 bg-teal-50 dark:bg-teal-950 px-2 py-0.5 rounded border border-teal-200 dark:border-teal-800">
                    {customization.netSalarySize || 24}px
                  </span>
                </div>
                <input
                  type="range"
                  min={18}
                  max={32}
                  step={1}
                  value={customization.netSalarySize || 24}
                  onChange={(e) => setCustomization(prev => ({ ...prev, netSalarySize: Number(e.target.value) }))}
                  className="w-full accent-teal-600 cursor-pointer"
                />
                <div className="flex items-center justify-between gap-1 text-[10px]">
                  {[
                    { label: 'Normal (20)', val: 20 },
                    { label: 'Large (24)', val: 24 },
                    { label: 'Jumbo (28)', val: 28 },
                  ].map(p => (
                    <button
                      key={p.val}
                      type="button"
                      onClick={() => setCustomization(prev => ({ ...prev, netSalarySize: p.val }))}
                      className={`px-2 py-0.5 rounded font-bold transition-all cursor-pointer ${
                        (customization.netSalarySize || 24) === p.val
                          ? 'bg-teal-600 text-white'
                          : 'text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Header Alignment Toggle */}
            <div className="flex items-center gap-3 pt-1">
              <span className="text-[11px] font-bold text-slate-500">Header Text Alignment:</span>
              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-900 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setCustomization(prev => ({ ...prev, headerAlignment: 'left' }))}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                    (customization.headerAlignment || 'left') === 'left'
                      ? 'bg-teal-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <AlignLeft className="w-3.5 h-3.5" />
                  <span>Left Aligned</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCustomization(prev => ({ ...prev, headerAlignment: 'center' }))}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                    customization.headerAlignment === 'center'
                      ? 'bg-teal-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <AlignCenter className="w-3.5 h-3.5" />
                  <span>Centered Header</span>
                </button>
              </div>
            </div>
          </div>

          {/* 4. Visibility Toggles & Signatures */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-slate-100 dark:border-slate-700">
            {/* Toggles */}
            <div className="space-y-3">
              <label className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                <CheckSquare className="w-4 h-4 text-teal-600" />
                <span>4. Elements Visibility</span>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={customization.showAttendance !== false}
                    onChange={(e) => setCustomization(prev => ({ ...prev, showAttendance: e.target.checked }))}
                    className="w-4 h-4 rounded text-teal-600 focus:ring-teal-500 cursor-pointer"
                  />
                  <span className="font-semibold text-slate-700 dark:text-slate-200">Attendance / Leave Row</span>
                </label>

                <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={customization.showBankDetails !== false}
                    onChange={(e) => setCustomization(prev => ({ ...prev, showBankDetails: e.target.checked }))}
                    className="w-4 h-4 rounded text-teal-600 focus:ring-teal-500 cursor-pointer"
                  />
                  <span className="font-semibold text-slate-700 dark:text-slate-200">Bank &amp; Account Details</span>
                </label>

                <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={customization.showAmountInWords !== false}
                    onChange={(e) => setCustomization(prev => ({ ...prev, showAmountInWords: e.target.checked }))}
                    className="w-4 h-4 rounded text-teal-600 focus:ring-teal-500 cursor-pointer"
                  />
                  <span className="font-semibold text-slate-700 dark:text-slate-200">Amount in Words</span>
                </label>

                <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={customization.showQrCode !== false}
                    onChange={(e) => setCustomization(prev => ({ ...prev, showQrCode: e.target.checked }))}
                    className="w-4 h-4 rounded text-teal-600 focus:ring-teal-500 cursor-pointer"
                  />
                  <span className="font-semibold text-slate-700 dark:text-slate-200">Verification QR / Barcode</span>
                </label>

                <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40 cursor-pointer sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={customization.showWatermark === true}
                    onChange={(e) => setCustomization(prev => ({ ...prev, showWatermark: e.target.checked }))}
                    className="w-4 h-4 rounded text-teal-600 focus:ring-teal-500 cursor-pointer"
                  />
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    Background Watermark ({customization.watermarkText || 'PAID'})
                  </span>
                </label>
              </div>
            </div>

            {/* Signatures & Footer Note */}
            <div className="space-y-3">
              <label className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                <Award className="w-4 h-4 text-teal-600" />
                <span>5. Signatures &amp; Footer Disclaimer</span>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Left Signature Label</span>
                  <input
                    type="text"
                    value={customization.leftSignLabel || ''}
                    placeholder="Authorized Signatory / Principal"
                    onChange={(e) => setCustomization(prev => ({ ...prev, leftSignLabel: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-teal-500"
                  />
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Right Signature Label</span>
                  <input
                    type="text"
                    value={customization.rightSignLabel || ''}
                    placeholder="Employee Signature / Acknowledgement"
                    onChange={(e) => setCustomization(prev => ({ ...prev, rightSignLabel: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-teal-500"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Bottom Footer Note</span>
                <input
                  type="text"
                  value={customization.footerNote || ''}
                  placeholder="This is a computer-generated salary slip and requires no physical signature."
                  onChange={(e) => setCustomization(prev => ({ ...prev, footerNote: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200 focus:outline-teal-500"
                />
              </div>
            </div>
          </div>

          {/* Customizer Footer Banner */}
          <div className="p-3 rounded-2xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 flex items-center justify-between gap-3">
            <span className="text-xs text-teal-800 dark:text-teal-200 font-bold flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-teal-600" />
              <span>Sliders and options update live on the templates below.</span>
            </span>
            <button
              type="button"
              onClick={handleSaveCustomization}
              className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer shrink-0"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Customizations</span>
            </button>
          </div>
        </div>
      )}

      {/* ── Active Template Status Banner ── */}
      <div className="bg-gradient-to-r from-teal-500/10 via-emerald-500/10 to-teal-500/5 border border-teal-500/20 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div 
            className="w-10 h-10 rounded-xl text-white flex items-center justify-center font-black text-lg shadow-sm"
            style={{ backgroundColor: customization.primaryColor || '#0d9488' }}
          >
            {selectedTemplate}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-black uppercase tracking-wider text-teal-700 dark:text-teal-300">
                Active Slip Template:
              </span>
              <span className="text-sm font-black text-slate-900 dark:text-white">
                {TEMPLATE_OPTIONS.find(t => t.id === selectedTemplate)?.name}
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-teal-600 text-white">
                Default for All Staff
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              {TEMPLATE_OPTIONS.find(t => t.id === selectedTemplate)?.description}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setIsCustomizerOpen(prev => !prev)}
            className="px-3.5 py-1.5 rounded-lg border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/40 text-xs font-bold text-teal-700 dark:text-teal-300 hover:bg-teal-100 flex items-center gap-1.5 cursor-pointer"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Customize Sizes &amp; Colors</span>
          </button>

          <button
            type="button"
            onClick={() => setPreviewFullModal(selectedTemplate)}
            className="px-3.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 text-teal-600" />
            <span>Full Preview</span>
          </button>
        </div>
      </div>

      {/* ── 4 Template Cards Grid ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {TEMPLATE_OPTIONS.map((tpl) => {
          const isSelected = selectedTemplate === tpl.id

          return (
            <div
              key={tpl.id}
              className={`rounded-3xl border-2 transition-all duration-200 bg-white dark:bg-slate-800 overflow-hidden flex flex-col shadow-sm relative ${
                isSelected
                  ? 'border-teal-500 ring-4 ring-teal-500/10 shadow-lg shadow-teal-500/10'
                  : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
              }`}
            >
              {/* Card Header */}
              <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-700 flex items-start justify-between gap-3 bg-slate-50/50 dark:bg-slate-900/30">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-slate-800 dark:bg-slate-700 text-white font-black text-xs flex items-center justify-center">
                      {tpl.id}
                    </span>
                    <h3 className="text-base font-black text-slate-800 dark:text-slate-100">
                      {tpl.name}
                    </h3>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${tpl.accentBadge}`}>
                      {tpl.tag}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                    {tpl.description}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => setPreviewFullModal(tpl.id)}
                    className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center justify-center cursor-pointer"
                    title="View Full Size"
                  >
                    <Eye className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectTemplate(tpl.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-teal-600 text-white shadow-xs'
                        : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    {isSelected ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Active</span>
                      </>
                    ) : (
                      <span>Select</span>
                    )}
                  </button>
                </div>
              </div>

              {/* Template Thumbnail Preview Area */}
              <div
                onClick={() => handleSelectTemplate(tpl.id)}
                className="p-4 sm:p-5 bg-slate-100 dark:bg-slate-900/60 cursor-pointer group relative flex items-center justify-center min-h-[380px] overflow-hidden select-none"
              >
                {/* Visual Preview Container */}
                <div className="w-full max-w-[540px] transform transition-transform duration-200 group-hover:scale-[1.01] pointer-events-none">
                  <PayrollSlipTemplate 
                    templateId={tpl.id} 
                    data={SAMPLE_PREVIEW_DATA} 
                    previewMode={true} 
                    customization={customization}
                  />
                </div>

                {/* Selected Checkmark Badge Floating */}
                {isSelected && (
                  <div className="absolute top-4 right-4 z-20 flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-600 text-white text-xs font-black shadow-lg">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Selected Template</span>
                  </div>
                )}

                {/* Hover overlay hint */}
                <div className="absolute inset-0 bg-slate-900/0 group-hover:bg-slate-900/10 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100 pointer-events-none">
                  <div className="bg-white/95 dark:bg-slate-800/95 backdrop-blur-xs text-slate-800 dark:text-slate-100 text-xs font-black px-4 py-2 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 flex items-center gap-2">
                    <Check className="w-4 h-4 text-teal-600" />
                    <span>Click to Select Template {tpl.id}</span>
                  </div>
                </div>
              </div>

              {/* Key Features Footer */}
              <div className="p-4 bg-white dark:bg-slate-800 border-t border-slate-100 dark:border-slate-700">
                <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Template Highlights
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-300">
                  {tpl.keyFeatures.map((feat, idx) => (
                    <div key={idx} className="flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-teal-600 flex-shrink-0" />
                      <span className="truncate">{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Bottom Bar */}
              <div className="p-3 bg-slate-50 dark:bg-slate-900/40 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between">
                <span className="text-[11px] text-slate-400 font-medium">
                  {isSelected ? '✓ Will be used for all printable slips' : 'Click card to set as default'}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTemplate(tpl.id)
                      setIsCustomizerOpen(true)
                    }}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 cursor-pointer"
                  >
                    Edit Sizes &amp; Colors
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectTemplate(tpl.id)}
                    className={`px-4 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-600 text-white'
                        : 'bg-teal-600 hover:bg-teal-700 text-white'
                    }`}
                  >
                    {isSelected ? '✓ Active Default' : 'Set as Default'}
                  </button>
                </div>
              </div>

            </div>
          )
        })}
      </div>

      {/* ── FULL SIZE PREVIEW MODAL ── */}
      {previewFullModal !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
            
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between bg-slate-50 dark:bg-slate-900/40">
              <div className="flex items-center gap-3">
                <div 
                  className="w-8 h-8 rounded-lg text-white flex items-center justify-center font-black text-sm"
                  style={{ backgroundColor: customization.primaryColor || '#0d9488' }}
                >
                  {previewFullModal}
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-800 dark:text-slate-100">
                    Template {previewFullModal}: {TEMPLATE_OPTIONS.find(t => t.id === previewFullModal)?.name}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Full scale salary slip preview with live customized styling
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    handleSelectTemplate(previewFullModal)
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                    selectedTemplate === previewFullModal
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-teal-600 hover:bg-teal-700 text-white'
                  }`}
                >
                  {selectedTemplate === previewFullModal ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Active Default</span>
                    </>
                  ) : (
                    <span>Set as Active</span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    handleSelectTemplate(previewFullModal)
                    setTimeout(() => window.print(), 150)
                  }}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-teal-600" />
                  <span>Print This</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPreviewFullModal(null)}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Modal Body: Scrollable Full Size Template */}
            <div className="flex-1 overflow-y-auto p-6 bg-slate-100 dark:bg-slate-900/60 flex justify-center">
              <div className="w-full max-w-2xl">
                <PayrollSlipTemplate 
                  templateId={previewFullModal} 
                  data={SAMPLE_PREVIEW_DATA} 
                  previewMode={false} 
                  customization={customization}
                />
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 font-bold">Switch Preview:</span>
                {[1, 2, 3, 4].map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPreviewFullModal(id)}
                    className={`w-7 h-7 rounded-lg text-xs font-black transition-all cursor-pointer ${
                      previewFullModal === id
                        ? 'bg-teal-600 text-white'
                        : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    {id}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setPreviewFullModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-200 cursor-pointer"
              >
                Close Preview
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  )
}
