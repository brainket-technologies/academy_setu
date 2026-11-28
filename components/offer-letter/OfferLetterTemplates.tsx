'use client'

import React from 'react'
import {
  Building2,
  Calendar,
  CreditCard,
  ShieldCheck,
  CheckCircle2,
  Award,
  QrCode,
  FileText,
  Check,
  Type,
  MapPin,
  Phone,
  Mail,
  User,
  Briefcase,
  Clock,
  Sparkles
} from 'lucide-react'
import { LiveEditableText } from '@/components/admit-card/AdmitCardModalPreview'

export interface OfferLetterData {
  refNo?: string
  issueDate?: string
  candidateName: string
  candidateEmail?: string
  candidatePhone?: string
  candidateAddress?: string
  jobTitle: string
  department: string
  employmentType?: 'Full-Time' | 'Part-Time' | 'Contract' | string
  joiningDate?: string
  reportingManager?: string
  workLocation?: string
  probationPeriod?: string // e.g. "6 Months"
  noticePeriod?: string // e.g. "30 Days"
  // Compensation breakdown
  basicSalary: number // monthly
  hra: number
  specialAllowance: number
  otherAllowances: number
  grossMonthly: number
  annualCtc: number
  termsParagraph?: string
  hrSignatoryName?: string
  hrSignatoryTitle?: string
}

export interface OfferLetterCustomization {
  primaryColor?: string
  secondaryColor?: string
  accentColor?: string
  schoolName?: string
  schoolAddress?: string
  schoolAffiliation?: string
  schoolPhone?: string
  schoolEmail?: string
  schoolLogo?: string
  letterHeading?: string
  schoolNameSize?: number // default 20
  headingSize?: number // default 15
  bodySize?: number // default 11
  tableSize?: number // default 10.5
  metaSize?: number // default 10
  showQrCode?: boolean
  showWatermark?: boolean
  watermarkText?: string
  headerAlignment?: 'left' | 'center'
}

export function formatOfferCurrency(num: number): string {
  return '₹' + num.toLocaleString('en-IN', { maximumFractionDigits: 0 })
}

// ── Direct On-Template Text Resizing Quick Bar (Placed strictly OUTSIDE printable paper) ──
export function OfferLetterOnTemplateSizingBar({
  schoolNameSize = 20,
  headingSize = 15,
  bodySize = 11,
  tableSize = 10.5,
  metaSize = 10,
  onUpdateCustomization
}: {
  schoolNameSize?: number
  headingSize?: number
  bodySize?: number
  tableSize?: number
  metaSize?: number
  onUpdateCustomization?: (field: keyof OfferLetterCustomization, val: any) => void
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

        {/* Heading */}
        <div className="flex items-center gap-1 bg-white dark:bg-slate-700 px-2 py-0.5 rounded-lg border border-slate-200 dark:border-slate-600 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">Heading:</span>
          <button
            type="button"
            onClick={() => onUpdateCustomization?.('headingSize', Math.max(10, headingSize - 1))}
            className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-600 hover:bg-slate-200 text-slate-800 dark:text-slate-100 font-black text-[10px] flex items-center justify-center cursor-pointer shadow-2xs"
            title="Make Letter Heading smaller (A-)"
          >
            A-
          </button>
          <span className="font-mono text-[10.5px] font-black text-teal-600 min-w-5 text-center">{headingSize}px</span>
          <button
            type="button"
            onClick={() => onUpdateCustomization?.('headingSize', Math.min(26, headingSize + 1))}
            className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-600 hover:bg-slate-200 text-slate-800 dark:text-slate-100 font-black text-[10px] flex items-center justify-center cursor-pointer shadow-2xs"
            title="Make Letter Heading bigger (A+)"
          >
            A+
          </button>
        </div>

        {/* Body Terms */}
        <div className="flex items-center gap-1 bg-white dark:bg-slate-700 px-2 py-0.5 rounded-lg border border-slate-200 dark:border-slate-600 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">Body:</span>
          <button
            type="button"
            onClick={() => onUpdateCustomization?.('bodySize', Math.max(9, bodySize - 0.5))}
            className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-600 hover:bg-slate-200 text-slate-800 dark:text-slate-100 font-black text-[10px] flex items-center justify-center cursor-pointer shadow-2xs"
            title="Make Body smaller (A-)"
          >
            A-
          </button>
          <span className="font-mono text-[10.5px] font-black text-teal-600 min-w-5 text-center">{bodySize}px</span>
          <button
            type="button"
            onClick={() => onUpdateCustomization?.('bodySize', Math.min(16, bodySize + 0.5))}
            className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-600 hover:bg-slate-200 text-slate-800 dark:text-slate-100 font-black text-[10px] flex items-center justify-center cursor-pointer shadow-2xs"
            title="Make Body bigger (A+)"
          >
            A+
          </button>
        </div>

        {/* Salary Table */}
        <div className="flex items-center gap-1 bg-white dark:bg-slate-700 px-2 py-0.5 rounded-lg border border-slate-200 dark:border-slate-600 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">CTC Table:</span>
          <button
            type="button"
            onClick={() => onUpdateCustomization?.('tableSize', Math.max(9, tableSize - 0.5))}
            className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-600 hover:bg-slate-200 text-slate-800 dark:text-slate-100 font-black text-[10px] flex items-center justify-center cursor-pointer shadow-2xs"
            title="Make CTC Table smaller (A-)"
          >
            A-
          </button>
          <span className="font-mono text-[10.5px] font-black text-teal-600 min-w-5 text-center">{tableSize}px</span>
          <button
            type="button"
            onClick={() => onUpdateCustomization?.('tableSize', Math.min(15, tableSize + 0.5))}
            className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-600 hover:bg-slate-200 text-slate-800 dark:text-slate-100 font-black text-[10px] flex items-center justify-center cursor-pointer shadow-2xs"
            title="Make CTC Table bigger (A+)"
          >
            A+
          </button>
        </div>
      </div>
    </div>
  )
}

