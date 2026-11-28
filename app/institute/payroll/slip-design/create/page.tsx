'use client'

import React, { useState, useEffect, Suspense, useRef } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import {
  FileText, Check, Printer, Sparkles, Eye, ArrowLeft,
  CheckCircle2, Info, Building2, ShieldCheck, Palette,
  Sliders, RotateCcw, Save, CheckSquare, Square, Settings,
  Type, HelpCircle, Phone, Mail, Award, X, AlignLeft, AlignCenter,
  ZoomIn, ZoomOut, CheckCheck
} from 'lucide-react'
import PayrollSlipTemplate, {
  PayrollSlipData,
  PayrollSlipCustomization,
  PayrollOnTemplateSizingBar
} from '@/components/payroll/PayrollSlipTemplate'
import {
  PayrollSlipTypeItem,
  DEFAULT_PAYROLL_SLIP_TYPES
} from '../page'

// Sample preview data for live interactive designer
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

const TEMPLATE_OPTIONS = [
  {
    id: 1 as const,
    name: 'Modern Corporate',
    tag: 'Recommended • Most Popular',
    colorTheme: 'from-teal-600 to-emerald-700',
    accentBadge: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/40 dark:text-teal-300 dark:border-teal-800',
    description: 'Crisp contemporary layout featuring clean header accents, badge indicators, structured earnings & deductions columns, and net disbursement block.',
    keyFeatures: ['Dual earnings & deductions breakdown', 'Employee profile grid with attendance stats', 'Disbursement transaction block', 'Standard dual authorization signatures']
  },
  {
    id: 2 as const,
    name: 'Classic Navy Crest',
    tag: 'Formal Institutional',
    colorTheme: 'from-blue-900 to-indigo-950',
    accentBadge: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800',
    description: 'Authoritative traditional institutional format with crest emblem, gold sub-borders, double box frames, and legal seal placeholder.',
    keyFeatures: ['Institutional seal & crest emblem', 'Formal tabular grid with shaded subtotals', 'Official university/board alignment', 'Legal clearance & stamp placeholder']
  },
  {
    id: 3 as const,
    name: 'Executive Minimalist',
    tag: 'Tech & Audit Ready',
    colorTheme: 'from-slate-800 to-zinc-950',
    accentBadge: 'bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700',
    description: 'Contemporary high-density slip designed for tech-forward institutions, featuring scannable QR verification code, barcode, and audit trail metadata.',
    keyFeatures: ['Scannable QR & Barcode verification', 'Compact high-information density', 'Monospace financial audit formatting', 'Streamlined paper-saving print profile']
  },
  {
    id: 4 as const,
    name: 'Dual-Tone Voucher',
    tag: 'Executive Elegance',
    colorTheme: 'from-rose-900 to-amber-900',
    accentBadge: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800',
    description: 'Premium dual-tone design with royal border ribbon, full currency amount spelled out in words, bank account details, and executive signatures.',
    keyFeatures: ['Total net salary spelled out in words', 'Prominent disbursement voucher banner', 'Comprehensive banking & tax registry', 'Accountant & Principal dual authorization']
  }
]

const ALL_DEPARTMENTS = [
  'All Staff',
  'Teaching Faculty',
  'Senior Secondary Wing',
  'Primary School Staff',
  'Administrative Staff',
  'Accounts & Finance',
  'IT & Lab Techs',
  'Support & Transport Staff'
]

const TITLE_SUGGESTIONS = [
  'Monthly Staff Salary Slip',
  'Institutional Faculty Salary Voucher',
  'Executive Staff Payroll Slip',
  'Academic Faculty Disbursement Advice',
  'Casual / Contractual Staff Slip'
]

function CreateSlipContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const editId = searchParams.get('edit')

  const [title, setTitle] = useState('Monthly Staff Salary Slip')
  const [subtitle, setSubtitle] = useState('Crisp contemporary layout with clean earnings & deductions breakdown')
  const [prefix, setPrefix] = useState('PAY/2026/')
  const [startNo, setStartNo] = useState('1001')
  const [selectedDepartments, setSelectedDepartments] = useState<string[]>(['All Staff', 'Teaching Faculty'])
  const [selectedDesign, setSelectedDesign] = useState<1 | 2 | 3 | 4>(1)
  const [isDefault, setIsDefault] = useState(false)
  const [previewScale, setPreviewScale] = useState<number>(0.92)
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  const [customization, setCustomization] = useState<PayrollSlipCustomization>({
    primaryColor: '#0d9488',
    secondaryColor: '#14b8a6',
    accentColor: '#0f766e',
    slipTitle: 'MONTHLY SALARY SLIP',
    schoolName: 'COSMOPOLITAN INSTITUTE OF ACADEMICS',
    schoolAddress: 'Campus Avenue, Sector 14, Educational Enclave, New Delhi - 110001',
    schoolAffiliation: 'Affiliated to CBSE Board • Affiliation No. 1930482',
    schoolPhone: '+91 98765 43210',
    schoolEmail: 'accounts@cosmopolitan.edu.in',
    leftSignLabel: 'Employee Signature',
    rightSignLabel: 'Authorized Signatory',
    footerNote: 'This is a computer-generated payslip and requires no physical signature.',
    showAttendance: true,
    showBankDetails: true,
    showAmountInWords: true,
    showQrCode: true,
    showWatermark: false,
    watermarkText: 'PAID',
    schoolNameSize: 18,
    slipTitleSize: 10,
    addressSize: 11,
    bodySize: 12,
    netSalarySize: 24,
    headerAlignment: 'left'
  })

  // Load existing data if editing
  useEffect(() => {
    if (!editId) return
    try {
      const saved = localStorage.getItem('school_payroll_slip_types')
      if (saved) {
        const parsed: PayrollSlipTypeItem[] = JSON.parse(saved)
        const target = parsed.find(p => String(p.id) === String(editId))
        if (target) {
          setTitle(target.title)
          if (target.subtitle) setSubtitle(target.subtitle)
          setPrefix(target.prefix)
          setStartNo(target.startNo)
          if (target.departments && target.departments.length > 0) setSelectedDepartments(target.departments)
          setSelectedDesign(target.designId)
          setIsDefault(Boolean(target.isDefault))
          if (target.customization) {
            setCustomization(prev => ({ ...prev, ...target.customization }))
          }
        }
      }
    } catch (e) {
      console.error(e)
    }
  }, [editId])

  const handleToggleDept = (dept: string) => {
    if (dept === 'All Staff') {
      if (selectedDepartments.includes('All Staff')) {
        setSelectedDepartments([])
      } else {
        setSelectedDepartments(['All Staff'])
      }
      return
    }

    let next = selectedDepartments.filter(d => d !== 'All Staff')
    if (next.includes(dept)) {
      next = next.filter(d => d !== dept)
    } else {
      next.push(dept)
    }
    if (next.length === 0) next = ['All Staff']
    setSelectedDepartments(next)
  }

  const handleApplyPreset = (preset: typeof COLOR_PRESETS[0]) => {
    setCustomization(prev => ({
      ...prev,
      primaryColor: preset.primary,
      accentColor: preset.accent
    }))
  }

  const handleReset = () => {
    setTitle('Monthly Staff Salary Slip')
    setSubtitle('Crisp contemporary layout with clean earnings & deductions breakdown')
    setPrefix('PAY/2026/')
    setStartNo('1001')
    setSelectedDepartments(['All Staff', 'Teaching Faculty'])
    setSelectedDesign(1)
    setCustomization({
      primaryColor: '#0d9488',
      slipTitle: 'MONTHLY SALARY SLIP',
      schoolName: 'COSMOPOLITAN INSTITUTE OF ACADEMICS',
      schoolAddress: 'Campus Avenue, Sector 14, Educational Enclave, New Delhi - 110001',
      schoolAffiliation: 'Affiliated to CBSE Board • Affiliation No. 1930482',
      schoolPhone: '+91 98765 43210',
      schoolEmail: 'accounts@cosmopolitan.edu.in',
      leftSignLabel: 'Employee Signature',
      rightSignLabel: 'Authorized Signatory',
      footerNote: 'This is a computer-generated payslip and requires no physical signature.',
      showAttendance: true,
      showBankDetails: true,
      showAmountInWords: true,
      showQrCode: true,
      showWatermark: false,
      watermarkText: 'PAID',
      schoolNameSize: 18,
      slipTitleSize: 10,
      addressSize: 11,
      bodySize: 12,
      netSalarySize: 24,
      headerAlignment: 'left'
    })
    setToastMessage('Reset to default values.')
    setTimeout(() => setToastMessage(null), 2500)
  }

  const handleSave = () => {
    if (!title.trim()) {
      alert('Please enter a Payslip Title.')
      return
    }

    try {
      const saved = localStorage.getItem('school_payroll_slip_types')
      let list: PayrollSlipTypeItem[] = saved ? JSON.parse(saved) : DEFAULT_PAYROLL_SLIP_TYPES

      const designObj = TEMPLATE_OPTIONS.find(t => t.id === selectedDesign)
      const designName = designObj ? `Design ${designObj.id} (${designObj.name})` : `Design ${selectedDesign}`

      const now = new Date()
      const dateStr = `${now.getDate().toString().padStart(2, '0')}/${(now.getMonth() + 1).toString().padStart(2, '0')}/${now.getFullYear()}`
      const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

      if (editId) {
        list = list.map(item => {
          if (String(item.id) === String(editId)) {
            return {
              ...item,
              title,
              subtitle,
              prefix,
              startNo,
              departments: selectedDepartments,
              designId: selectedDesign,
              designName,
              themeColor: customization.primaryColor || '#0d9488',
              customization: {
                ...customization,
                slipTitle: customization.slipTitle || title.toUpperCase()
              },
              isDefault: isDefault || item.isDefault
            }
          }
          if (isDefault) return { ...item, isDefault: false }
          return item
        })
      } else {
        const newItem: PayrollSlipTypeItem = {
          id: Date.now(),
          title,
          subtitle,
          prefix,
          startNo,
          departments: selectedDepartments,
          designId: selectedDesign,
          designName,
          themeColor: customization.primaryColor || '#0d9488',
          customization: {
            ...customization,
            slipTitle: customization.slipTitle || title.toUpperCase()
          },
          isDefault,
          createdAt: dateStr,
          time: timeStr
        }

        if (isDefault) {
          list = list.map(item => ({ ...item, isDefault: false }))
        }
        list.push(newItem)
      }

      localStorage.setItem('school_payroll_slip_types', JSON.stringify(list))

      if (isDefault) {
        localStorage.setItem('payroll_slip_design', String(selectedDesign))
        localStorage.setItem('payroll_slip_customization', JSON.stringify(customization))
      }

      router.push('/institute/payroll/slip-design')
    } catch (e) {
      console.error(e)
      alert('Error saving payslip design template.')
    }
  }

  return (
    <div className="flex flex-col gap-6 w-full pb-20 animate-in fade-in duration-300">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 bg-[#0d9488] text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-2.5 text-xs font-bold animate-in slide-in-from-top-4 duration-300">
          <CheckCircle2 className="w-4 h-4 text-emerald-300" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Header */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/institute/payroll/slip-design"
            className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center justify-center text-slate-500 hover:text-slate-800 transition cursor-pointer"
            title="Back to Setup Payslip"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span>{editId ? 'Edit Payslip Design' : 'Add Payslip Design'}</span>
              <span className="text-xs bg-teal-50 dark:bg-teal-900/40 text-teal-700 dark:text-teal-300 px-2.5 py-0.5 rounded-full font-black border border-teal-200 dark:border-teal-800">
                Design {selectedDesign}
              </span>
            </h1>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Customize payslip layout, department applicability, numbering prefixes, theme colors, and signatures
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={handleReset}
            className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-teal-600" />
            <span>Print Sample</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-black transition flex items-center gap-2 shadow-xs cursor-pointer active:scale-95"
          >
            <Save className="w-4 h-4" />
            <span>{editId ? 'Update Payslip Design' : 'Save Payslip Design'}</span>
          </button>
        </div>
      </div>

      <div className="space-y-6">
        
        {/* ─── 1. GENERAL & SERIAL NUMBERING ─── */}
        <section className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-700">
            <span className="w-6 h-6 rounded-full bg-teal-600 text-white text-xs font-bold flex items-center justify-center">1</span>
            <h2 className="text-sm font-black text-slate-900 dark:text-slate-100">
              General &amp; Serial Numbering
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Title Heading */}
            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                Payslip Title / Heading *
              </label>
              <input
                type="text"
                value={title}
                onChange={e => {
                  setTitle(e.target.value)
                  setCustomization(prev => ({ ...prev, slipTitle: e.target.value.toUpperCase() }))
                }}
                placeholder="e.g. Monthly Staff Salary Slip"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold bg-slate-50 dark:bg-slate-900 focus:outline-teal-500 text-slate-800 dark:text-slate-200"
              />
              <div className="flex items-center gap-1.5 flex-wrap pt-1">
                <span className="text-[10.5px] font-bold text-slate-400">Suggestions:</span>
                {TITLE_SUGGESTIONS.map(s => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setTitle(s)
                      setCustomization(prev => ({ ...prev, slipTitle: s.toUpperCase() }))
                    }}
                    className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 hover:bg-teal-50 text-slate-600 dark:text-slate-300 text-[10px] font-bold cursor-pointer"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Subtitle / Tagline */}
            <div className="space-y-1.5 md:col-span-2">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                Subtitle / Description Tagline
              </label>
              <input
                type="text"
                value={subtitle}
                onChange={e => setSubtitle(e.target.value)}
                placeholder="e.g. Official Institutional Monthly Salary Disbursement Record"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold bg-slate-50 dark:bg-slate-900 focus:outline-teal-500 text-slate-800 dark:text-slate-200"
              />
            </div>

            {/* Prefix */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                Slip Prefix *
              </label>
              <input
                type="text"
                value={prefix}
                onChange={e => setPrefix(e.target.value)}
                placeholder="e.g. PAY/2026/"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold bg-slate-50 dark:bg-slate-900 focus:outline-teal-500 text-slate-800 dark:text-slate-200"
              />
            </div>

            {/* Starting Serial */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                Starting Serial Number *
              </label>
              <input
                type="text"
                value={startNo}
                onChange={e => setStartNo(e.target.value)}
                placeholder="e.g. 1001"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold bg-slate-50 dark:bg-slate-900 focus:outline-teal-500 text-slate-800 dark:text-slate-200"
              />
            </div>

            {/* Applicable Departments */}
            <div className="space-y-2 md:col-span-2 pt-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Applicable Staff Departments &amp; Roles
                </label>
                <button
                  type="button"
                  onClick={() => setSelectedDepartments(['All Staff'])}
                  className="text-[10px] text-teal-600 font-bold hover:underline cursor-pointer"
                >
                  Select All
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ALL_DEPARTMENTS.map(dept => {
                  const active = selectedDepartments.includes(dept)
                  return (
                    <button
                      key={dept}
                      type="button"
                      onClick={() => handleToggleDept(dept)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        active
                          ? 'bg-teal-600 text-white shadow-xs'
                          : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                      }`}
                    >
                      {active ? '✓ ' : '+ '}{dept}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Set as Default */}
            <div className="md:col-span-2 pt-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isDefault}
                  onChange={e => setIsDefault(e.target.checked)}
                  className="w-4 h-4 rounded text-teal-600 focus:ring-teal-500 cursor-pointer"
                />
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Set as Default Active Payslip for all staff salary disbursements
                </span>
              </label>
            </div>
          </div>
        </section>

        {/* ─── 2. CHOOSE DESIGN TEMPLATE ─── */}
        <section className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-700">
            <span className="w-6 h-6 rounded-full bg-teal-600 text-white text-xs font-bold flex items-center justify-center">2</span>
            <h2 className="text-sm font-black text-slate-900 dark:text-slate-100">
              Select Design Template Archetype
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {TEMPLATE_OPTIONS.map(tpl => {
              const isSelected = selectedDesign === tpl.id
              return (
                <div
                  key={tpl.id}
                  onClick={() => setSelectedDesign(tpl.id)}
                  className={`rounded-2xl border-2 p-4 cursor-pointer transition-all flex flex-col justify-between select-none ${
                    isSelected
                      ? 'border-teal-500 ring-4 ring-teal-500/10 shadow-lg bg-teal-50/20 dark:bg-teal-950/20'
                      : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 bg-white dark:bg-slate-800'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="w-6 h-6 rounded-lg bg-slate-800 dark:bg-slate-700 text-white font-black text-xs flex items-center justify-center">
                        {tpl.id}
                      </span>
                      {isSelected ? (
                        <span className="px-2 py-0.5 rounded-full bg-teal-600 text-white font-bold text-[10px]">
                          ✓ Selected
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400 font-bold">
                          Click to select
                        </span>
                      )}
                    </div>

                    <h3 className="text-sm font-black text-slate-900 dark:text-slate-100">
                      {tpl.name}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-3">
                      {tpl.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-700/60 mt-3">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${tpl.accentBadge} block text-center truncate`}>
                      {tpl.tag}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        {/* ─── 3. COLOR THEME & ACCENTS ─── */}
        <section className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-700">
            <span className="w-6 h-6 rounded-full bg-teal-600 text-white text-xs font-bold flex items-center justify-center">3</span>
            <h2 className="text-sm font-black text-slate-900 dark:text-slate-100">
              Color Theme &amp; Brand Accents
            </h2>
          </div>

          <div className="space-y-3">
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

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-2">
              <div className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40">
                <input
                  type="color"
                  value={customization.primaryColor || '#0d9488'}
                  onChange={e => setCustomization(prev => ({ ...prev, primaryColor: e.target.value }))}
                  className="w-9 h-9 rounded-lg border-0 cursor-pointer p-0 bg-transparent"
                />
                <div className="flex-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Primary Color</span>
                  <input
                    type="text"
                    value={customization.primaryColor || '#0d9488'}
                    onChange={e => setCustomization(prev => ({ ...prev, primaryColor: e.target.value }))}
                    className="w-full text-xs font-mono font-bold text-slate-800 dark:text-slate-200 bg-transparent border-0 p-0 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40">
                <input
                  type="color"
                  value={customization.accentColor || '#14b8a6'}
                  onChange={e => setCustomization(prev => ({ ...prev, accentColor: e.target.value }))}
                  className="w-9 h-9 rounded-lg border-0 cursor-pointer p-0 bg-transparent"
                />
                <div className="flex-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Accent Color</span>
                  <input
                    type="text"
                    value={customization.accentColor || '#14b8a6'}
                    onChange={e => setCustomization(prev => ({ ...prev, accentColor: e.target.value }))}
                    className="w-full text-xs font-mono font-bold text-slate-800 dark:text-slate-200 bg-transparent border-0 p-0 focus:outline-hidden"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ─── 4. QUICK TYPOGRAPHY & FONT SIZING CONTROLS ─── */}
        <section className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-700">
            <span className="w-6 h-6 rounded-full bg-teal-600 text-white text-xs font-bold flex items-center justify-center">4</span>
            <h2 className="text-sm font-black text-slate-900 dark:text-slate-100">
              Typography &amp; Text Resizing Controls
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {/* Institute Name */}
            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-700 dark:text-slate-200">Institute Name:</span>
                <span className="font-mono font-black text-teal-600">{customization.schoolNameSize || 18}px</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCustomization(prev => ({ ...prev, schoolNameSize: Math.max(12, (prev.schoolNameSize || 18) - 1) }))}
                  className="w-6 h-6 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 font-black text-xs flex items-center justify-center cursor-pointer"
                >
                  A-
                </button>
                <input
                  type="range"
                  min="12"
                  max="32"
                  value={customization.schoolNameSize || 18}
                  onChange={e => setCustomization(prev => ({ ...prev, schoolNameSize: Number(e.target.value) }))}
                  className="w-full accent-teal-600 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => setCustomization(prev => ({ ...prev, schoolNameSize: Math.min(32, (prev.schoolNameSize || 18) + 1) }))}
                  className="w-6 h-6 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 font-black text-xs flex items-center justify-center cursor-pointer"
                >
                  A+
                </button>
              </div>
            </div>

            {/* Slip Title */}
            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-700 dark:text-slate-200">Slip Title:</span>
                <span className="font-mono font-black text-teal-600">{customization.slipTitleSize || 10}px</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCustomization(prev => ({ ...prev, slipTitleSize: Math.max(9, (prev.slipTitleSize || 10) - 1) }))}
                  className="w-6 h-6 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 font-black text-xs flex items-center justify-center cursor-pointer"
                >
                  A-
                </button>
                <input
                  type="range"
                  min="9"
                  max="24"
                  value={customization.slipTitleSize || 10}
                  onChange={e => setCustomization(prev => ({ ...prev, slipTitleSize: Number(e.target.value) }))}
                  className="w-full accent-teal-600 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => setCustomization(prev => ({ ...prev, slipTitleSize: Math.min(24, (prev.slipTitleSize || 10) + 1) }))}
                  className="w-6 h-6 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 font-black text-xs flex items-center justify-center cursor-pointer"
                >
                  A+
                </button>
              </div>
            </div>

            {/* Address */}
            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-700 dark:text-slate-200">Address / Subtitle:</span>
                <span className="font-mono font-black text-teal-600">{customization.addressSize || 11}px</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCustomization(prev => ({ ...prev, addressSize: Math.max(9, (prev.addressSize || 11) - 1) }))}
                  className="w-6 h-6 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 font-black text-xs flex items-center justify-center cursor-pointer"
                >
                  A-
                </button>
                <input
                  type="range"
                  min="9"
                  max="18"
                  value={customization.addressSize || 11}
                  onChange={e => setCustomization(prev => ({ ...prev, addressSize: Number(e.target.value) }))}
                  className="w-full accent-teal-600 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => setCustomization(prev => ({ ...prev, addressSize: Math.min(18, (prev.addressSize || 11) + 1) }))}
                  className="w-6 h-6 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 font-black text-xs flex items-center justify-center cursor-pointer"
                >
                  A+
                </button>
              </div>
            </div>

            {/* Table Body */}
            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-700 dark:text-slate-200">Table &amp; Records:</span>
                <span className="font-mono font-black text-teal-600">{customization.bodySize || 12}px</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCustomization(prev => ({ ...prev, bodySize: Math.max(9, (prev.bodySize || 12) - 1) }))}
                  className="w-6 h-6 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 font-black text-xs flex items-center justify-center cursor-pointer"
                >
                  A-
                </button>
                <input
                  type="range"
                  min="9"
                  max="18"
                  value={customization.bodySize || 12}
                  onChange={e => setCustomization(prev => ({ ...prev, bodySize: Number(e.target.value) }))}
                  className="w-full accent-teal-600 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => setCustomization(prev => ({ ...prev, bodySize: Math.min(18, (prev.bodySize || 12) + 1) }))}
                  className="w-6 h-6 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 font-black text-xs flex items-center justify-center cursor-pointer"
                >
                  A+
                </button>
              </div>
            </div>

            {/* Net Salary */}
            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-700 dark:text-slate-200">Net Salary Number:</span>
                <span className="font-mono font-black text-teal-600">{customization.netSalarySize || 24}px</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCustomization(prev => ({ ...prev, netSalarySize: Math.max(14, (prev.netSalarySize || 24) - 1) }))}
                  className="w-6 h-6 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 font-black text-xs flex items-center justify-center cursor-pointer"
                >
                  A-
                </button>
                <input
                  type="range"
                  min="14"
                  max="34"
                  value={customization.netSalarySize || 24}
                  onChange={e => setCustomization(prev => ({ ...prev, netSalarySize: Number(e.target.value) }))}
                  className="w-full accent-teal-600 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => setCustomization(prev => ({ ...prev, netSalarySize: Math.min(34, (prev.netSalarySize || 24) + 1) }))}
                  className="w-6 h-6 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 font-black text-xs flex items-center justify-center cursor-pointer"
                >
                  A+
                </button>
              </div>
            </div>

            {/* Header Alignment */}
            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40 space-y-2 flex flex-col justify-between">
              <span className="font-bold text-slate-700 dark:text-slate-200">Header Text Alignment:</span>
              <div className="flex items-center gap-1 bg-white dark:bg-slate-800 p-1 rounded-lg border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setCustomization(prev => ({ ...prev, headerAlignment: 'left' }))}
                  className={`flex-1 py-1 rounded text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer ${
                    (customization.headerAlignment || 'left') === 'left' ? 'bg-teal-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <AlignLeft className="w-3 h-3" />
                  <span>Left</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCustomization(prev => ({ ...prev, headerAlignment: 'center' }))}
                  className={`flex-1 py-1 rounded text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer ${
                    customization.headerAlignment === 'center' ? 'bg-teal-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <AlignCenter className="w-3 h-3" />
                  <span>Center</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ─── 5. ELEMENTS VISIBILITY & SIGNATURES ─── */}
        <section className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-700">
            <span className="w-6 h-6 rounded-full bg-teal-600 text-white text-xs font-bold flex items-center justify-center">5</span>
            <h2 className="text-sm font-black text-slate-900 dark:text-slate-100">
              Elements Visibility &amp; Signatures
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Visibility Toggles</span>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={customization.showAttendance !== false}
                    onChange={e => setCustomization(prev => ({ ...prev, showAttendance: e.target.checked }))}
                    className="w-4 h-4 rounded text-teal-600 focus:ring-teal-500 cursor-pointer"
                  />
                  <span className="font-semibold text-slate-700 dark:text-slate-200">Attendance / Leave Row</span>
                </label>

                <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={customization.showBankDetails !== false}
                    onChange={e => setCustomization(prev => ({ ...prev, showBankDetails: e.target.checked }))}
                    className="w-4 h-4 rounded text-teal-600 focus:ring-teal-500 cursor-pointer"
                  />
                  <span className="font-semibold text-slate-700 dark:text-slate-200">Bank &amp; Account Details</span>
                </label>

                <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={customization.showAmountInWords !== false}
                    onChange={e => setCustomization(prev => ({ ...prev, showAmountInWords: e.target.checked }))}
                    className="w-4 h-4 rounded text-teal-600 focus:ring-teal-500 cursor-pointer"
                  />
                  <span className="font-semibold text-slate-700 dark:text-slate-200">Amount in Words</span>
                </label>

                <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={customization.showQrCode !== false}
                    onChange={e => setCustomization(prev => ({ ...prev, showQrCode: e.target.checked }))}
                    className="w-4 h-4 rounded text-teal-600 focus:ring-teal-500 cursor-pointer"
                  />
                  <span className="font-semibold text-slate-700 dark:text-slate-200">Verification QR / Barcode</span>
                </label>
              </div>
            </div>

            <div className="space-y-3">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Signatures &amp; Footer Note</span>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 block mb-1">Left Sign Label</span>
                  <input
                    type="text"
                    value={customization.leftSignLabel || ''}
                    placeholder="Employee Signature"
                    onChange={e => setCustomization(prev => ({ ...prev, leftSignLabel: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-semibold text-slate-800 dark:text-slate-200 focus:outline-teal-500"
                  />
                </div>

                <div>
                  <span className="text-[10px] font-bold text-slate-400 block mb-1">Right Sign Label</span>
                  <input
                    type="text"
                    value={customization.rightSignLabel || ''}
                    placeholder="Authorized Signatory"
                    onChange={e => setCustomization(prev => ({ ...prev, rightSignLabel: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-semibold text-slate-800 dark:text-slate-200 focus:outline-teal-500"
                  />
                </div>
              </div>

              <div>
                <span className="text-[10px] font-bold text-slate-400 block mb-1">Footer Note</span>
                <input
                  type="text"
                  value={customization.footerNote || ''}
                  placeholder="e.g. This is a computer-generated payslip."
                  onChange={e => setCustomization(prev => ({ ...prev, footerNote: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-teal-500"
                />
              </div>
            </div>
          </div>
        </section>

        {/* ─── 6. LIVE INTERACTIVE PAYSLIP CANVAS (REAL-TIME RENDERING) ─── */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-teal-600 text-white text-xs font-bold flex items-center justify-center">6</span>
              <h2 className="text-sm font-black text-slate-900 dark:text-slate-100">
                Live Interactive Payslip Canvas (Real-Time Rendering)
              </h2>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* Quick Font Sizing Buttons (Less / More A- & A+) */}
              <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
                <span className="text-[10px] font-bold text-slate-400 pl-1 flex items-center gap-1">
                  <Type className="w-3 h-3 text-teal-600" />
                  <span>Text:</span>
                </span>
                <button
                  type="button"
                  title="Decrease all text sizes (Less A-)"
                  onClick={() => {
                    setCustomization(prev => ({
                      ...prev,
                      schoolNameSize: Math.max(12, (prev.schoolNameSize || 18) - 1),
                      slipTitleSize: Math.max(9, (prev.slipTitleSize || 10) - 1),
                      addressSize: Math.max(9, (prev.addressSize || 11) - 1),
                      bodySize: Math.max(9, (prev.bodySize || 12) - 1),
                      netSalarySize: Math.max(14, (prev.netSalarySize || 24) - 1)
                    }))
                  }}
                  className="w-6 h-6 flex items-center justify-center rounded-lg hover:bg-white dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-black text-xs cursor-pointer border border-slate-200/60 shadow-2xs"
                >
                  A-
                </button>
                <button
                  type="button"
                  title="Increase all text sizes (More A+)"
                  onClick={() => {
                    setCustomization(prev => ({
                      ...prev,
                      schoolNameSize: Math.min(32, (prev.schoolNameSize || 18) + 1),
                      slipTitleSize: Math.min(24, (prev.slipTitleSize || 10) + 1),
                      addressSize: Math.min(18, (prev.addressSize || 11) + 1),
                      bodySize: Math.min(18, (prev.bodySize || 12) + 1),
                      netSalarySize: Math.min(34, (prev.netSalarySize || 24) + 1)
                    }))
                  }}
                  className="w-6 h-6 flex items-center justify-center rounded-lg hover:bg-white dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-black text-xs cursor-pointer border border-slate-200/60 shadow-2xs"
                >
                  A+
                </button>
              </div>

              {/* Zoom Controls */}
              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
                <button
                  type="button"
                  onClick={() => setPreviewScale(prev => Math.max(0.55, prev - 0.05))}
                  className="w-6 h-6 flex items-center justify-center rounded-lg hover:bg-white dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                  title="Zoom Out"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="font-mono text-[10.5px] font-bold text-slate-600 dark:text-slate-300 px-1 min-w-[36px] text-center">
                  {Math.round(previewScale * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setPreviewScale(prev => Math.min(1.25, prev + 0.05))}
                  className="w-6 h-6 flex items-center justify-center rounded-lg hover:bg-white dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                  title="Zoom In"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewScale(0.92)}
                  className="w-6 h-6 flex items-center justify-center rounded-lg hover:bg-white dark:hover:bg-slate-700 text-slate-400 hover:text-slate-700 cursor-pointer"
                  title="Reset Zoom"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>

          {/* Quick Font Sizing Bar (Placed OUTSIDE the payslip container) */}
          <div className="w-full max-w-2xl mx-auto mb-3">
            <PayrollOnTemplateSizingBar
              schoolNameSize={customization.schoolNameSize || 18}
              slipTitleSize={customization.slipTitleSize || 10}
              addressSize={customization.addressSize || 11}
              bodySize={customization.bodySize || 12}
              netSalarySize={customization.netSalarySize || 24}
              onUpdateCustomization={(field, val) => setCustomization(prev => ({ ...prev, [field]: val }))}
            />
          </div>

          {/* Interactive Canvas Viewport */}
          <div className="w-full min-h-[500px] bg-slate-100 dark:bg-slate-900/80 rounded-2xl p-6 sm:p-8 flex items-start justify-center overflow-auto border border-slate-200 dark:border-slate-700 shadow-inner">
            <div 
              className="w-full max-w-2xl shadow-xl rounded-2xl overflow-hidden bg-white"
              style={{ transform: `scale(${previewScale})`, transformOrigin: 'top center', transition: 'transform 0.1s ease-out' }}
            >
              <PayrollSlipTemplate
                templateId={selectedDesign}
                data={SAMPLE_PREVIEW_DATA}
                previewMode={false}
                customization={customization}
                editable={true}
                onUpdateCustomization={(field, val) => setCustomization(prev => ({ ...prev, [field]: val }))}
              />
            </div>
          </div>
        </section>

      </div>
    </div>
  )
}

export default function CreateSlipPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-xs text-slate-400 font-bold">Loading Payslip Designer...</div>}>
      <CreateSlipContent />
    </Suspense>
  )
}
