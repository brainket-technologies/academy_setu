'use client'

import React from 'react'
import {
  Building2, User, Calendar, CreditCard, ShieldCheck, CheckCircle2,
  Clock, Hash, QrCode, FileText, Check, Award, Type
} from 'lucide-react'
import { LiveEditableText } from '@/components/admit-card/AdmitCardModalPreview'

export interface PayrollSlipData {
  schoolName?: string
  schoolAddress?: string
  schoolAffiliation?: string
  schoolPhone?: string
  schoolEmail?: string
  schoolLogo?: string
  monthYear: string
  employeeName: string
  employeeId?: string
  designation?: string
  role?: string
  department?: string
  userType?: string
  joiningDate?: string
  bankName?: string
  accountNo?: string
  ifscCode?: string
  panNo?: string
  uanNo?: string
  totalDays: number
  presentDays: number
  paidLeave: number
  absentDays?: number
  paidDays: number
  basicSalary: number
  hra?: number
  da?: number
  allowances?: number
  grossSalary: number
  leaveDeduction: number
  pfDeduction?: number
  taxDeduction?: number
  totalDeductions: number
  netSalary: number
  status: 'Paid' | 'Unpaid' | 'Partial' | string
  paymentDate?: string
  paymentMethod?: string
  transactionId?: string
}

export interface PayrollSlipCustomization {
  primaryColor?: string
  secondaryColor?: string
  accentColor?: string
  slipTitle?: string
  schoolName?: string
  schoolAddress?: string
  schoolAffiliation?: string
  schoolPhone?: string
  schoolEmail?: string
  leftSignLabel?: string
  rightSignLabel?: string
  footerNote?: string
  showAttendance?: boolean
  showBankDetails?: boolean
  showTaxDetails?: boolean
  showQrCode?: boolean
  showAmountInWords?: boolean
  showWatermark?: boolean
  watermarkText?: string
  // ── TYPOGRAPHY & TEXT SIZES (in px) ──
  schoolNameSize?: number // default 18
  addressSize?: number // default 11
  bodySize?: number // default 12
  slipTitleSize?: number // default 10
  netSalarySize?: number // default 24
  headerAlignment?: 'left' | 'center'
}

// Convert number to Indian currency words
export function numberToWords(num: number): string {
  const a = [
    '', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ', 'Ten ',
    'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen '
  ]
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']

  const n = Math.floor(Math.abs(num))
  if (n === 0) return 'Zero Rupees Only'

  function inWords(nVal: number): string {
    let str = ''
    if (nVal >= 10000000) {
      str += inWords(Math.floor(nVal / 10000000)) + 'Crore '
      nVal %= 10000000
    }
    if (nVal >= 100000) {
      str += inWords(Math.floor(nVal / 100000)) + 'Lakh '
      nVal %= 100000
    }
    if (nVal >= 1000) {
      str += inWords(Math.floor(nVal / 1000)) + 'Thousand '
      nVal %= 1000
    }
    if (nVal >= 100) {
      str += inWords(Math.floor(nVal / 100)) + 'Hundred '
      nVal %= 100
    }
    if (nVal > 0) {
      if (str !== '') str += 'and '
      if (nVal < 20) {
        str += a[nVal]
      } else {
        str += b[Math.floor(nVal / 10)] + ' ' + a[nVal % 10]
      }
    }
    return str
  }

  return (inWords(n).trim() + ' Rupees Only')
}