interface TemplateViewProps {
  data: OfferLetterData
  customization?: OfferLetterCustomization
  previewMode?: boolean
  editable?: boolean
  onUpdateField?: (field: keyof OfferLetterData, val: any) => void
  onUpdateCustomization?: (field: keyof OfferLetterCustomization, val: any) => void
}

// ─────────────────────────────────────────────────────────────────────────────
// ── TEMPLATE 1: EXECUTIVE MODERN CORPORATE ───────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export function OfferLetterTemplate1({
  data,
  customization = {},
  previewMode = false,
  editable = false,
  onUpdateField,
  onUpdateCustomization
}: TemplateViewProps) {
  const primary = customization.primaryColor || '#0d9488'
  const schoolName = customization.schoolName || 'COSMOPOLITAN INSTITUTE OF ACADEMICS'
  const schoolAddress = customization.schoolAddress || 'Campus Avenue, Sector 14, Educational Enclave, New Delhi - 110001'
  const schoolAffiliation = customization.schoolAffiliation || 'Affiliated to CBSE Board • Affiliation No. 1930482'
  const letterHeading = customization.letterHeading || 'EMPLOYMENT OFFER & APPOINTMENT LETTER'

  const schoolNameSize = customization.schoolNameSize || 20
  const headingSize = customization.headingSize || 15
  const bodySize = customization.bodySize || 11
  const tableSize = customization.tableSize || 10.5

  return (
    <div 
      className={`bg-white text-slate-800 rounded-2xl border border-slate-200 shadow-sm print:shadow-none print:border-none relative flex flex-col justify-between ${
        previewMode ? 'p-4 text-[10px]' : 'p-8 sm:p-10 text-xs min-h-[1050px]'
      }`}
      style={{ fontSize: `${bodySize}px`, fontFamily: 'Inter, system-ui, sans-serif' }}
    >
      {/* Top Accent Ribbon */}
      <div 
        className="absolute top-0 left-0 right-0 h-2 rounded-t-2xl" 
        style={{ background: `linear-gradient(90deg, ${primary}, #0ea5e9)` }}
      />

      <div className="space-y-6 pt-2">
        {/* Header Block */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div 
              className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-black shadow-md shrink-0"
              style={{ backgroundColor: primary }}
            >
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <LiveEditableText
                value={schoolName}
                onSave={(val: string) => onUpdateCustomization?.('schoolName', val)}
                editable={editable}
                className="font-black uppercase tracking-tight text-slate-900 leading-tight"
                style={{ fontSize: `${schoolNameSize}px`, color: primary }}
              />
              <p className="text-slate-500 text-[10.5px] mt-0.5">{schoolAddress}</p>
              <p className="text-slate-400 text-[9.5px] font-medium">{schoolAffiliation}</p>
            </div>
          </div>

          <div className="text-right space-y-1 shrink-0">
            <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">Ref No:</div>
            <div className="font-mono font-black text-slate-800 text-[11px] bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
              {data.refNo || 'OFF/2026/1042'}
            </div>
            <div className="text-[10px] font-medium text-slate-500">Date: {data.issueDate || '28 Nov 2026'}</div>
          </div>
        </div>

        {/* Candidate Recipient Block */}
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Candidate Details:</div>
          <div className="font-black text-slate-900 text-sm">{data.candidateName}</div>
          <div className="text-slate-600 text-[10.5px]">{data.candidateAddress || '142, Skyline Apartments, Preet Vihar, New Delhi - 110092'}</div>
          <div className="text-slate-500 text-[10px] font-mono">
            {data.candidateEmail || 'sarah.m@example.com'} • {data.candidatePhone || '+91 98765 43210'}
          </div>
        </div>

        {/* Letter Heading / Title */}
        <div className="text-center py-2">
          <LiveEditableText
            value={letterHeading}
            onSave={(val: string) => onUpdateCustomization?.('letterHeading', val)}
            editable={editable}
            className="font-black uppercase tracking-wider inline-block px-4 py-1.5 rounded-lg text-white shadow-xs"
            style={{ backgroundColor: primary, fontSize: `${headingSize}px` }}
          />
        </div>

        {/* Salutation & Formal Preamble */}
        <div className="space-y-3 leading-relaxed text-slate-700">
          <p className="font-bold text-slate-900">Dear {data.candidateName},</p>
          <p>
            Following your recent interview and evaluation, we are pleased to offer you the position of{' '}
            <strong className="text-slate-900 font-black">{data.jobTitle}</strong> in the Department of{' '}
            <strong className="text-slate-900 font-black">{data.department}</strong> at{' '}
            <strong>{schoolName}</strong>.
          </p>
          <p>
            Your scheduled Date of Joining is{' '}
            <strong className="text-slate-900 font-black">{data.joiningDate || '10 December 2026'}</strong>. You will report to{' '}
            <strong className="text-slate-900">{data.reportingManager || 'Dean / Academic Director'}</strong> at our main institutional campus.
          </p>
        </div>

        {/* Compensation Schedule Table */}
        <div className="space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-700 flex items-center justify-between">
            <span>Annexure A: Annual Remuneration &amp; CTC Structure</span>
            <span className="text-teal-700 font-mono font-black text-xs">
              Total CTC: {formatOfferCurrency(data.annualCtc || 540000)} / Year
            </span>
          </div>

          <div className="rounded-xl border border-slate-200 overflow-hidden">
            <table className="w-full text-left border-collapse" style={{ fontSize: `${tableSize}px` }}>
              <thead className="bg-slate-100 text-slate-700 font-black uppercase text-[10px] border-b border-slate-200">
                <tr>
                  <th className="p-2.5">Salary Component</th>
                  <th className="p-2.5 text-right">Monthly (INR)</th>
                  <th className="p-2.5 text-right">Annual (INR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                <tr>
                  <td className="p-2 text-slate-700">Basic Salary</td>
                  <td className="p-2 text-right font-mono">{formatOfferCurrency(data.basicSalary || 25000)}</td>
                  <td className="p-2 text-right font-mono">{formatOfferCurrency((data.basicSalary || 25000) * 12)}</td>
                </tr>
                <tr>
                  <td className="p-2 text-slate-700">House Rent Allowance (HRA)</td>
                  <td className="p-2 text-right font-mono">{formatOfferCurrency(data.hra || 10000)}</td>
                  <td className="p-2 text-right font-mono">{formatOfferCurrency((data.hra || 10000) * 12)}</td>
                </tr>
                <tr>
                  <td className="p-2 text-slate-700">Special &amp; Academic Allowance</td>
                  <td className="p-2 text-right font-mono">{formatOfferCurrency(data.specialAllowance || 6000)}</td>
                  <td className="p-2 text-right font-mono">{formatOfferCurrency((data.specialAllowance || 6000) * 12)}</td>
                </tr>
                <tr>
                  <td className="p-2 text-slate-700">Conveyance &amp; Utility Allowances</td>
                  <td className="p-2 text-right font-mono">{formatOfferCurrency(data.otherAllowances || 4000)}</td>
                  <td className="p-2 text-right font-mono">{formatOfferCurrency((data.otherAllowances || 4000) * 12)}</td>
                </tr>
                <tr className="bg-teal-50/70 font-black text-slate-900 border-t-2 border-teal-200">
                  <td className="p-2.5">Gross Total Monthly Disbursement</td>
                  <td className="p-2.5 text-right font-mono text-teal-800">{formatOfferCurrency(data.grossMonthly || 45000)}</td>
                  <td className="p-2.5 text-right font-mono text-teal-800">{formatOfferCurrency(data.annualCtc || 540000)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Key Terms & Conditions */}
        <div className="space-y-1.5 text-slate-600 text-[10.5px] leading-relaxed">
          <div className="font-bold text-slate-800 uppercase tracking-wider text-[11px]">Core Terms of Engagement:</div>
          <ul className="list-disc pl-4 space-y-1">
            <li><strong>Probation Period:</strong> You will be on probation for a period of {data.probationPeriod || '6 months'} from your date of joining.</li>
            <li><strong>Notice Period:</strong> Following probation confirmation, either party may terminate employment with {data.noticePeriod || '30 days'} written notice.</li>
            <li><strong>Institutional Policies:</strong> Your employment is governed by the rules, code of ethics, and statutory compliance protocols of the institute.</li>
          </ul>
        </div>
      </div>

      {/* Signature & Endorsement Block */}
      <div className="pt-8 border-t border-slate-200 mt-8 grid grid-cols-2 gap-8 items-end">
        <div className="space-y-6">
          <div className="space-y-1">
            <div className="text-[10px] font-bold text-slate-400 uppercase">Authorized Signatory:</div>
            <div className="w-36 border-b-2 border-slate-400 pb-1 font-serif italic text-sm text-slate-800 font-bold">
              {data.hrSignatoryName || 'Dr. Arvind Sharma'}
            </div>
            <div className="text-[10px] text-slate-500 font-bold">{data.hrSignatoryTitle || 'Registrar / Director of HR'}</div>
            <div className="text-[9.5px] text-slate-400">{schoolName}</div>
          </div>
        </div>

        <div className="space-y-6 text-right">
          <div className="space-y-1">
            <div className="text-[10px] font-bold text-slate-400 uppercase">Candidate Acceptance:</div>
            <div className="w-36 ml-auto border-b-2 border-slate-400 pb-1 text-slate-400 text-xs">
              (Signature &amp; Date)
            </div>
            <div className="text-[10px] text-slate-700 font-bold">{data.candidateName}</div>
            <div className="text-[9.5px] text-slate-400">Accepted &amp; Agreed to all terms</div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// ── TEMPLATE 2: FORMAL INSTITUTIONAL ACADEMIC APPOINTMENT ────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export function OfferLetterTemplate2({
  data,
  customization = {},
  previewMode = false,
  editable = false,
  onUpdateField,
  onUpdateCustomization
}: TemplateViewProps) {
  const primary = customization.primaryColor || '#1e3a8a'
  const schoolName = customization.schoolName || 'COSMOPOLITAN INSTITUTE OF ACADEMICS'
  const schoolAddress = customization.schoolAddress || 'Campus Avenue, Sector 14, Educational Enclave, New Delhi - 110001'
  const letterHeading = customization.letterHeading || 'FORMAL LETTER OF APPOINTMENT'

  const schoolNameSize = customization.schoolNameSize || 20
  const headingSize = customization.headingSize || 15
  const bodySize = customization.bodySize || 11
  const tableSize = customization.tableSize || 10.5

  return (
    <div 
      className={`bg-white text-slate-900 rounded-2xl border-4 shadow-sm print:shadow-none print:border-none relative flex flex-col justify-between ${
        previewMode ? 'p-4 text-[10px]' : 'p-8 sm:p-10 text-xs min-h-[1050px]'
      }`}
      style={{ borderColor: primary, fontSize: `${bodySize}px`, fontFamily: 'Georgia, serif' }}
    >
      <div className="space-y-5">
        {/* Formal Letterhead */}
        <div className="text-center pb-4 border-b-2 border-slate-300 space-y-1">
          <div className="w-12 h-12 rounded-full border-2 border-slate-800 mx-auto flex items-center justify-center font-bold text-slate-800 text-lg shadow-xs">
            🎓
          </div>
          <LiveEditableText
            value={schoolName}
            onSave={(val: string) => onUpdateCustomization?.('schoolName', val)}
            editable={editable}
            className="font-black uppercase tracking-wider text-slate-900 leading-tight block"
            style={{ fontSize: `${schoolNameSize}px`, color: primary }}
          />
          <p className="text-slate-600 text-[10px] font-sans">{schoolAddress}</p>
          <div className="text-slate-400 text-[9px] font-mono uppercase tracking-widest pt-1">
            Institutional Registry • Reference: {data.refNo || 'ACAD-APPT-2026-081'}
          </div>
        </div>

        {/* Date & Addressee */}
        <div className="flex justify-between items-start font-sans text-xs">
          <div>
            <span className="font-bold text-slate-500 uppercase text-[10px] block">To:</span>
            <div className="font-black text-slate-900 text-sm font-serif">{data.candidateName}</div>
            <div className="text-slate-600 text-[11px]">{data.candidateAddress || '142, Skyline Apartments, Preet Vihar, New Delhi - 110092'}</div>
          </div>
          <div className="text-right">
            <span className="font-bold text-slate-500 uppercase text-[10px] block">Dated:</span>
            <span className="font-mono font-bold text-slate-800">{data.issueDate || '28 November 2026'}</span>
          </div>
        </div>

        {/* Heading */}
        <div className="text-center pt-2 pb-1">
          <LiveEditableText
            value={letterHeading}
            onSave={(val: string) => onUpdateCustomization?.('letterHeading', val)}
            editable={editable}
            className="font-black uppercase tracking-widest text-slate-900 underline underline-offset-4 decoration-2"
            style={{ fontSize: `${headingSize}px`, textDecorationColor: primary }}
          />
        </div>

        {/* Body Paragraphs */}
        <div className="space-y-3 leading-relaxed text-slate-800 font-sans">
          <p>
            On the recommendation of the Academic Staff Selection Board, the Governing Body is pleased to appoint you to the post of{' '}
            <strong className="text-slate-900 font-serif font-black">{data.jobTitle}</strong> in the Department of{' '}
            <strong className="text-slate-900 font-serif font-black">{data.department}</strong>.
          </p>
          <p>
            Your tenure will commence with effect from your reporting date on{' '}
            <strong className="text-slate-900 font-serif">{data.joiningDate || '10 December 2026'}</strong>. You shall discharge instructional, research, and institutional development responsibilities as entrusted by the Academic Council.
          </p>
        </div>

        {/* Compensation Schedule */}
        <div className="space-y-1.5 font-sans">
          <div className="font-bold text-xs uppercase tracking-wider text-slate-800 flex justify-between">
            <span>Schedule of Remuneration &amp; Grade Pay</span>
            <span className="font-mono font-black" style={{ color: primary }}>
              Annual CTC: {formatOfferCurrency(data.annualCtc || 540000)}
            </span>
          </div>

          <table className="w-full text-left border-2 border-slate-300 border-collapse" style={{ fontSize: `${tableSize}px` }}>
            <thead className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300">
              <tr>
                <th className="p-2 border-r border-slate-300">Particulars</th>
                <th className="p-2 text-right border-r border-slate-300">Monthly Entitlement</th>
                <th className="p-2 text-right">Annual Valuation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-mono">
              <tr>
                <td className="p-1.5 font-sans border-r border-slate-200">Basic Pay</td>
                <td className="p-1.5 text-right border-r border-slate-200">{formatOfferCurrency(data.basicSalary || 25000)}</td>
                <td className="p-1.5 text-right">{formatOfferCurrency((data.basicSalary || 25000) * 12)}</td>
              </tr>
              <tr>
                <td className="p-1.5 font-sans border-r border-slate-200">HRA &amp; Housing Entitlement</td>
                <td className="p-1.5 text-right border-r border-slate-200">{formatOfferCurrency(data.hra || 10000)}</td>
                <td className="p-1.5 text-right">{formatOfferCurrency((data.hra || 10000) * 12)}</td>
              </tr>
              <tr>
                <td className="p-1.5 font-sans border-r border-slate-200">Academic Research Allowance</td>
                <td className="p-1.5 text-right border-r border-slate-200">{formatOfferCurrency(data.specialAllowance || 6000)}</td>
                <td className="p-1.5 text-right">{formatOfferCurrency((data.specialAllowance || 6000) * 12)}</td>
              </tr>
              <tr className="bg-slate-100 font-black font-sans border-t-2 border-slate-400">
                <td className="p-2 border-r border-slate-300">Consolidated Gross Emoluments</td>
                <td className="p-2 text-right font-mono border-r border-slate-300">{formatOfferCurrency(data.grossMonthly || 45000)}</td>
                <td className="p-2 text-right font-mono">{formatOfferCurrency(data.annualCtc || 540000)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Clauses */}
        <div className="text-[10.5px] leading-relaxed text-slate-700 font-sans space-y-1">
          <p><strong>1. Probation &amp; Confirmation:</strong> Subject to a statutory probation period of {data.probationPeriod || '6 months'}.</p>
          <p><strong>2. Institutional Integrity:</strong> Governed by Central Board / University statutes and code of academic conduct.</p>
        </div>
      </div>

      {/* Formal Dual Seal & Signature */}
      <div className="pt-8 border-t-2 border-slate-300 mt-8 grid grid-cols-2 gap-8 items-end font-sans">
        <div className="space-y-2">
          <div className="w-14 h-14 rounded-full border-2 border-red-600 text-red-600 flex items-center justify-center font-bold text-[9px] uppercase tracking-tighter opacity-80 rotate-[-8deg]">
            ★ SEAL ★
          </div>
          <div className="border-b border-slate-800 pb-1 font-serif font-black text-sm text-slate-900">
            {data.hrSignatoryName || 'Prof. Arvind Sharma'}
          </div>
          <div className="text-[10.5px] font-bold text-slate-600">Registrar &amp; Secretary to the Board</div>
        </div>

        <div className="space-y-2 text-right">
          <div className="text-[10px] text-slate-400 font-bold uppercase">Endorsement of Acceptance:</div>
          <div className="border-b border-slate-800 pb-1 text-slate-400 text-xs font-mono">
            Candidate Signature
          </div>
          <div className="text-[10.5px] font-bold text-slate-900">{data.candidateName}</div>
          <div className="text-[9px] text-slate-400">I accept the appointment and terms unconditionally.</div>
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// ── TEMPLATE 3: TECH-FORWARD MINIMALIST QR OFFER ─────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export function OfferLetterTemplate3({
  data,
  customization = {},
  previewMode = false,
  editable = false,
  onUpdateField,
  onUpdateCustomization
}: TemplateViewProps) {
  const primary = customization.primaryColor || '#1e293b'
  const schoolName = customization.schoolName || 'COSMOPOLITAN INSTITUTE OF ACADEMICS'
  const letterHeading = customization.letterHeading || 'DIGITAL APPOINTMENT & OFFER SPECIFICATION'

  const schoolNameSize = customization.schoolNameSize || 20
  const headingSize = customization.headingSize || 15
  const bodySize = customization.bodySize || 11
  const tableSize = customization.tableSize || 10.5

  return (
    <div 
      className={`bg-white text-slate-800 rounded-2xl border border-slate-300 shadow-sm print:shadow-none print:border-none relative flex flex-col justify-between ${
        previewMode ? 'p-4 text-[10px]' : 'p-8 sm:p-10 text-xs min-h-[1050px]'
      }`}
      style={{ fontSize: `${bodySize}px`, fontFamily: 'Inter, system-ui, sans-serif' }}
    >
      <div className="space-y-6">
        {/* Modern Minimal Header */}
        <div className="flex justify-between items-start pb-4 border-b border-slate-200">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest">
                VERIFIED DIGITAL OFFER
              </span>
            </div>
            <LiveEditableText
              value={schoolName}
              onSave={(val: string) => onUpdateCustomization?.('schoolName', val)}
              editable={editable}
              className="font-black uppercase tracking-tight text-slate-900 leading-tight block mt-1"
              style={{ fontSize: `${schoolNameSize}px`, color: primary }}
            />
            <p className="text-slate-500 text-[10px]">{customization.schoolAddress || 'Campus Avenue, Sector 14, Educational Enclave, New Delhi'}</p>
          </div>

          <div className="p-2 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2">
            <QrCode className="w-10 h-10 text-slate-800" />
            <div className="text-[9px] font-mono text-slate-500 leading-tight">
              <div>AUTH: OK</div>
              <div>ID: {data.refNo || 'OFF-2026-X'}</div>
            </div>
          </div>
        </div>

        {/* Title */}
        <div className="text-center py-1">
          <LiveEditableText
            value={letterHeading}
            onSave={(val: string) => onUpdateCustomization?.('letterHeading', val)}
            editable={editable}
            className="font-black uppercase tracking-wider text-slate-900 bg-slate-100 px-4 py-1.5 rounded-lg border border-slate-200 inline-block"
            style={{ fontSize: `${headingSize}px` }}
          />
        </div>

        {/* Candidate & Job Matrix Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-[9.5px] font-bold text-slate-400 uppercase">Candidate</div>
            <div className="font-black text-slate-900 truncate">{data.candidateName}</div>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-[9.5px] font-bold text-slate-400 uppercase">Designation</div>
            <div className="font-black text-slate-900 truncate">{data.jobTitle}</div>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-[9.5px] font-bold text-slate-400 uppercase">Department</div>
            <div className="font-black text-slate-900 truncate">{data.department}</div>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-[9.5px] font-bold text-slate-400 uppercase">Joining Date</div>
            <div className="font-black text-slate-900 truncate">{data.joiningDate || '10 Dec 2026'}</div>
          </div>
        </div>

        {/* Body Text */}
        <p className="text-slate-700 leading-relaxed">
          We are delighted to confirm your appointment at <strong>{schoolName}</strong>. This digitally verified appointment record outlines the core parameters, financial compensation, and institutional provisions of your engagement.
        </p>

        {/* Financial Package Matrix */}
        <div className="space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-700 flex justify-between">
            <span>Financial Compensation Matrix</span>
            <span className="font-mono font-black text-emerald-600">
              Total Package: {formatOfferCurrency(data.annualCtc || 540000)} / Year
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center font-mono">
            <div className="p-3 rounded-xl border border-slate-200 bg-slate-50">
              <div className="text-[9.5px] font-sans font-bold text-slate-400 uppercase">Fixed Monthly Gross</div>
              <div className="text-base font-black text-slate-900 mt-1">{formatOfferCurrency(data.grossMonthly || 45000)}</div>
            </div>
            <div className="p-3 rounded-xl border border-slate-200 bg-slate-50">
              <div className="text-[9.5px] font-sans font-bold text-slate-400 uppercase">Annual Base Gross</div>
              <div className="text-base font-black text-slate-900 mt-1">{formatOfferCurrency((data.grossMonthly || 45000) * 12)}</div>
            </div>
            <div className="p-3 rounded-xl border border-emerald-300 bg-emerald-50/50">
              <div className="text-[9.5px] font-sans font-bold text-emerald-700 uppercase">Total Annual CTC</div>
              <div className="text-base font-black text-emerald-700 mt-1">{formatOfferCurrency(data.annualCtc || 540000)}</div>
            </div>
          </div>
        </div>

        {/* Compact Terms */}
        <div className="p-3.5 rounded-xl border border-slate-200 space-y-1 text-[10.5px] text-slate-600">
          <div className="font-bold text-slate-800 uppercase text-[10px]">Statutory Clauses:</div>
          <div>• Probation: {data.probationPeriod || '6 Months'} with formal performance evaluation.</div>
          <div>• Notice: {data.noticePeriod || '30 Days'} standard mutual notice period post confirmation.</div>
          <div>• Digital Authorization: This document is signed cryptographically for institutional records.</div>
        </div>
      </div>

      {/* Digital Signature */}
      <div className="pt-6 border-t border-slate-200 mt-8 flex justify-between items-end">
        <div>
          <div className="text-[9.5px] font-mono text-slate-400">DIGITALLY SIGNED &amp; SEALED</div>
          <div className="font-black text-slate-900 text-sm mt-0.5">{data.hrSignatoryName || 'Dr. Arvind Sharma'}</div>
          <div className="text-[10px] text-slate-500 font-bold">{data.hrSignatoryTitle || 'Director of Operations'}</div>
        </div>

        <div className="text-right">
          <div className="text-[9.5px] font-mono text-slate-400">ACCEPTANCE STAMP</div>
          <div className="font-black text-slate-900 text-sm mt-0.5">{data.candidateName}</div>
          <div className="text-[10px] text-emerald-600 font-bold">✓ Offer Accepted Electronically</div>
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// ── TEMPLATE 4: PREMIUM HERITAGE CREST AGREEMENT ─────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export function OfferLetterTemplate4({
  data,
  customization = {},
  previewMode = false,
  editable = false,
  onUpdateField,
  onUpdateCustomization
}: TemplateViewProps) {
  const primary = customization.primaryColor || '#881337'
  const schoolName = customization.schoolName || 'COSMOPOLITAN INSTITUTE OF ACADEMICS'
  const letterHeading = customization.letterHeading || 'OFFICIAL APPOINTMENT AGREEMENT'

  const schoolNameSize = customization.schoolNameSize || 20
  const headingSize = customization.headingSize || 15
  const bodySize = customization.bodySize || 11
  const tableSize = customization.tableSize || 10.5

  return (
    <div 
      className={`bg-white text-slate-900 rounded-2xl border-8 double shadow-sm print:shadow-none print:border-none relative flex flex-col justify-between ${
        previewMode ? 'p-4 text-[10px]' : 'p-8 sm:p-10 text-xs min-h-[1050px]'
      }`}
      style={{ borderColor: primary, fontSize: `${bodySize}px`, fontFamily: 'Times New Roman, serif' }}
    >
      <div className="space-y-5">
        {/* Classical Crest Header */}
        <div className="text-center pb-4 border-b-2 border-slate-200 space-y-1">
          <div className="text-2xl">🏛️</div>
          <LiveEditableText
            value={schoolName}
            onSave={(val: string) => onUpdateCustomization?.('schoolName', val)}
            editable={editable}
            className="font-black uppercase tracking-wider text-slate-900 leading-tight block"
            style={{ fontSize: `${schoolNameSize}px`, color: primary }}
          />
          <p className="text-slate-600 text-[10.5px] font-sans">{customization.schoolAddress || 'Campus Avenue, Sector 14, Educational Enclave, New Delhi - 110001'}</p>
          <div className="text-slate-400 text-[9px] font-mono tracking-widest uppercase">
            Agreement Serial: {data.refNo || 'AGR/2026/041'}
          </div>
        </div>

        {/* Heading */}
        <div className="text-center py-1">
          <LiveEditableText
            value={letterHeading}
            onSave={(val: string) => onUpdateCustomization?.('letterHeading', val)}
            editable={editable}
            className="font-black uppercase tracking-widest text-slate-900 inline-block border-b-2 pb-0.5"
            style={{ fontSize: `${headingSize}px`, borderColor: primary }}
          />
        </div>

        {/* Recital */}
        <div className="space-y-3 leading-relaxed text-slate-800 text-justify">
          <p>
            <strong>THIS APPOINTMENT AGREEMENT</strong> is made and entered on this{' '}
            <strong className="underline">{data.issueDate || '28th day of November, 2026'}</strong>, by and between{' '}
            <strong className="uppercase">{schoolName}</strong> (hereinafter referred to as the &ldquo;Institute&rdquo;) and{' '}
            <strong className="underline uppercase">{data.candidateName}</strong> (hereinafter referred to as the &ldquo;Appointee&rdquo;).
          </p>
          <p>
            The Institute hereby appoints the Appointee to the position of{' '}
            <strong className="font-bold underline">{data.jobTitle}</strong> in the Department of{' '}
            <strong>{data.department}</strong>, with commencement effective on{' '}
            <strong>{data.joiningDate || '10 December 2026'}</strong>.
          </p>
        </div>

        {/* Emoluments Schedule */}
        <div className="space-y-2">
          <div className="font-bold text-xs uppercase tracking-wider text-slate-800 flex justify-between">
            <span>Schedule of Emoluments</span>
            <span className="font-mono font-black" style={{ color: primary }}>
              Annual CTC: {formatOfferCurrency(data.annualCtc || 540000)}
            </span>
          </div>

          <table className="w-full text-left border border-slate-300 border-collapse" style={{ fontSize: `${tableSize}px` }}>
            <thead className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300">
              <tr>
                <th className="p-2 border-r border-slate-300">Component</th>
                <th className="p-2 text-right border-r border-slate-300">Monthly (INR)</th>
                <th className="p-2 text-right">Annual (INR)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-mono">
              <tr>
                <td className="p-1.5 font-serif border-r border-slate-200">Basic Emoluments</td>
                <td className="p-1.5 text-right border-r border-slate-200">{formatOfferCurrency(data.basicSalary || 25000)}</td>
                <td className="p-1.5 text-right">{formatOfferCurrency((data.basicSalary || 25000) * 12)}</td>
              </tr>
              <tr>
                <td className="p-1.5 font-serif border-r border-slate-200">Residential HRA</td>
                <td className="p-1.5 text-right border-r border-slate-200">{formatOfferCurrency(data.hra || 10000)}</td>
                <td className="p-1.5 text-right">{formatOfferCurrency((data.hra || 10000) * 12)}</td>
              </tr>
              <tr>
                <td className="p-1.5 font-serif border-r border-slate-200">Special Allowances</td>
                <td className="p-1.5 text-right border-r border-slate-200">{formatOfferCurrency(data.specialAllowance || 6000)}</td>
                <td className="p-1.5 text-right">{formatOfferCurrency((data.specialAllowance || 6000) * 12)}</td>
              </tr>
              <tr className="bg-slate-100 font-black font-serif border-t-2 border-slate-400">
                <td className="p-2 border-r border-slate-300">Total Monthly Disbursement</td>
                <td className="p-2 text-right font-mono border-r border-slate-300">{formatOfferCurrency(data.grossMonthly || 45000)}</td>
                <td className="p-2 text-right font-mono">{formatOfferCurrency(data.annualCtc || 540000)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Governing Clauses */}
        <div className="text-[10px] leading-relaxed text-slate-700 space-y-1">
          <p><strong>Probation:</strong> The Appointee shall remain on probation for {data.probationPeriod || '6 months'}.</p>
          <p><strong>Notice Period:</strong> Notice of termination shall be {data.noticePeriod || '30 days'} written notice.</p>
        </div>
      </div>

      {/* Classical Signature Block */}
      <div className="pt-8 border-t-2 border-slate-300 mt-8 grid grid-cols-2 gap-8 items-end">
        <div className="space-y-2">
          <div className="text-[10px] font-bold text-slate-500 uppercase">On Behalf of the Institute:</div>
          <div className="border-b border-slate-800 pb-1 font-serif font-black text-sm text-slate-900">
            {data.hrSignatoryName || 'Dr. Arvind Sharma'}
          </div>
          <div className="text-[10px] text-slate-600 font-bold">Authorized Trustee / Director</div>
        </div>

        <div className="space-y-2 text-right">
          <div className="text-[10px] font-bold text-slate-500 uppercase">Appointee Acknowledgment:</div>
          <div className="border-b border-slate-800 pb-1 text-slate-400 text-xs">
            Signature of Appointee
          </div>
          <div className="text-[10px] text-slate-900 font-bold">{data.candidateName}</div>
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// ── MASTER OFFER LETTER COMPONENT ────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
export interface MasterOfferLetterProps {
  templateId?: number | string
  data: OfferLetterData
  customization?: OfferLetterCustomization
  previewMode?: boolean
  editable?: boolean
  onUpdateField?: (field: keyof OfferLetterData, val: any) => void
  onUpdateCustomization?: (field: keyof OfferLetterCustomization, val: any) => void
}

export default function OfferLetterTemplate({
  templateId = 1,
  data,
  customization = {},
  previewMode = false,
  editable = false,
  onUpdateField,
  onUpdateCustomization
}: MasterOfferLetterProps) {
  const tId = Number(templateId) || 1

  switch (tId) {
    case 2:
      return (
        <OfferLetterTemplate2
          data={data}
          customization={customization}
          previewMode={previewMode}
          editable={editable}
          onUpdateField={onUpdateField}
          onUpdateCustomization={onUpdateCustomization}
        />
      )
    case 3:
      return (
        <OfferLetterTemplate3
          data={data}
          customization={customization}
          previewMode={previewMode}
          editable={editable}
          onUpdateField={onUpdateField}
          onUpdateCustomization={onUpdateCustomization}
        />
      )
    case 4:
      return (
        <OfferLetterTemplate4
          data={data}
          customization={customization}
          previewMode={previewMode}
          editable={editable}
          onUpdateField={onUpdateField}
          onUpdateCustomization={onUpdateCustomization}
        />
      )
    case 1:
    default:
      return (
        <OfferLetterTemplate1
          data={data}
          customization={customization}
          previewMode={previewMode}
          editable={editable}
          onUpdateField={onUpdateField}
          onUpdateCustomization={onUpdateCustomization}
        />
      )
  }
}
