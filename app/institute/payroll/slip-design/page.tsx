'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  FileText,
  Check,
  Printer,
  Eye,
  Plus,
  Pencil,
  Trash2,
  Search,
  RefreshCw,
  CheckCircle2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Star,
  X,
  Type
} from 'lucide-react'
import PayrollSlipTemplate, {
  PayrollSlipData,
  PayrollSlipCustomization,
  PayrollOnTemplateSizingBar
} from '@/components/payroll/PayrollSlipTemplate'

// Default sample employee data for live interactive preview in modal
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

export interface PayrollSlipTypeItem {
  id: number | string
  title: string
  subtitle?: string
  prefix: string
  startNo: string
  departments: string[]
  designId: 1 | 2 | 3 | 4
  designName: string
  themeColor: string
  customization: PayrollSlipCustomization
  isDefault?: boolean
  createdAt: string
  time?: string
}

export const DEFAULT_PAYROLL_SLIP_TYPES: PayrollSlipTypeItem[] = [
  {
    id: 1,
    title: 'Monthly Staff Salary Slip',
    subtitle: 'Crisp contemporary layout with clean earnings & deductions breakdown',
    prefix: 'PAY/2026/',
    startNo: '1001',
    departments: ['All Staff', 'Teachers', 'Admin Staff'],
    designId: 1,
    designName: 'Design 1 (Modern Teal)',
    themeColor: '#0d9488',
    isDefault: true,
    createdAt: '28/10/2026',
    time: '10:00 AM',
    customization: {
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
    }
  },
  {
    id: 2,
    title: 'Institutional Faculty Voucher',
    subtitle: 'Authoritative traditional institutional format with crest & double border',
    prefix: 'SLIP/FAC/',
    startNo: '501',
    departments: ['Teachers', 'Professors', 'Lab Faculty'],
    designId: 2,
    designName: 'Design 2 (Classic Navy Crest)',
    themeColor: '#1e3a8a',
    isDefault: false,
    createdAt: '12/10/2026',
    time: '05:45 PM',
    customization: {
      primaryColor: '#1e3a8a',
      slipTitle: 'OFFICIAL SALARY VOUCHER',
      schoolName: 'COSMOPOLITAN INSTITUTE OF ACADEMICS',
      schoolAddress: 'Campus Avenue, Sector 14, Educational Enclave, New Delhi - 110001',
      schoolAffiliation: 'Affiliated to CBSE Board • Affiliation No. 1930482',
      schoolPhone: '+91 98765 43210',
      schoolEmail: 'accounts@cosmopolitan.edu.in',
      leftSignLabel: 'Prepared By (Accountant)',
      rightSignLabel: 'Approved By (Principal)',
      footerNote: 'Confidential document intended solely for the designated recipient employee.',
      showAttendance: true,
      showBankDetails: true,
      showAmountInWords: true,
      showQrCode: true,
      showWatermark: true,
      watermarkText: 'CONFIDENTIAL',
      schoolNameSize: 18,
      slipTitleSize: 11,
      addressSize: 11,
      bodySize: 12,
      netSalarySize: 24,
      headerAlignment: 'center'
    }
  }
]