export function formatCurrency(amt: number): string {
  return '₹' + amt.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

interface TemplateProps {
  data: PayrollSlipData
  previewMode?: boolean
  customization?: PayrollSlipCustomization
  editable?: boolean
  onUpdateCustomization?: (field: keyof PayrollSlipCustomization, val: any) => void
}

// ── Direct On-Template Text Resizing Quick Bar ──
export function PayrollOnTemplateSizingBar({
  schoolNameSize,
  slipTitleSize,
  addressSize,
  bodySize,
  netSalarySize,
  onUpdateCustomization
}: {
  schoolNameSize: number
  slipTitleSize: number
  addressSize: number
  bodySize: number
  netSalarySize: number
  onUpdateCustomization?: (field: keyof PayrollSlipCustomization, val: any) => void
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 p-2 mb-3 bg-teal-50/95 dark:bg-slate-800/95 border border-teal-200 dark:border-teal-700 rounded-xl shadow-xs print:hidden select-none">
      <div className="flex items-center gap-1.5 text-xs font-bold text-teal-900 dark:text-teal-200">
        <Type className="w-3.5 h-3.5 text-teal-600" />
        <span>Resize Text on Template:</span>
      </div>
      <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
        {/* Institute Name */}
        <div className="flex items-center gap-1 bg-white dark:bg-slate-700 px-2 py-0.5 rounded-lg border border-slate-200 dark:border-slate-600 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">Institute:</span>
          <button
            type="button"
            onClick={() => onUpdateCustomization?.('schoolNameSize', Math.max(12, schoolNameSize - 1))}
            className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-600 hover:bg-slate-200 text-slate-800 dark:text-slate-100 font-black text-[10px] flex items-center justify-center cursor-pointer shadow-2xs"
            title="Make Institute Name smaller (A-)"
          >
            A-
          </button>
          <span className="font-mono text-[10.5px] font-black text-teal-600 min-w-5 text-center">{schoolNameSize}px</span>
          <button
            type="button"
            onClick={() => onUpdateCustomization?.('schoolNameSize', Math.min(32, schoolNameSize + 1))}
            className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-600 hover:bg-slate-200 text-slate-800 dark:text-slate-100 font-black text-[10px] flex items-center justify-center cursor-pointer shadow-2xs"
            title="Make Institute Name bigger (A+)"
          >
            A+
          </button>
        </div>

        {/* Slip Title */}
        <div className="flex items-center gap-1 bg-white dark:bg-slate-700 px-2 py-0.5 rounded-lg border border-slate-200 dark:border-slate-600 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">Title:</span>
          <button
            type="button"
            onClick={() => onUpdateCustomization?.('slipTitleSize', Math.max(8, slipTitleSize - 1))}
            className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-600 hover:bg-slate-200 text-slate-800 dark:text-slate-100 font-black text-[10px] flex items-center justify-center cursor-pointer shadow-2xs"
            title="Make Slip Title smaller (A-)"
          >
            A-
          </button>
          <span className="font-mono text-[10.5px] font-black text-teal-600 min-w-5 text-center">{slipTitleSize}px</span>
          <button
            type="button"
            onClick={() => onUpdateCustomization?.('slipTitleSize', Math.min(20, slipTitleSize + 1))}
            className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-600 hover:bg-slate-200 text-slate-800 dark:text-slate-100 font-black text-[10px] flex items-center justify-center cursor-pointer shadow-2xs"
            title="Make Slip Title bigger (A+)"
          >
            A+
          </button>
        </div>

        {/* Address */}
        <div className="flex items-center gap-1 bg-white dark:bg-slate-700 px-2 py-0.5 rounded-lg border border-slate-200 dark:border-slate-600 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">Address:</span>
          <button
            type="button"
            onClick={() => onUpdateCustomization?.('addressSize', Math.max(8, addressSize - 1))}
            className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-600 hover:bg-slate-200 text-slate-800 dark:text-slate-100 font-black text-[10px] flex items-center justify-center cursor-pointer shadow-2xs"
            title="Make Address smaller (A-)"
          >
            A-
          </button>
          <span className="font-mono text-[10.5px] font-black text-teal-600 min-w-5 text-center">{addressSize}px</span>
          <button
            type="button"
            onClick={() => onUpdateCustomization?.('addressSize', Math.min(18, addressSize + 1))}
            className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-600 hover:bg-slate-200 text-slate-800 dark:text-slate-100 font-black text-[10px] flex items-center justify-center cursor-pointer shadow-2xs"
            title="Make Address bigger (A+)"
          >
            A+
          </button>
        </div>

        {/* Body Text */}
        <div className="flex items-center gap-1 bg-white dark:bg-slate-700 px-2 py-0.5 rounded-lg border border-slate-200 dark:border-slate-600 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">Body:</span>
          <button
            type="button"
            onClick={() => onUpdateCustomization?.('bodySize', Math.max(9, bodySize - 1))}
            className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-600 hover:bg-slate-200 text-slate-800 dark:text-slate-100 font-black text-[10px] flex items-center justify-center cursor-pointer shadow-2xs"
            title="Make Body Text smaller (A-)"
          >
            A-
          </button>
          <span className="font-mono text-[10.5px] font-black text-teal-600 min-w-5 text-center">{bodySize}px</span>
          <button
            type="button"
            onClick={() => onUpdateCustomization?.('bodySize', Math.min(16, bodySize + 1))}
            className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-600 hover:bg-slate-200 text-slate-800 dark:text-slate-100 font-black text-[10px] flex items-center justify-center cursor-pointer shadow-2xs"
            title="Make Body Text bigger (A+)"
          >
            A+
          </button>
        </div>

        {/* Net Salary Amount */}
        <div className="flex items-center gap-1 bg-white dark:bg-slate-700 px-2 py-0.5 rounded-lg border border-slate-200 dark:border-slate-600 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">Net Salary:</span>
          <button
            type="button"
            onClick={() => onUpdateCustomization?.('netSalarySize', Math.max(16, netSalarySize - 1))}
            className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-600 hover:bg-slate-200 text-slate-800 dark:text-slate-100 font-black text-[10px] flex items-center justify-center cursor-pointer shadow-2xs"
            title="Make Net Salary smaller (A-)"
          >
            A-
          </button>
          <span className="font-mono text-[10.5px] font-black text-teal-600 min-w-5 text-center">{netSalarySize}px</span>
          <button
            type="button"
            onClick={() => onUpdateCustomization?.('netSalarySize', Math.min(36, netSalarySize + 1))}
            className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-600 hover:bg-slate-200 text-slate-800 dark:text-slate-100 font-black text-[10px] flex items-center justify-center cursor-pointer shadow-2xs"
            title="Make Net Salary bigger (A+)"
          >
            A+
          </button>
        </div>
      </div>
    </div>
  )
}

// Helper to calculate lighter color tint with alpha
function hexToRgba(hex: string, alpha: number): string {
  const cleanHex = hex.replace('#', '')
  if (cleanHex.length !== 6) return `rgba(13, 148, 136, ${alpha})`
  const r = parseInt(cleanHex.substring(0, 2), 16)
  const g = parseInt(cleanHex.substring(2, 4), 16)
  const b = parseInt(cleanHex.substring(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

// Helper for proportional sizing between preview thumbnails and full print
function getTypography(customization: PayrollSlipCustomization, previewMode: boolean) {
  const rawSchool = customization.schoolNameSize || 18
  const schoolNameSize = previewMode ? Math.max(11, Math.round(rawSchool * 0.72)) : rawSchool

  const rawAddress = customization.addressSize || 11
  const addressSize = previewMode ? Math.max(8, Math.round(rawAddress * 0.75)) : rawAddress

  const rawBody = customization.bodySize || 12
  const bodySize = previewMode ? Math.max(9, Math.round(rawBody * 0.75)) : rawBody

  const rawTitle = customization.slipTitleSize || 10
  const slipTitleSize = previewMode ? Math.max(8, Math.round(rawTitle * 0.8)) : rawTitle

  const rawNet = customization.netSalarySize || 24
  const netSalarySize = previewMode ? Math.max(15, Math.round(rawNet * 0.75)) : rawNet

  return { schoolNameSize, addressSize, bodySize, slipTitleSize, netSalarySize }
}

// ─────────────────────────────────────────────────────────────────────────────
// ── TEMPLATE 1: MODERN CORPORATE (TEAL & SLATE ACCENTS) ──────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export function TemplateModernTeal({ data, previewMode = false, customization = {}, editable = false, onUpdateCustomization }: TemplateProps) {
  const primary = customization.primaryColor || '#0d9488'
  const schoolName = customization.schoolName || data.schoolName || 'COSMOPOLITAN INSTITUTE OF ACADEMICS'
  const schoolAddress = customization.schoolAddress || data.schoolAddress || 'Campus Avenue, Sector 14, Educational Enclave, New Delhi - 110001'
  const affiliation = customization.schoolAffiliation || data.schoolAffiliation || 'Affiliated to CBSE, New Delhi • Affiliation No. 2130894'
  const slipTitle = customization.slipTitle || 'Monthly Salary Slip'
  const leftSign = customization.leftSignLabel || 'Authorized Signatory / Principal'
  const rightSign = customization.rightSignLabel || 'Employee Signature / Acknowledgement'
  const footerNote = customization.footerNote || ''
  const isCentered = customization.headerAlignment === 'center'

  const { schoolNameSize, addressSize, bodySize, slipTitleSize, netSalarySize } = getTypography(customization, previewMode)

  const showAttendance = customization.showAttendance !== false
  const showBank = customization.showBankDetails !== false
  const showInWords = customization.showAmountInWords !== false
  const showWatermark = customization.showWatermark === true
  const watermarkText = customization.watermarkText || 'PAID'

  const basic = data.basicSalary || 0
  const gross = data.grossSalary || basic
  const allowance = Math.max(0, gross - basic)
  const hra = data.hra !== undefined ? data.hra : Math.round(allowance * 0.6)
  const da = data.da !== undefined ? data.da : Math.round(allowance * 0.4)

  const leaveDed = data.leaveDeduction || 0
  const pf = data.pfDeduction || 0
  const tax = data.taxDeduction || 0
  const totalDed = data.totalDeductions || (leaveDed + pf + tax)
  const net = data.netSalary || Math.max(0, gross - totalDed)

  return (
    <div 
      className={`bg-white text-slate-800 rounded-2xl border border-slate-200 overflow-hidden shadow-xs print:shadow-none print:border-none relative ${previewMode ? 'p-4' : 'p-6 sm:p-8'}`}
      style={{ fontSize: `${bodySize}px` }}
    >
      {/* Optional Watermark */}
      {showWatermark && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0 opacity-[0.06] select-none">
          <span className="text-7xl sm:text-8xl font-black uppercase tracking-widest transform -rotate-25" style={{ color: primary }}>
            {watermarkText}
          </span>
        </div>
      )}

      {/* Header Banner */}
      <div className="relative pb-4 mb-4" style={{ borderBottom: `3px solid ${primary}` }}>
        <div className={`flex flex-col sm:flex-row ${isCentered ? 'items-center text-center' : 'sm:items-center justify-between'} gap-3`}>
          <div className={`flex ${isCentered ? 'flex-col items-center text-center' : 'items-center'} gap-3`}>
            <div 
              className="w-11 h-11 rounded-xl text-white flex items-center justify-center font-black text-xl shadow-sm shrink-0"
              style={{ backgroundColor: primary }}
            >
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <LiveEditableText
                value={schoolName}
                onSave={(val: string) => onUpdateCustomization?.('schoolName', val)}
                editable={editable}
                className="font-black text-slate-900 tracking-tight uppercase leading-tight"
                style={{ fontSize: `${schoolNameSize}px` }}
                fontSizeControl={
                  editable && onUpdateCustomization
                    ? {
                        value: customization.schoolNameSize || 18,
                        onChange: (val: string) => onUpdateCustomization('schoolNameSize', Number(val)),
                        label: 'Institute Name'
                      }
                    : undefined
                }
              />
              <LiveEditableText
                value={schoolAddress}
                onSave={(val: string) => onUpdateCustomization?.('schoolAddress', val)}
                editable={editable}
                className="text-slate-500 font-medium leading-tight mt-0.5"
                style={{ fontSize: `${addressSize}px` }}
                fontSizeControl={
                  editable && onUpdateCustomization
                    ? {
                        value: customization.addressSize || 11,
                        onChange: (val: string) => onUpdateCustomization('addressSize', Number(val)),
                        label: 'Address'
                      }
                    : undefined
                }
              />
              <LiveEditableText
                value={affiliation}
                onSave={(val: string) => onUpdateCustomization?.('schoolAffiliation', val)}
                editable={editable}
                className="font-bold mt-0.5"
                style={{ color: primary, fontSize: `${Math.max(8, addressSize - 1)}px` }}
              />
              {(customization.schoolPhone || customization.schoolEmail) && (
                <p className="text-slate-400 mt-0.5" style={{ fontSize: `${Math.max(8, addressSize - 2)}px` }}>
                  {[customization.schoolPhone, customization.schoolEmail].filter(Boolean).join(' • ')}
                </p>
              )}
            </div>
          </div>

          <div className={`${isCentered ? 'text-center' : 'sm:text-right'} shrink-0`}>
            <LiveEditableText
              value={slipTitle}
              onSave={(val: string) => onUpdateCustomization?.('slipTitle', val)}
              editable={editable}
              className="px-3 py-1 rounded-full font-black uppercase tracking-wider inline-block mb-1 border"
              style={{ 
                backgroundColor: hexToRgba(primary, 0.1),
                color: primary,
                borderColor: hexToRgba(primary, 0.3),
                fontSize: `${slipTitleSize}px`
              }}
              fontSizeControl={
                editable && onUpdateCustomization
                  ? {
                      value: customization.slipTitleSize || 10,
                      onChange: (val: string) => onUpdateCustomization('slipTitleSize', Number(val)),
                      label: 'Slip Title'
                    }
                  : undefined
              }
            />
            <div className="font-black text-slate-800" style={{ fontSize: `${bodySize}px` }}>
              Period: {data.monthYear}
            </div>
          </div>
        </div>
      </div>

      {/* Employee Details Matrix */}
      <div className="bg-slate-50 rounded-xl p-3 sm:p-4 border border-slate-200 mb-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <span className="text-[10px] text-slate-400 font-bold uppercase block">Employee Name</span>
            <span className="font-black text-slate-900">{data.employeeName}</span>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-bold uppercase block">Employee ID</span>
            <span className="font-bold text-slate-800">{data.employeeId || 'EMP-1042'}</span>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-bold uppercase block">Designation</span>
            <span className="font-bold text-slate-800">{data.designation || data.role || 'Faculty'}</span>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 font-bold uppercase block">Department</span>
            <span className="font-bold text-slate-800">{data.department || 'Academics'}</span>
          </div>
        </div>

        {/* Bank & Tax Info */}
        {showBank && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3 pt-3 border-t border-slate-200">
            <div>
              <span className="text-[10px] text-slate-400 font-bold uppercase block">Bank Name</span>
              <span className="font-bold text-slate-700">{data.bankName || 'HDFC Bank Ltd'}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 font-bold uppercase block">Bank Account No.</span>
              <span className="font-mono font-bold text-slate-700">{data.accountNo || '•••• •••• 9284'}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 font-bold uppercase block">PAN / UAN No.</span>
              <span className="font-mono text-slate-700">{data.panNo || 'ABCDE1234F'}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 font-bold uppercase block">Payment Status</span>
              <span className="font-black text-emerald-600">● {data.status}</span>
            </div>
          </div>
        )}
      </div>

      {/* Attendance & Leave Quick Metric Row */}
      {showAttendance && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center mb-4">
          <div className="bg-slate-100 p-2 rounded-lg border border-slate-200">
            <span className="text-[9px] text-slate-500 font-bold block uppercase">Total Days</span>
            <span className="font-black text-slate-800">{data.totalDays}</span>
          </div>
          <div className="bg-emerald-50 p-2 rounded-lg border border-emerald-200">
            <span className="text-[9px] text-emerald-700 font-bold block uppercase">Present Days</span>
            <span className="font-black text-emerald-800">{data.presentDays}</span>
          </div>
          <div className="bg-indigo-50 p-2 rounded-lg border border-indigo-200">
            <span className="text-[9px] text-indigo-700 font-bold block uppercase">Paid Leave</span>
            <span className="font-black text-indigo-800">{data.paidLeave}</span>
          </div>
          <div className="bg-rose-50 p-2 rounded-lg border border-rose-200">
            <span className="text-[9px] text-rose-700 font-bold block uppercase">Absent / LWP</span>
            <span className="font-black text-rose-800">{data.absentDays ?? Math.max(0, data.totalDays - (data.presentDays + data.paidLeave))}</span>
          </div>
          <div 
            className="p-2 rounded-lg border"
            style={{ 
              backgroundColor: hexToRgba(primary, 0.1),
              borderColor: hexToRgba(primary, 0.3)
            }}
          >
            <span className="text-[9px] font-bold block uppercase" style={{ color: primary }}>Paid Days</span>
            <span className="font-black" style={{ color: primary }}>{data.paidDays}</span>
          </div>
        </div>
      )}

      {/* Two-Column Earnings & Deductions Table */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        {/* Earnings */}
        <div className="border border-slate-200 rounded-xl overflow-hidden">
          <div className="bg-slate-100 px-3.5 py-2 font-black text-slate-800 uppercase tracking-wider flex justify-between border-b" style={{ fontSize: `${Math.max(9, bodySize - 1)}px` }}>
            <span>Earnings Head</span>
            <span>Amount (₹)</span>
          </div>
          <div className="p-3 space-y-1.5 font-medium text-slate-600">
            <div className="flex justify-between">
              <span>Basic Salary</span>
              <span className="font-bold text-slate-800">{formatCurrency(basic)}</span>
            </div>
            <div className="flex justify-between">
              <span>House Rent Allowance (HRA)</span>
              <span>{formatCurrency(hra)}</span>
            </div>
            <div className="flex justify-between">
              <span>Dearness Allowance (DA)</span>
              <span>{formatCurrency(da)}</span>
            </div>
            <div className="pt-2 border-t flex justify-between font-black text-slate-900">
              <span>Gross Earnings</span>
              <span style={{ color: primary }}>{formatCurrency(gross)}</span>
            </div>
          </div>
        </div>

        {/* Deductions */}
        <div className="border border-slate-200 rounded-xl overflow-hidden">
          <div className="bg-slate-100 px-3.5 py-2 font-black text-slate-800 uppercase tracking-wider flex justify-between border-b" style={{ fontSize: `${Math.max(9, bodySize - 1)}px` }}>
            <span>Deductions Head</span>
            <span>Amount (₹)</span>
          </div>
          <div className="p-3 space-y-1.5 font-medium text-slate-600">
            <div className="flex justify-between text-rose-600">
              <span>Leave / Absent Deduction</span>
              <span>{formatCurrency(leaveDed)}</span>
            </div>
            <div className="flex justify-between">
              <span>Provident Fund (PF)</span>
              <span>{formatCurrency(pf)}</span>
            </div>
            <div className="flex justify-between">
              <span>TDS / Professional Tax</span>
              <span>{formatCurrency(tax)}</span>
            </div>
            <div className="pt-2 border-t flex justify-between font-black text-rose-600">
              <span>Total Deductions</span>
              <span>{formatCurrency(totalDed)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Net Pay Banner */}
      <div 
        className="rounded-xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 border-2"
        style={{ 
          backgroundColor: hexToRgba(primary, 0.08),
          borderColor: primary
        }}
      >
        <div>
          <span className="text-[10px] font-black uppercase tracking-wider block" style={{ color: primary }}>
            Net Take-Home Salary
          </span>
          <div className="font-black" style={{ color: primary, fontSize: `${netSalarySize}px` }}>
            {formatCurrency(net)}
          </div>
          {showInWords && (
            <p className="font-bold italic mt-0.5 opacity-90" style={{ color: primary, fontSize: `${Math.max(9, addressSize - 1)}px` }}>
              In Words: {numberToWords(net)}
            </p>
          )}
        </div>
        {data.transactionId && (
          <div className="sm:text-right font-medium" style={{ color: primary, fontSize: `${addressSize}px` }}>
            <div>Mode: <strong className="font-bold">{data.paymentMethod || 'Bank Transfer'}</strong></div>
            <div className="font-mono text-[10px] opacity-80">Ref: {data.transactionId}</div>
            {data.paymentDate && <div className="text-[10px] text-slate-500">Date: {data.paymentDate}</div>}
          </div>
        )}
      </div>

      {/* Footer Note */}
      {footerNote && (
        <div className="text-center text-slate-500 italic pb-3" style={{ fontSize: `${Math.max(8, addressSize - 1)}px` }}>
          {footerNote}
        </div>
      )}

      {/* Signatures & Footer */}
      <div className="pt-4 border-t border-slate-200 grid grid-cols-2 gap-8 text-center font-bold text-slate-500" style={{ fontSize: `${Math.max(9, addressSize - 1)}px` }}>
        <div className="pt-6 border-t border-dashed border-slate-300">
          {leftSign}
        </div>
        <div className="pt-6 border-t border-dashed border-slate-300">
          {rightSign}
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// ── TEMPLATE 2: CLASSIC NAVY & GOLD INSTITUTIONAL CREST ──────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export function TemplateClassicNavy({ data, previewMode = false, customization = {}, editable = false, onUpdateCustomization }: TemplateProps) {
  const primary = customization.primaryColor || '#172554' // deep navy
  const accent = customization.accentColor || '#fbbf24' // gold
  const schoolName = customization.schoolName || data.schoolName || 'COSMOPOLITAN INSTITUTE OF ACADEMICS'
  const schoolAddress = customization.schoolAddress || data.schoolAddress || 'Campus Avenue, Sector 14, Educational Enclave, New Delhi - 110001'
  const affiliation = customization.schoolAffiliation || data.schoolAffiliation || 'Affiliated to CBSE Board • Affiliation No. 2130894'
  const slipTitle = customization.slipTitle || 'Official Salary Slip'
  const leftSign = customization.leftSignLabel || 'Prepared By: Finance Desk'
  const rightSign = customization.rightSignLabel || 'Director / Principal Sign'
  const footerNote = customization.footerNote || ''
  const isCentered = customization.headerAlignment === 'center'

  const { schoolNameSize, addressSize, bodySize, slipTitleSize, netSalarySize } = getTypography(customization, previewMode)

  const showAttendance = customization.showAttendance !== false
  const showBank = customization.showBankDetails !== false
  const showInWords = customization.showAmountInWords !== false
  const showWatermark = customization.showWatermark === true
  const watermarkText = customization.watermarkText || 'PAID'

  const basic = data.basicSalary || 0
  const gross = data.grossSalary || basic
  const allowance = Math.max(0, gross - basic)
  const leaveDed = data.leaveDeduction || 0
  const totalDed = data.totalDeductions || leaveDed
  const net = data.netSalary || Math.max(0, gross - totalDed)

  return (
    <div 
      className={`bg-white text-slate-900 rounded-2xl border-2 overflow-hidden shadow-xs print:shadow-none relative ${previewMode ? 'p-3' : 'p-6 sm:p-8'}`}
      style={{ borderColor: primary, fontSize: `${bodySize}px` }}
    >
      {/* Optional Watermark */}
      {showWatermark && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0 opacity-[0.06] select-none">
          <span className="text-7xl sm:text-8xl font-black uppercase tracking-widest transform -rotate-25" style={{ color: primary }}>
            {watermarkText}
          </span>
        </div>
      )}

      {/* Formal Header */}
      <div 
        className="text-white -m-6 sm:-m-8 p-5 sm:p-6 mb-6"
        style={{ 
          backgroundColor: primary,
          borderBottom: `4px solid ${accent}`
        }}
      >
        <div className={`flex flex-col sm:flex-row ${isCentered ? 'items-center text-center' : 'sm:items-center justify-between'} gap-3`}>
          <div className={`flex ${isCentered ? 'flex-col items-center text-center' : 'items-center'} gap-3`}>
            <div 
              className="w-11 h-11 rounded-full border-2 bg-white/10 flex items-center justify-center font-black text-lg shadow-inner shrink-0"
              style={{ borderColor: accent, color: accent }}
            >
              <Award className="w-5 h-5" style={{ color: accent }} />
            </div>
            <div>
              <LiveEditableText
                value={schoolName}
                onSave={(val: string) => onUpdateCustomization?.('schoolName', val)}
                editable={editable}
                className="font-serif font-black tracking-wider uppercase leading-tight"
                style={{ color: accent, fontSize: `${schoolNameSize}px` }}
                fontSizeControl={
                  editable && onUpdateCustomization
                    ? {
                        value: customization.schoolNameSize || 18,
                        onChange: (val: string) => onUpdateCustomization('schoolNameSize', Number(val)),
                        label: 'Institute Name'
                      }
                    : undefined
                }
              />
              <LiveEditableText
                value={schoolAddress}
                onSave={(val: string) => onUpdateCustomization?.('schoolAddress', val)}
                editable={editable}
                className="text-indigo-100/90 font-medium leading-tight mt-0.5"
                style={{ fontSize: `${addressSize}px` }}
                fontSizeControl={
                  editable && onUpdateCustomization
                    ? {
                        value: customization.addressSize || 11,
                        onChange: (val: string) => onUpdateCustomization('addressSize', Number(val)),
                        label: 'Address'
                      }
                    : undefined
                }
              />
              <LiveEditableText
                value={affiliation}
                onSave={(val: string) => onUpdateCustomization?.('schoolAffiliation', val)}
                editable={editable}
                className="font-semibold opacity-90 mt-0.5"
                style={{ fontSize: `${Math.max(8, addressSize - 1)}px` }}
              />
              {(customization.schoolPhone || customization.schoolEmail) && (
                <p className="text-indigo-200 mt-0.5" style={{ fontSize: `${Math.max(8, addressSize - 2)}px` }}>
                  {[customization.schoolPhone, customization.schoolEmail].filter(Boolean).join(' • ')}
                </p>
              )}
            </div>
          </div>
          <div className={`${isCentered ? 'text-center' : 'sm:text-right'} shrink-0`}>
            <LiveEditableText
              value={slipTitle}
              onSave={(val: string) => onUpdateCustomization?.('slipTitle', val)}
              editable={editable}
              className="px-3 py-1 rounded font-black uppercase tracking-wider inline-block shadow-sm"
              style={{ 
                backgroundColor: accent, 
                color: primary,
                fontSize: `${slipTitleSize}px` 
              }}
              fontSizeControl={
                editable && onUpdateCustomization
                  ? {
                      value: customization.slipTitleSize || 10,
                      onChange: (val: string) => onUpdateCustomization('slipTitleSize', Number(val)),
                      label: 'Slip Title'
                    }
                  : undefined
              }
            />
            <div className="font-mono text-indigo-100 text-xs mt-1">
              For: {data.monthYear}
            </div>
          </div>
        </div>
      </div>

      {/* Employee & Bank Info Grid with Classical Lines */}
      <div className="mt-4 border border-slate-300 divide-y divide-slate-300 mb-4" style={{ fontSize: `${bodySize}px` }}>
        <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-slate-300 p-2.5 bg-slate-50 font-semibold">
          <div><span className="text-[10px] text-slate-500 uppercase block font-bold">Staff Name:</span><strong className="font-bold text-slate-900">{data.employeeName}</strong></div>
          <div className="pl-2.5"><span className="text-[10px] text-slate-500 uppercase block font-bold">Staff Code:</span>{data.employeeId || 'EMP-1042'}</div>
          <div className="pl-2.5"><span className="text-[10px] text-slate-500 uppercase block font-bold">Role:</span>{data.designation || data.role || 'Teacher'}</div>
          <div className="pl-2.5"><span className="text-[10px] text-slate-500 uppercase block font-bold">Department:</span>{data.department || 'Academic'}</div>
        </div>
        {showBank && (
          <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-slate-300 p-2.5 font-semibold">
            <div><span className="text-[10px] text-slate-500 uppercase block font-bold">Bank Name:</span>{data.bankName || 'State Bank of India'}</div>
            <div className="pl-2.5"><span className="text-[10px] text-slate-500 uppercase block font-bold">A/C Number:</span><span className="font-mono">{data.accountNo || 'XXXXXX4892'}</span></div>
            <div className="pl-2.5"><span className="text-[10px] text-slate-500 uppercase block font-bold">Days in Month:</span>{data.totalDays} Days</div>
            <div className="pl-2.5"><span className="text-[10px] text-slate-500 uppercase block font-bold">Paid Days:</span><strong className="font-black" style={{ color: primary }}>{data.paidDays} Days</strong></div>
          </div>
        )}
      </div>

      {/* Classical Bordered Table */}
      <div className="border mb-4 overflow-hidden" style={{ borderColor: primary }}>
        <div 
          className="grid grid-cols-2 text-white font-black uppercase tracking-wider py-2 px-3"
          style={{ backgroundColor: primary, fontSize: `${Math.max(9, bodySize - 1)}px` }}
        >
          <div>Earnings Breakdown</div>
          <div className="text-right">Deductions Breakdown</div>
        </div>
        <div className="grid grid-cols-2 divide-x p-3 font-medium leading-relaxed" style={{ borderColor: primary }}>
          <div className="space-y-1.5 pr-3">
            <div className="flex justify-between"><span>Basic Pay</span><span className="font-bold">{formatCurrency(basic)}</span></div>
            <div className="flex justify-between text-slate-600"><span>Special Allowance</span><span>{formatCurrency(allowance)}</span></div>
            <div className="flex justify-between text-slate-600"><span>HRA / Other</span><span>₹0.00</span></div>
            <div className="pt-2 border-t border-slate-300 flex justify-between font-black" style={{ color: primary }}>
              <span>Gross Earnings (A)</span>
              <span>{formatCurrency(gross)}</span>
            </div>
          </div>
          <div className="space-y-1.5 pl-3">
            <div className="flex justify-between text-rose-700"><span>Leave / Absent Deduction</span><span>{formatCurrency(leaveDed)}</span></div>
            <div className="flex justify-between text-slate-600"><span>Provident Fund</span><span>₹0.00</span></div>
            <div className="flex justify-between text-slate-600"><span>Professional Tax</span><span>₹0.00</span></div>
            <div className="pt-2 border-t border-slate-300 flex justify-between font-black text-rose-700">
              <span>Total Deductions (B)</span>
              <span>{formatCurrency(totalDed)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Grand Net Payable Banner with Accent Border */}
      <div 
        className="text-white p-4 rounded-xl flex items-center justify-between mb-4 border"
        style={{ 
          backgroundColor: primary,
          borderColor: accent
        }}
      >
        <div>
          <span className="text-[10px] uppercase tracking-widest font-bold block" style={{ color: accent }}>
            Net Salary Payable (A - B)
          </span>
          <div className="font-black text-white font-mono" style={{ fontSize: `${netSalarySize}px` }}>
            {formatCurrency(net)}
          </div>
          {showInWords && (
            <div className="italic mt-0.5 opacity-90 text-indigo-100" style={{ fontSize: `${Math.max(9, addressSize - 1)}px` }}>
              {numberToWords(net)}
            </div>
          )}
        </div>
        <div className="text-right">
          <span 
            className="px-3 py-1 rounded-full text-xs font-black uppercase shadow-xs"
            style={{ backgroundColor: accent, color: primary }}
          >
            {data.status}
          </span>
          {data.transactionId && (
            <div className="font-mono text-[10px] text-indigo-200 mt-1">Txn: {data.transactionId}</div>
          )}
        </div>
      </div>

      {/* Footer Note */}
      {footerNote && (
        <div className="text-center text-slate-500 italic pb-2" style={{ fontSize: `${Math.max(8, addressSize - 1)}px` }}>
          {footerNote}
        </div>
      )}

      {/* Stamp & Seal Footer */}
      <div className="pt-4 grid grid-cols-3 gap-4 text-center font-bold text-slate-600 items-end" style={{ fontSize: `${Math.max(8, addressSize - 1)}px` }}>
        <div className="border-t border-slate-400 pt-2">
          {leftSign}
        </div>
        <div className="flex flex-col items-center">
          <div 
            className="w-14 h-14 rounded-full border-2 border-dashed flex items-center justify-center text-[8px] font-black uppercase text-center leading-tight"
            style={{ borderColor: primary, color: primary }}
          >
            INSTITUTE<br/>SEAL
          </div>
        </div>
        <div className="border-t border-slate-400 pt-2">
          {rightSign}
        </div>
      </div>

    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// ── TEMPLATE 3: EXECUTIVE MINIMALIST (WITH VERIFICATION BARCODE / QR) ────────
// ─────────────────────────────────────────────────────────────────────────────
export function TemplateMinimalistQr({ data, previewMode = false, customization = {}, editable = false, onUpdateCustomization }: TemplateProps) {
  const primary = customization.primaryColor || '#0f172a' // slate-900
  const accent = customization.accentColor || '#10b981' // emerald
  const schoolName = customization.schoolName || data.schoolName || 'COSMOPOLITAN INSTITUTE OF ACADEMICS'
  const schoolAddress = customization.schoolAddress || data.schoolAddress || 'Campus Avenue, Sector 14, Educational Enclave, New Delhi - 110001'
  const slipTitle = customization.slipTitle || 'Salary Slip Document'
  const leftSign = customization.leftSignLabel || 'Authorized Signatory'
  const rightSign = customization.rightSignLabel || 'Staff Signatory'
  const footerNote = customization.footerNote || ''

  const { schoolNameSize, addressSize, bodySize, slipTitleSize, netSalarySize } = getTypography(customization, previewMode)

  const showAttendance = customization.showAttendance !== false
  const showQr = customization.showQrCode !== false
  const showInWords = customization.showAmountInWords !== false
  const showWatermark = customization.showWatermark === true
  const watermarkText = customization.watermarkText || 'PAID'

  const basic = data.basicSalary || 0
  const gross = data.grossSalary || basic
  const allowance = Math.max(0, gross - basic)
  const leaveDed = data.leaveDeduction || 0
  const totalDed = data.totalDeductions || leaveDed
  const net = data.netSalary || Math.max(0, gross - totalDed)

  return (
    <div 
      className={`bg-white text-slate-800 rounded-2xl border border-slate-300 p-6 sm:p-8 space-y-4 font-sans shadow-xs print:shadow-none print:border-none relative`}
      style={{ fontSize: `${bodySize}px` }}
    >
      {/* Optional Watermark */}
      {showWatermark && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0 opacity-[0.06] select-none">
          <span className="text-7xl sm:text-8xl font-black uppercase tracking-widest transform -rotate-25" style={{ color: primary }}>
            {watermarkText}
          </span>
        </div>
      )}

      {/* Top Header with Barcode / QR */}
      <div className="flex items-start justify-between border-b pb-4">
        <div>
          <LiveEditableText
            value={slipTitle}
            onSave={(val: string) => onUpdateCustomization?.('slipTitle', val)}
            editable={editable}
            className="font-mono tracking-widest text-slate-400 uppercase block mb-0.5"
            style={{ fontSize: `${slipTitleSize}px` }}
            fontSizeControl={
              editable && onUpdateCustomization
                ? {
                    value: customization.slipTitleSize || 10,
                    onChange: (val: string) => onUpdateCustomization('slipTitleSize', Number(val)),
                    label: 'Slip Title'
                  }
                : undefined
            }
          />
          <LiveEditableText
            value={schoolName}
            onSave={(val: string) => onUpdateCustomization?.('schoolName', val)}
            editable={editable}
            className="font-black text-slate-900 tracking-tight leading-tight"
            style={{ fontSize: `${schoolNameSize}px` }}
            fontSizeControl={
              editable && onUpdateCustomization
                ? {
                    value: customization.schoolNameSize || 18,
                    onChange: (val: string) => onUpdateCustomization('schoolNameSize', Number(val)),
                    label: 'Institute Name'
                  }
                : undefined
            }
          />
          <LiveEditableText
            value={schoolAddress}
            onSave={(val: string) => onUpdateCustomization?.('schoolAddress', val)}
            editable={editable}
            className="text-slate-500 mt-0.5"
            style={{ fontSize: `${addressSize}px` }}
            fontSizeControl={
              editable && onUpdateCustomization
                ? {
                    value: customization.addressSize || 11,
                    onChange: (val: string) => onUpdateCustomization('addressSize', Number(val)),
                    label: 'Address'
                  }
                : undefined
            }
          />
          <p className="text-slate-400 mt-0.5" style={{ fontSize: `${Math.max(8, addressSize - 1)}px` }}>
            Pay Cycle: <strong className="text-slate-700 font-bold">{data.monthYear}</strong>
          </p>
        </div>
        {showQr && (
          <div className="flex flex-col items-end gap-1">
            <div className="w-14 h-14 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-center text-slate-700">
              <QrCode className="w-10 h-10 stroke-[1.5]" style={{ color: primary }} />
            </div>
            <span className="font-mono text-[9px] text-slate-400">DOC-VERIFIED</span>
          </div>
        )}
      </div>

      {/* Clean Metadata Rows */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-2 border-b border-slate-100">
        <div>
          <span className="text-[10px] text-slate-400 font-bold block">STAFF NAME</span>
          <span className="font-black text-slate-900">{data.employeeName}</span>
        </div>
        <div>
          <span className="text-[10px] text-slate-400 font-bold block">EMPLOYEE ID</span>
          <span className="font-mono font-bold text-slate-800">{data.employeeId || 'EMP-1042'}</span>
        </div>
        <div>
          <span className="text-[10px] text-slate-400 font-bold block">ROLE &amp; DEPT</span>
          <span className="font-bold text-slate-800">{data.designation || data.role} ({data.department || 'General'})</span>
        </div>
        <div>
          <span className="text-[10px] text-slate-400 font-bold block">TOTAL / PAID DAYS</span>
          <span className="font-black text-slate-900">{data.totalDays} / {data.paidDays} Days</span>
        </div>
      </div>

      {/* Side by Side Line Table */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div>
          <h3 
            className="font-black uppercase tracking-wider pb-1 border-b"
            style={{ color: primary, borderColor: primary, fontSize: `${Math.max(9, bodySize - 1)}px` }}
          >
            Earnings
          </h3>
          <div className="divide-y divide-slate-100 py-1 text-slate-600 font-medium">
            <div className="flex justify-between py-1.5"><span>Basic Pay</span><span className="font-bold text-slate-800">{formatCurrency(basic)}</span></div>
            <div className="flex justify-between py-1.5"><span>Special Allowance</span><span>{formatCurrency(allowance)}</span></div>
            <div className="flex justify-between py-1.5"><span>HRA &amp; Conveyance</span><span>₹0.00</span></div>
            <div className="flex justify-between py-1.5 font-black text-slate-900 border-t border-slate-300">
              <span>Gross Earnings</span><span style={{ color: primary }}>{formatCurrency(gross)}</span>
            </div>
          </div>
        </div>

        <div>
          <h3 
            className="font-black uppercase tracking-wider pb-1 border-b"
            style={{ color: primary, borderColor: primary, fontSize: `${Math.max(9, bodySize - 1)}px` }}
          >
            Deductions
          </h3>
          <div className="divide-y divide-slate-100 py-1 text-slate-600 font-medium">
            <div className="flex justify-between py-1.5 text-rose-600"><span>Leave Deductions</span><span>{formatCurrency(leaveDed)}</span></div>
            <div className="flex justify-between py-1.5"><span>Provident Fund (PF)</span><span>₹0.00</span></div>
            <div className="flex justify-between py-1.5"><span>Tax Deductions</span><span>₹0.00</span></div>
            <div className="flex justify-between py-1.5 font-black text-rose-600 border-t border-slate-300">
              <span>Total Deductions</span><span>{formatCurrency(totalDed)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Net Pay Highlight Card */}
      <div 
        className="rounded-xl p-4 flex items-center justify-between text-white"
        style={{ backgroundColor: primary }}
      >
        <div>
          <span className="text-[10px] text-slate-300 font-mono tracking-wider uppercase block">NET DISBURSED AMOUNT</span>
          <div className="font-black font-mono" style={{ color: accent, fontSize: `${netSalarySize}px` }}>
            {formatCurrency(net)}
          </div>
          {showInWords && (
            <p className="italic mt-0.5 text-slate-300" style={{ fontSize: `${Math.max(8, addressSize - 1)}px` }}>
              {numberToWords(net)}
            </p>
          )}
        </div>
        <div className="text-right">
          <span 
            className="px-2.5 py-1 rounded font-black text-xs uppercase border"
            style={{ 
              backgroundColor: hexToRgba(accent, 0.2),
              color: accent,
              borderColor: hexToRgba(accent, 0.4)
            }}
          >
            {data.status}
          </span>
          {data.transactionId && <div className="text-[10px] font-mono text-slate-300 mt-1">{data.transactionId}</div>}
        </div>
      </div>

      {/* Footer Note */}
      {footerNote && (
        <div className="text-center text-slate-500 italic" style={{ fontSize: `${Math.max(8, addressSize - 1)}px` }}>
          {footerNote}
        </div>
      )}

      {/* Signatures */}
      <div className="pt-6 grid grid-cols-2 gap-8 text-center font-bold text-slate-400" style={{ fontSize: `${Math.max(8, addressSize - 1)}px` }}>
        <div className="border-t pt-2">{leftSign}</div>
        <div className="border-t pt-2">{rightSign}</div>
      </div>

    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// ── TEMPLATE 4: DUAL-TONE ELEGANT VOUCHER (BURGUNDY & GOLD ACCENT) ───────────
// ─────────────────────────────────────────────────────────────────────────────
export function TemplateDualToneVoucher({ data, previewMode = false, customization = {}, editable = false, onUpdateCustomization }: TemplateProps) {
  const primary = customization.primaryColor || '#4c0519' // deep burgundy
  const accent = customization.accentColor || '#f59e0b' // amber
  const schoolName = customization.schoolName || data.schoolName || 'COSMOPOLITAN INSTITUTE OF ACADEMICS'
  const schoolAddress = customization.schoolAddress || data.schoolAddress || 'Campus Avenue, Sector 14, Educational Enclave, New Delhi - 110001'
  const slipTitle = customization.slipTitle || 'SALARY VOUCHER'
  const leftSign = customization.leftSignLabel || 'Accountant Signature'
  const rightSign = customization.rightSignLabel || 'Principal / Authorized Seal'
  const footerNote = customization.footerNote || ''

  const { schoolNameSize, addressSize, bodySize, slipTitleSize, netSalarySize } = getTypography(customization, previewMode)

  const showAttendance = customization.showAttendance !== false
  const showInWords = customization.showAmountInWords !== false
  const showWatermark = customization.showWatermark === true
  const watermarkText = customization.watermarkText || 'PAID'

  const basic = data.basicSalary || 0
  const gross = data.grossSalary || basic
  const allowance = Math.max(0, gross - basic)
  const leaveDed = data.leaveDeduction || 0
  const totalDed = data.totalDeductions || leaveDed
  const net = data.netSalary || Math.max(0, gross - totalDed)

  return (
    <div 
      className={`bg-white text-slate-900 rounded-2xl border-2 p-6 sm:p-8 space-y-4 shadow-xs print:shadow-none relative`}
      style={{ borderColor: primary, fontSize: `${bodySize}px` }}
    >
      {/* Optional Watermark */}
      {showWatermark && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0 opacity-[0.06] select-none">
          <span className="text-7xl sm:text-8xl font-black uppercase tracking-widest transform -rotate-25" style={{ color: primary }}>
            {watermarkText}
          </span>
        </div>
      )}

      {/* Top Banner Ribbon */}
      <div className="flex items-center justify-between border-b-2 pb-3" style={{ borderColor: primary }}>
        <div>
          <LiveEditableText
            value={schoolName}
            onSave={(val: string) => onUpdateCustomization?.('schoolName', val)}
            editable={editable}
            className="font-serif font-black tracking-tight uppercase leading-tight"
            style={{ color: primary, fontSize: `${schoolNameSize}px` }}
            fontSizeControl={
              editable && onUpdateCustomization
                ? {
                    value: customization.schoolNameSize || 18,
                    onChange: (val: string) => onUpdateCustomization('schoolNameSize', Number(val)),
                    label: 'Institute Name'
                  }
                : undefined
            }
          />
          <LiveEditableText
            value={schoolAddress}
            onSave={(val: string) => onUpdateCustomization?.('schoolAddress', val)}
            editable={editable}
            className="text-slate-500 mt-0.5"
            style={{ fontSize: `${addressSize}px` }}
            fontSizeControl={
              editable && onUpdateCustomization
                ? {
                    value: customization.addressSize || 11,
                    onChange: (val: string) => onUpdateCustomization('addressSize', Number(val)),
                    label: 'Address'
                  }
                : undefined
            }
          />
        </div>
        <div className="text-right">
          <LiveEditableText
            value={slipTitle}
            onSave={(val: string) => onUpdateCustomization?.('slipTitle', val)}
            editable={editable}
            className="text-white font-bold px-3 py-1 rounded uppercase tracking-wider inline-block shadow-xs"
            style={{ backgroundColor: primary, fontSize: `${slipTitleSize}px` }}
            fontSizeControl={
              editable && onUpdateCustomization
                ? {
                    value: customization.slipTitleSize || 10,
                    onChange: (val: string) => onUpdateCustomization('slipTitleSize', Number(val)),
                    label: 'Slip Title'
                  }
                : undefined
            }
          />
          <div className="font-bold text-slate-700 text-xs mt-1">Period: {data.monthYear}</div>
        </div>
      </div>

      {/* Detailed 4-way info box */}
      <div 
        className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 rounded-xl border"
        style={{ 
          backgroundColor: hexToRgba(primary, 0.05),
          borderColor: hexToRgba(primary, 0.15)
        }}
      >
        <div><span className="text-[10px] text-slate-400 font-bold block uppercase">Name</span><strong className="text-slate-900">{data.employeeName}</strong></div>
        <div><span className="text-[10px] text-slate-400 font-bold block uppercase">Emp Code</span><span className="font-mono">{data.employeeId || 'EMP-1042'}</span></div>
        <div><span className="text-[10px] text-slate-400 font-bold block uppercase">Role</span><span>{data.designation || data.role}</span></div>
        <div><span className="text-[10px] text-slate-400 font-bold block uppercase">Status</span><span className="font-bold text-emerald-700">● {data.status}</span></div>
      </div>

      {/* Attendance Summary */}
      {showAttendance && (
        <div className="flex items-center justify-between px-4 py-2 rounded-lg bg-slate-50 border border-slate-200 text-center font-bold" style={{ fontSize: `${Math.max(9, bodySize - 1)}px` }}>
          <div>Total Days: <span className="font-black text-slate-900">{data.totalDays}</span></div>
          <div>Present Days: <span className="font-black text-emerald-700">{data.presentDays}</span></div>
          <div>Leaves Taken: <span className="font-black text-indigo-700">{data.paidLeave}</span></div>
          <div>Paid Days: <span className="font-black" style={{ color: primary }}>{data.paidDays}</span></div>
        </div>
      )}

      {/* Side by Side Ledger Table */}
      <div className="border rounded-xl overflow-hidden" style={{ borderColor: primary }}>
        <div 
          className="grid grid-cols-2 text-white font-black uppercase tracking-wider p-2"
          style={{ backgroundColor: primary, fontSize: `${Math.max(9, bodySize - 2)}px` }}
        >
          <div>Earnings Particulars</div>
          <div className="text-right">Deduction Particulars</div>
        </div>
        <div className="grid grid-cols-2 divide-x p-3 font-medium" style={{ borderColor: primary }}>
          <div className="space-y-1.5 pr-3">
            <div className="flex justify-between"><span>Basic Salary</span><span className="font-bold">{formatCurrency(basic)}</span></div>
            <div className="flex justify-between text-slate-600"><span>Allowances</span><span>{formatCurrency(allowance)}</span></div>
            <div className="pt-2 border-t flex justify-between font-black" style={{ color: primary }}>
              <span>Gross Pay</span>
              <span>{formatCurrency(gross)}</span>
            </div>
          </div>
          <div className="space-y-1.5 pl-3">
            <div className="flex justify-between text-rose-600"><span>Leave Deductions</span><span>{formatCurrency(leaveDed)}</span></div>
            <div className="flex justify-between text-slate-400"><span>Other Taxes</span><span>₹0.00</span></div>
            <div className="pt-2 border-t flex justify-between font-black text-rose-600">
              <span>Total Deductions</span>
              <span>{formatCurrency(totalDed)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Net Salary Amount */}
      <div 
        className="text-white p-4 rounded-xl flex items-center justify-between shadow-xs"
        style={{ backgroundColor: primary }}
      >
        <div>
          <span className="text-[10px] uppercase tracking-wider block font-bold" style={{ color: accent }}>
            NET SALARY DISBURSED
          </span>
          <div className="font-serif font-black" style={{ fontSize: `${netSalarySize}px` }}>
            {formatCurrency(net)}
          </div>
          {showInWords && (
            <p className="italic mt-0.5 opacity-90" style={{ fontSize: `${Math.max(8, addressSize - 1)}px` }}>
              {numberToWords(net)}
            </p>
          )}
        </div>
        {data.transactionId && (
          <div className="text-right text-[10px] opacity-90">
            <div>Mode: {data.paymentMethod || 'Bank Transfer'}</div>
            <div className="font-mono">Ref: {data.transactionId}</div>
          </div>
        )}
      </div>

      {/* Footer Note */}
      {footerNote && (
        <div className="text-center text-slate-500 italic pb-1" style={{ fontSize: `${Math.max(8, addressSize - 1)}px` }}>
          {footerNote}
        </div>
      )}

      {/* Signatures */}
      <div className="pt-6 grid grid-cols-2 gap-8 text-center font-bold text-slate-500" style={{ fontSize: `${Math.max(8, addressSize - 1)}px` }}>
        <div className="border-t border-slate-300 pt-2">{leftSign}</div>
        <div className="border-t border-slate-300 pt-2">{rightSign}</div>
      </div>

    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// ── MASTER PAYROLL SLIP COMPONENT ───────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export interface PayrollSlipTemplateProps {
  templateId?: number | string
  data: PayrollSlipData
  previewMode?: boolean
  customization?: PayrollSlipCustomization
  editable?: boolean
  onUpdateCustomization?: (field: keyof PayrollSlipCustomization, val: any) => void
}

export default function PayrollSlipTemplate({ 
  templateId = 1, 
  data, 
  previewMode = false,
  customization = {},
  editable = false,
  onUpdateCustomization
}: PayrollSlipTemplateProps) {
  const tId = Number(templateId) || 1

  switch (tId) {
    case 2:
      return <TemplateClassicNavy data={data} previewMode={previewMode} customization={customization} editable={editable} onUpdateCustomization={onUpdateCustomization} />
    case 3:
      return <TemplateMinimalistQr data={data} previewMode={previewMode} customization={customization} editable={editable} onUpdateCustomization={onUpdateCustomization} />
    case 4:
      return <TemplateDualToneVoucher data={data} previewMode={previewMode} customization={customization} editable={editable} onUpdateCustomization={onUpdateCustomization} />
    case 1:
    default:
      return <TemplateModernTeal data={data} previewMode={previewMode} customization={customization} editable={editable} onUpdateCustomization={onUpdateCustomization} />
  }
}