export default function PayrollSlipDesignPage() {
  const [types, setTypes] = useState<PayrollSlipTypeItem[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [previewItem, setPreviewItem] = useState<PayrollSlipTypeItem | null>(null)
  const [modalScale, setModalScale] = useState<number>(0.9)
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  useEffect(() => {
    loadSlipTypes()
  }, [])

  const loadSlipTypes = () => {
    setLoading(true)
    try {
      const saved = localStorage.getItem('school_payroll_slip_types')
      if (saved) {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed) && parsed.length > 0) {
          setTypes(parsed)
          setLoading(false)
          return
        }
      }
      setTypes(DEFAULT_PAYROLL_SLIP_TYPES)
      localStorage.setItem('school_payroll_slip_types', JSON.stringify(DEFAULT_PAYROLL_SLIP_TYPES))
    } catch (e) {
      console.error(e)
      setTypes(DEFAULT_PAYROLL_SLIP_TYPES)
    } finally {
      setLoading(false)
    }
  }

  const handleSetDefault = (id: number | string) => {
    const updated = types.map(t => ({
      ...t,
      isDefault: t.id === id
    }))
    setTypes(updated)
    try {
      localStorage.setItem('school_payroll_slip_types', JSON.stringify(updated))
      const target = updated.find(t => t.id === id)
      if (target) {
        localStorage.setItem('payroll_slip_design', String(target.designId))
        localStorage.setItem('payroll_slip_customization', JSON.stringify(target.customization))
      }
    } catch (e) {}
    setToastMessage(`"${types.find(t => t.id === id)?.title}" set as default active payslip!`)
    setTimeout(() => setToastMessage(null), 3000)
  }

  const handleDelete = (id: number | string) => {
    if (!confirm('Are you sure you want to delete this payslip template?')) return
    const updated = types.filter(t => t.id !== id)
    setTypes(updated)
    try {
      localStorage.setItem('school_payroll_slip_types', JSON.stringify(updated))
    } catch (e) {}
    setToastMessage('Payslip template deleted successfully.')
    setTimeout(() => setToastMessage(null), 3000)
  }

  // Filter types by search query
  const filtered = types.filter(item => {
    const q = searchQuery.toLowerCase()
    return (
      item.title.toLowerCase().includes(q) ||
      (item.subtitle && item.subtitle.toLowerCase().includes(q)) ||
      item.prefix.toLowerCase().includes(q) ||
      item.departments.some(d => d.toLowerCase().includes(q)) ||
      item.designName.toLowerCase().includes(q)
    )
  })

  return (
    <div className="flex flex-col gap-6 w-full pb-14 animate-in fade-in duration-300">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 bg-[#0d9488] text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-2.5 text-xs font-bold animate-in slide-in-from-top-4 duration-300">
          <CheckCircle2 className="w-4 h-4 text-emerald-300" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Header Card (Matching Certificate Type Page & TC Setup) */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <span className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 flex items-center justify-center font-black shadow-2xs">
              <FileText className="w-5 h-5" />
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span>Setup Payslip</span>
              <span className="text-xs bg-teal-50 dark:bg-teal-900/40 text-teal-700 dark:text-teal-300 px-2.5 py-0.5 rounded-full font-black border border-teal-200 dark:border-teal-800">
                {types.length} Templates
              </span>
            </h1>
          </div>
          <p className="text-xs text-slate-500 font-medium">
            Configure salary slip templates, serial numbering prefixes, and multiple applicable staff departments
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by Title, Prefix, Role..." 
              className="pl-8.5 pr-3 py-2 w-56 border border-slate-200 dark:border-slate-700 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 text-slate-800 dark:text-slate-200 font-semibold"
            />
          </div>

          <Link 
            href="/institute/payroll" 
            className="px-3.5 py-2 flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-900 text-slate-700 dark:text-slate-200 text-xs font-bold transition shadow-2xs"
            title="View Staff Payroll"
          >
            <FileText className="w-3.5 h-3.5 text-slate-500" />
            <span className="hidden sm:inline">Generate Salary Slips</span>
          </Link>

          <Link 
            href="/institute/payroll/slip-design/create" 
            className="px-4 py-2 flex items-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-black transition shadow-xs active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Payslip Design</span>
          </Link>
        </div>
      </div>

      {/* ─── Configured Payslip Templates List Table (ONLY CREATED DATA SHOWN) ─── */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-black text-slate-900 dark:text-slate-100">
              Active Payslip Templates ({filtered.length})
            </h2>
            <p className="text-xs text-slate-400 font-medium">
              Templates available for generating employee monthly salary disbursement slips
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={loadSlipTypes}
              className="p-2 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 transition cursor-pointer"
              title="Refresh Templates"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-teal-600' : ''}`} />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700">
          <table className="w-full text-xs text-center border-collapse">
            <thead className="bg-slate-50 dark:bg-slate-900/60 font-black text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 text-[11px] uppercase tracking-wider">
              <tr>
                <th className="px-3.5 py-3.5 text-left w-12">#</th>
                <th className="px-3.5 py-3.5 text-left min-w-[200px]">Slip Title &amp; Subtitle</th>
                <th className="px-3.5 py-3.5 text-left min-w-[130px]">Prefix &amp; Start No</th>
                <th className="px-3.5 py-3.5 text-left min-w-[180px]">Applicable Roles &amp; Depts</th>
                <th className="px-3.5 py-3.5 text-left min-w-[150px]">Slip Design</th>
                <th className="px-3.5 py-3.5 text-center w-24">Default</th>
                <th className="px-3.5 py-3.5 text-left min-w-[120px]">Created At</th>
                <th className="px-3.5 py-3.5 w-32 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400 font-medium">
                    No payslip templates found matching &ldquo;{searchQuery}&rdquo;.
                  </td>
                </tr>
              ) : (
                filtered.map((item, idx) => {
                  return (
                    <tr key={item.id || idx} className="hover:bg-teal-50/20 dark:hover:bg-slate-700/30 transition-colors">
                      <td className="px-3.5 py-3.5 text-left text-slate-400 font-bold">
                        {idx + 1}.
                      </td>

                      {/* Slip Title */}
                      <td className="px-3.5 py-3.5 text-left">
                        <div className="font-black text-slate-900 dark:text-slate-100 text-xs">
                          {item.title}
                        </div>
                        {item.subtitle && (
                          <p className="text-[10.5px] text-slate-400 font-medium line-clamp-1 mt-0.5">
                            {item.subtitle}
                          </p>
                        )}
                      </td>

                      {/* Prefix & Start No */}
                      <td className="px-3.5 py-3.5 text-left whitespace-nowrap">
                        <span className="font-black text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 px-2 py-0.5 rounded-md border border-teal-200 dark:border-teal-800">
                          {item.prefix}{item.startNo}
                        </span>
                      </td>

                      {/* Applicable Departments */}
                      <td className="px-3.5 py-3.5 text-left">
                        <div className="flex flex-wrap gap-1 max-w-[240px]">
                          {Array.isArray(item.departments) && item.departments.length > 0 ? (
                            item.departments.slice(0, 3).map((dept, dIdx) => (
                              <span key={dIdx} className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10px] font-bold">
                                {dept}
                              </span>
                            ))
                          ) : (
                            <span className="text-slate-400 text-[10.5px]">All Staff</span>
                          )}
                          {Array.isArray(item.departments) && item.departments.length > 3 && (
                            <span className="px-1.5 py-0.5 rounded bg-teal-50 text-teal-700 text-[10px] font-bold">
                              +{item.departments.length - 3} more
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Design & Preview Pill */}
                      <td className="px-3.5 py-3.5 text-left">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setPreviewItem(item)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-700/60 hover:bg-teal-50 dark:hover:bg-teal-950/50 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-200 text-[11px] font-bold transition-all cursor-pointer group"
                            title="Quick preview slip layout"
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0 shadow-2xs"
                              style={{ background: item.themeColor || item.customization?.primaryColor || '#0d9488' }}
                            />
                            <span>Design {item.designId}</span>
                            <Eye className="w-3 h-3 text-slate-400 group-hover:text-teal-600 transition-colors" />
                          </button>
                        </div>
                      </td>

                      {/* Default Toggle */}
                      <td className="px-3.5 py-3.5 text-center">
                        {item.isDefault ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-black border border-emerald-200 shadow-2xs">
                            <Star className="w-3 h-3 fill-emerald-600 text-emerald-600" /> Default
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSetDefault(item.id)}
                            className="text-[10px] text-slate-400 hover:text-teal-600 font-bold hover:underline cursor-pointer"
                          >
                            Set Default
                          </button>
                        )}
                      </td>

                      {/* Created At */}
                      <td className="px-3.5 py-3.5 text-left whitespace-nowrap">
                        <div className="text-slate-700 dark:text-slate-300 font-medium text-[11px]">
                          {item.createdAt}
                        </div>
                        {item.time && (
                          <div className="text-slate-400 text-[10px]">
                            {item.time}
                          </div>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="px-3.5 py-3.5 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => setPreviewItem(item)}
                            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 hover:text-teal-600 transition cursor-pointer"
                            title="Full Screen Preview"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          <Link
                            href={`/institute/payroll/slip-design/create?edit=${item.id}`}
                            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 hover:text-blue-600 transition cursor-pointer"
                            title="Edit Design & Sizing"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </Link>

                          <button
                            type="button"
                            onClick={() => handleDelete(item.id)}
                            className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40 text-slate-400 hover:text-red-600 transition cursor-pointer"
                            title="Delete Template"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ─── FULL MODAL PREVIEW (WITH RESIZE BAR OUTSIDE THE SLIP) ─── */}
      {previewItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800">
            
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0 bg-white dark:bg-slate-900">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-teal-50 dark:bg-teal-950 text-teal-600 flex items-center justify-center font-black">
                  <FileText className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-slate-100">
                    {previewItem.title}
                  </h3>
                  <p className="text-[11px] text-slate-400 font-medium">
                    Design {previewItem.designId} &bull; Theme: {previewItem.themeColor}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {/* Text Sizing Controls (A- / A+) */}
                <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
                  <span className="text-[10px] font-bold text-slate-400 pl-1 flex items-center gap-1">
                    <Type className="w-3 h-3 text-teal-600" />
                    <span>Text:</span>
                  </span>
                  <button
                    type="button"
                    title="Decrease all text font sizes (A-)"
                    onClick={() => {
                      setPreviewItem(prev => prev ? ({
                        ...prev,
                        customization: {
                          ...prev.customization,
                          schoolNameSize: Math.max(12, (prev.customization?.schoolNameSize || 18) - 1),
                          slipTitleSize: Math.max(9, (prev.customization?.slipTitleSize || 10) - 1),
                          addressSize: Math.max(9, (prev.customization?.addressSize || 11) - 1),
                          bodySize: Math.max(9, (prev.customization?.bodySize || 12) - 1),
                          netSalarySize: Math.max(14, (prev.customization?.netSalarySize || 24) - 1)
                        }
                      }) : null)
                    }}
                    className="w-6 h-6 flex items-center justify-center rounded-lg hover:bg-white dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-black text-xs cursor-pointer border border-slate-200/60 shadow-2xs"
                  >
                    A-
                  </button>
                  <button
                    type="button"
                    title="Increase all text font sizes (A+)"
                    onClick={() => {
                      setPreviewItem(prev => prev ? ({
                        ...prev,
                        customization: {
                          ...prev.customization,
                          schoolNameSize: Math.min(32, (prev.customization?.schoolNameSize || 18) + 1),
                          slipTitleSize: Math.min(24, (prev.customization?.slipTitleSize || 10) + 1),
                          addressSize: Math.min(18, (prev.customization?.addressSize || 11) + 1),
                          bodySize: Math.min(18, (prev.customization?.bodySize || 12) + 1),
                          netSalarySize: Math.min(34, (prev.customization?.netSalarySize || 24) + 1)
                        }
                      }) : null)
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
                    onClick={() => setModalScale(prev => Math.max(0.45, prev - 0.05))}
                    className="w-6 h-6 flex items-center justify-center rounded-lg hover:bg-white dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                    title="Zoom Out"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-mono text-[10.5px] font-bold text-slate-600 dark:text-slate-300 px-1 min-w-[36px] text-center">
                    {Math.round(modalScale * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setModalScale(prev => Math.min(1.25, prev + 0.05))}
                    className="w-6 h-6 flex items-center justify-center rounded-lg hover:bg-white dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                    title="Zoom In"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalScale(0.9)}
                    className="w-6 h-6 flex items-center justify-center rounded-lg hover:bg-white dark:hover:bg-slate-700 text-slate-400 hover:text-slate-700 cursor-pointer"
                    title="Reset Zoom"
                  >
                    <RotateCcw className="w-3 h-3" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-black transition flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Sample</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Scrollable Preview Area */}
            <div className="overflow-auto p-6 flex-1 flex flex-col items-center justify-start bg-slate-100 dark:bg-slate-900/60">
              {/* Quick Font Sizing Bar (Placed OUTSIDE the payslip) */}
              <div className="w-full max-w-2xl mb-3">
                <PayrollOnTemplateSizingBar
                  schoolNameSize={previewItem.customization?.schoolNameSize || 18}
                  slipTitleSize={previewItem.customization?.slipTitleSize || 10}
                  addressSize={previewItem.customization?.addressSize || 11}
                  bodySize={previewItem.customization?.bodySize || 12}
                  netSalarySize={previewItem.customization?.netSalarySize || 24}
                  onUpdateCustomization={(field, val) => {
                    setPreviewItem(prev => prev ? ({
                      ...prev,
                      customization: {
                        ...prev.customization,
                        [field]: val
                      }
                    }) : null)
                  }}
                />
              </div>

              {/* Scaled Payslip Container */}
              <div 
                className="w-full max-w-2xl shadow-xl rounded-2xl overflow-hidden bg-white"
                style={{ transform: `scale(${modalScale})`, transformOrigin: 'top center', transition: 'transform 0.1s ease-out' }}
              >
                <PayrollSlipTemplate
                  templateId={previewItem.designId}
                  data={SAMPLE_PREVIEW_DATA}
                  previewMode={false}
                  customization={previewItem.customization}
                  editable={true}
                  onUpdateCustomization={(field, val) => {
                    setPreviewItem(prev => prev ? ({
                      ...prev,
                      customization: {
                        ...prev.customization,
                        [field]: val
                      }
                    }) : null)
                  }}
                />
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between">
              <span className="text-xs text-slate-400 font-medium">
                Receipt Layout: <strong>Design {previewItem.designId}</strong> &bull; Color: <span className="font-mono">{previewItem.themeColor}</span>
              </span>

              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-200 cursor-pointer"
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
