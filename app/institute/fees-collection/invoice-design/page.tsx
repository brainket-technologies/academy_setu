'use client'

import React, { useState, useEffect, useRef } from 'react'
import {
  Check, Printer, Download, Save, RefreshCw, Eye, Sliders, Palette,
  Building2, School, Phone, Mail, MapPin, QrCode, FileText, CheckCircle2,
  Sparkles, Layers, ShieldCheck, ArrowRight, Copy, Share2, Stamp, Upload,
  X, CheckSquare, Square, AlertCircle, Sparkle, Image as ImageIcon,
  Search, Plus, Pencil, Trash2, Award, Calendar, ZoomIn, ZoomOut, Type
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { LiveEditableText } from '@/components/admit-card/AdmitCardModalPreview'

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
  schoolNameFontSize?: string
  receiptTitleFontSize?: string
  bodyFontSize?: string
  studentMetaFontSize?: string
}

export interface ReceiptTypeItem {
  id: number | string
  title: string
  subtitle?: string
  prefix: string
  startNo: string
  classes: string[]
  designId: 1 | 2 | 3 | 4
  designName: string
  themeColor: string
  isActive?: boolean
  schoolName?: string
  tagline?: string
  address?: string
  affiliation?: string
  phone?: string
  email?: string
  website?: string
  logoUrl?: string
  session?: string
  currency?: string
  watermarkEnabled?: boolean
  watermarkText?: string
  showQrCode?: boolean
  showBarcode?: boolean
  signatory1?: string
  signature1Url?: string
  signatory2?: string
  signature2Url?: string
  stampUrl?: string
  showStamp?: boolean
  termsAndConditions?: string
  footerNote?: string
  schoolNameFontSize?: string
  receiptTitleFontSize?: string
  bodyFontSize?: string
  studentMetaFontSize?: string
  date: string
  time: string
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
  footerNote: 'This is a computer-generated fee receipt and does not require a physical signature if verified digitally.',
  schoolNameFontSize: '22',
  receiptTitleFontSize: '13',
  bodyFontSize: '12',
  studentMetaFontSize: '11'
}

export const DEFAULT_RECEIPT_TYPES: ReceiptTypeItem[] = [
  {
    id: 1,
    title: 'Student Fee Receipt',
    subtitle: 'Official Tuition & Term Collection',
    prefix: 'REC-2026-',
    startNo: '1001',
    classes: ['All Classes'],
    designId: 1,
    designName: 'Design 1 (Executive Modern)',
    themeColor: '#0f766e',
    isActive: true,
    schoolName: 'Cosmopolitan International Academy',
    tagline: 'Excellence in Education & Character Building',
    address: 'Knowledge Park, Institutional Enclave, Sector 62, New Delhi - 110001',
    affiliation: 'Affiliated to CBSE Board • Affiliation No: 2130892 • School Code: 84920',
    phone: '+91 11 2894 5821 / +91 98765 43210',
    email: 'accounts@cosmopolitan.edu.in',
    website: 'www.cosmopolitan.edu.in',
    session: '2026-27',
    currency: '₹',
    watermarkEnabled: true,
    watermarkText: 'PAID',
    showQrCode: true,
    showBarcode: true,
    signatory1: 'Authorized Cashier / Accountant',
    signatory2: 'Principal / Bursar',
    showStamp: true,
    termsAndConditions: '1. Fees once paid are non-refundable.\n2. Please preserve this receipt for future administrative reference.\n3. Dishonored cheques/reversals are subject to a ₹500 penalty.',
    footerNote: 'This is a computer-generated fee receipt and does not require a physical signature if verified digitally.',
    date: '28/11/2026',
    time: '10:00 AM'
  },
  {
    id: 2,
    title: 'Institutional Fee Invoice',
    subtitle: 'Itemized Term Billing & Clearance Record',
    prefix: 'INV/2026/',
    startNo: '501',
    classes: ['Class IX', 'Class X', 'Class XI - Science', 'Class XII - Science'],
    designId: 2,
    designName: 'Design 2 (Corporate Minimalist)',
    themeColor: '#1e293b',
    isActive: false,
    schoolName: 'Cosmopolitan International Academy',
    tagline: 'Excellence in Education & Character Building',
    address: 'Knowledge Park, Institutional Enclave, Sector 62, New Delhi - 110001',
    affiliation: 'Affiliated to CBSE Board • Affiliation No: 2130892 • School Code: 84920',
    phone: '+91 11 2894 5821 / +91 98765 43210',
    email: 'accounts@cosmopolitan.edu.in',
    website: 'www.cosmopolitan.edu.in',
    session: '2026-27',
    currency: '₹',
    watermarkEnabled: true,
    watermarkText: 'VERIFIED',
    showQrCode: true,
    showBarcode: true,
    signatory1: 'Authorized Accounts Clerk',
    signatory2: 'Administrative Officer',
    showStamp: true,
    termsAndConditions: '1. Fees once paid are non-refundable.\n2. Official clearance invoice valid for annual hall tickets.',
    footerNote: 'Generated automatically by Academy Setu ERP portal.',
    date: '26/11/2026',
    time: '02:30 PM'
  },
  {
    id: 3,
    title: 'Tuition & Term Fee Voucher',
    subtitle: 'Authorized Academic Fee Voucher',
    prefix: 'FEE/2026/',
    startNo: '201',
    classes: ['Class I', 'Class II', 'Class III', 'Class IV', 'Class V'],
    designId: 3,
    designName: 'Design 3 (Royal Academy)',
    themeColor: '#3730a3',
    isActive: false,
    schoolName: 'Cosmopolitan International Academy',
    tagline: 'Excellence in Education & Character Building',
    address: 'Knowledge Park, Institutional Enclave, Sector 62, New Delhi - 110001',
    affiliation: 'Affiliated to CBSE Board • Affiliation No: 2130892 • School Code: 84920',
    phone: '+91 11 2894 5821 / +91 98765 43210',
    email: 'accounts@cosmopolitan.edu.in',
    website: 'www.cosmopolitan.edu.in',
    session: '2026-27',
    currency: '₹',
    watermarkEnabled: true,
    watermarkText: 'FEES PAID',
    showQrCode: true,
    showBarcode: true,
    signatory1: 'Bursar & Accounts Incharge',
    signatory2: 'Head of Institution',
    showStamp: true,
    termsAndConditions: '1. Official receipt for primary academic schooling.\n2. Subject to realization of remittance.',
    footerNote: 'Valid with official institutional watermark and seal.',
    date: '24/11/2026',
    time: '11:15 AM'
  },
  {
    id: 4,
    title: 'Smart Digital QR Fee Receipt',
    subtitle: 'Dynamic UPI Verification & GST Validation',
    prefix: 'DIGI-REC-',
    startNo: '101',
    classes: ['All Classes'],
    designId: 4,
    designName: 'Design 4 (Smart Digital QR)',
    themeColor: '#059669',
    isActive: false,
    schoolName: 'Cosmopolitan International Academy',
    tagline: 'Excellence in Education & Character Building',
    address: 'Knowledge Park, Institutional Enclave, Sector 62, New Delhi - 110001',
    affiliation: 'Affiliated to CBSE Board • Affiliation No: 2130892 • School Code: 84920',
    phone: '+91 11 2894 5821 / +91 98765 43210',
    email: 'accounts@cosmopolitan.edu.in',
    website: 'www.cosmopolitan.edu.in',
    session: '2026-27',
    currency: '₹',
    watermarkEnabled: true,
    watermarkText: 'E-PAID',
    showQrCode: true,
    showBarcode: true,
    signatory1: 'Finance Controller',
    signatory2: 'Authorized Signatory',
    showStamp: true,
    termsAndConditions: '1. Digital E-Invoice recognized under IT Rule 2026.\n2. Scan QR code to verify authenticity in real-time.',
    footerNote: 'Digitally verified e-receipt authenticated via Setu Gateway.',
    date: '22/11/2026',
    time: '04:45 PM'
  }
]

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
  date: '28/11/2026',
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

export function receiptItemToConfig(item: ReceiptTypeItem): InvoiceTemplateConfig {
  return {
    templateId: item.designId,
    schoolName: item.schoolName || DEFAULT_CONFIG.schoolName,
    tagline: item.tagline || DEFAULT_CONFIG.tagline,
    address: item.address || DEFAULT_CONFIG.address,
    affiliation: item.affiliation || DEFAULT_CONFIG.affiliation,
    phone: item.phone || DEFAULT_CONFIG.phone,
    email: item.email || DEFAULT_CONFIG.email,
    website: item.website || DEFAULT_CONFIG.website,
    logoUrl: item.logoUrl || DEFAULT_CONFIG.logoUrl,
    receiptTitle: item.title || DEFAULT_CONFIG.receiptTitle,
    receiptPrefix: item.prefix || DEFAULT_CONFIG.receiptPrefix,
    session: item.session || DEFAULT_CONFIG.session,
    currency: item.currency || DEFAULT_CONFIG.currency,
    accentColor: item.themeColor || DEFAULT_CONFIG.accentColor,
    watermarkEnabled: item.watermarkEnabled !== undefined ? item.watermarkEnabled : DEFAULT_CONFIG.watermarkEnabled,
    watermarkText: item.watermarkText || DEFAULT_CONFIG.watermarkText,
    showQrCode: item.showQrCode !== undefined ? item.showQrCode : DEFAULT_CONFIG.showQrCode,
    showBarcode: item.showBarcode !== undefined ? item.showBarcode : DEFAULT_CONFIG.showBarcode,
    showDualCopy: false,
    signatory1: item.signatory1 || DEFAULT_CONFIG.signatory1,
    signature1Url: item.signature1Url || DEFAULT_CONFIG.signature1Url,
    signatory2: item.signatory2 || DEFAULT_CONFIG.signatory2,
    signature2Url: item.signature2Url || DEFAULT_CONFIG.signature2Url,
    stampUrl: item.stampUrl || DEFAULT_CONFIG.stampUrl,
    showStamp: item.showStamp !== undefined ? item.showStamp : DEFAULT_CONFIG.showStamp,
    termsAndConditions: item.termsAndConditions || DEFAULT_CONFIG.termsAndConditions,
    footerNote: item.footerNote || DEFAULT_CONFIG.footerNote,
    schoolNameFontSize: item.schoolNameFontSize || DEFAULT_CONFIG.schoolNameFontSize,
    receiptTitleFontSize: item.receiptTitleFontSize || DEFAULT_CONFIG.receiptTitleFontSize,
    bodyFontSize: item.bodyFontSize || DEFAULT_CONFIG.bodyFontSize,
    studentMetaFontSize: item.studentMetaFontSize || DEFAULT_CONFIG.studentMetaFontSize
  }
}

// Reusable Receipt Renderer used across List Preview Modal & Customizer
// ── Direct On-Template Text Resizing Quick Bar ──
export function FeeReceiptOnTemplateSizingBar({
  config,
  onUpdateConfig
}: {
  config: InvoiceTemplateConfig;
  onUpdateConfig?: (field: keyof InvoiceTemplateConfig, value: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 mb-3 bg-teal-50/95 dark:bg-slate-800/95 border border-teal-200 dark:border-teal-700 rounded-xl shadow-xs print:hidden select-none">
      <div className="flex items-center gap-1.5 text-xs font-bold text-teal-900 dark:text-teal-200">
        <Type className="w-3.5 h-3.5 text-[#0f766e]" />
        <span>Resize Text on Template:</span>
      </div>
      <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
        {/* Institute Name */}
        <div className="flex items-center gap-1 bg-white dark:bg-slate-700 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-600 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">Institute:</span>
          <button
            type="button"
            onClick={() => onUpdateConfig?.('schoolNameFontSize', String(Math.max(12, Number(config.schoolNameFontSize || 22) - 1)))}
            className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-600 hover:bg-slate-200 text-slate-800 dark:text-slate-100 font-black text-[10px] flex items-center justify-center cursor-pointer shadow-2xs"
            title="Make Institute Name smaller (Less A-)"
          >
            A-
          </button>
          <span className="font-mono text-[10.5px] font-black text-[#0f766e] min-w-5 text-center">{config.schoolNameFontSize || 22}px</span>
          <button
            type="button"
            onClick={() => onUpdateConfig?.('schoolNameFontSize', String(Math.min(36, Number(config.schoolNameFontSize || 22) + 1)))}
            className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-600 hover:bg-slate-200 text-slate-800 dark:text-slate-100 font-black text-[10px] flex items-center justify-center cursor-pointer shadow-2xs"
            title="Make Institute Name bigger (More A+)"
          >
            A+
          </button>
        </div>

        {/* Receipt Title */}
        <div className="flex items-center gap-1 bg-white dark:bg-slate-700 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-600 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">Title:</span>
          <button
            type="button"
            onClick={() => onUpdateConfig?.('receiptTitleFontSize', String(Math.max(10, Number(config.receiptTitleFontSize || 13) - 1)))}
            className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-600 hover:bg-slate-200 text-slate-800 dark:text-slate-100 font-black text-[10px] flex items-center justify-center cursor-pointer shadow-2xs"
            title="Make Receipt Title smaller (Less A-)"
          >
            A-
          </button>
          <span className="font-mono text-[10.5px] font-black text-[#0f766e] min-w-5 text-center">{config.receiptTitleFontSize || 13}px</span>
          <button
            type="button"
            onClick={() => onUpdateConfig?.('receiptTitleFontSize', String(Math.min(28, Number(config.receiptTitleFontSize || 13) + 1)))}
            className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-600 hover:bg-slate-200 text-slate-800 dark:text-slate-100 font-black text-[10px] flex items-center justify-center cursor-pointer shadow-2xs"
            title="Make Receipt Title bigger (More A+)"
          >
            A+
          </button>
        </div>

        {/* Table Items */}
        <div className="flex items-center gap-1 bg-white dark:bg-slate-700 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-600 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">Table:</span>
          <button
            type="button"
            onClick={() => onUpdateConfig?.('bodyFontSize', String(Math.max(9, Number(config.bodyFontSize || 12) - 1)))}
            className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-600 hover:bg-slate-200 text-slate-800 dark:text-slate-100 font-black text-[10px] flex items-center justify-center cursor-pointer shadow-2xs"
            title="Make Fee Table text smaller (Less A-)"
          >
            A-
          </button>
          <span className="font-mono text-[10.5px] font-black text-[#0f766e] min-w-5 text-center">{config.bodyFontSize || 12}px</span>
          <button
            type="button"
            onClick={() => onUpdateConfig?.('bodyFontSize', String(Math.min(20, Number(config.bodyFontSize || 12) + 1)))}
            className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-600 hover:bg-slate-200 text-slate-800 dark:text-slate-100 font-black text-[10px] flex items-center justify-center cursor-pointer shadow-2xs"
            title="Make Fee Table text bigger (More A+)"
          >
            A+
          </button>
        </div>

        {/* Student Meta Box */}
        <div className="flex items-center gap-1 bg-white dark:bg-slate-700 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-600 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">Student Box:</span>
          <button
            type="button"
            onClick={() => onUpdateConfig?.('studentMetaFontSize', String(Math.max(9, Number(config.studentMetaFontSize || 11) - 1)))}
            className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-600 hover:bg-slate-200 text-slate-800 dark:text-slate-100 font-black text-[10px] flex items-center justify-center cursor-pointer shadow-2xs"
            title="Make Student Details smaller (Less A-)"
          >
            A-
          </button>
          <span className="font-mono text-[10.5px] font-black text-[#0f766e] min-w-5 text-center">{config.studentMetaFontSize || 11}px</span>
          <button
            type="button"
            onClick={() => onUpdateConfig?.('studentMetaFontSize', String(Math.min(18, Number(config.studentMetaFontSize || 11) + 1)))}
            className="w-5 h-5 rounded bg-slate-100 dark:bg-slate-600 hover:bg-slate-200 text-slate-800 dark:text-slate-100 font-black text-[10px] flex items-center justify-center cursor-pointer shadow-2xs"
            title="Make Student Details bigger (More A+)"
          >
            A+
          </button>
        </div>
      </div>
    </div>
  )
}

export function RenderReceiptTemplateView({ 
  config, 
  isMini = false, 
  scale = 1,
  editable = false,
  onUpdateConfig
}: { 
  config: InvoiceTemplateConfig; 
  isMini?: boolean; 
  scale?: number;
  editable?: boolean;
  onUpdateConfig?: (field: keyof InvoiceTemplateConfig, value: string) => void;
}) {
  const totalGross = SAMPLE_STUDENT.items.reduce((s, i) => s + i.gross, 0)
  const totalDiscount = SAMPLE_STUDENT.items.reduce((s, i) => s + i.discount, 0)
  const totalNet = SAMPLE_STUDENT.items.reduce((s, i) => s + i.net, 0)

  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(
    `upi://pay?pa=accounts@okhdfcbank&pn=${encodeURIComponent(config.schoolName)}&am=${totalNet}&cu=INR&tn=${encodeURIComponent(SAMPLE_STUDENT.receiptNo)}`
  )}`

  return (
    <div
      className="w-full bg-white text-slate-800 transition-transform origin-top relative"
      style={{ transform: scale !== 1 ? `scale(${scale})` : undefined }}
    >
      <div className={`relative z-10 font-sans ${isMini ? 'space-y-3 text-[11px]' : 'space-y-5 text-xs'}`}>
        
        {/* ── TEMPLATE 1: EXECUTIVE MODERN ── */}
        {config.templateId === 1 && (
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
                    <LiveEditableText 
                      tag="h2"
                      value={config.schoolName}
                      editable={editable && !isMini}
                      onSave={(val) => onUpdateConfig?.('schoolName', val)}
                      className={`font-black tracking-tight leading-tight ${isMini ? 'text-base' : 'text-2xl'}`}
                      style={{ fontSize: config.schoolNameFontSize ? `${config.schoolNameFontSize}px` : undefined }}
                      fontSizeControl={{
                        label: 'Institute Name',
                        value: config.schoolNameFontSize || 22,
                        onChange: (val) => onUpdateConfig?.('schoolNameFontSize', val)
                      }}
                    />
                    <LiveEditableText
                      tag="p"
                      value={config.address}
                      editable={editable && !isMini}
                      onSave={(val) => onUpdateConfig?.('address', val)}
                      className={`text-slate-300 ${isMini ? 'text-[10px]' : 'text-xs'}`}
                    />
                    <LiveEditableText
                      tag="p"
                      value={config.affiliation}
                      editable={editable && !isMini}
                      onSave={(val) => onUpdateConfig?.('affiliation', val)}
                      className="text-[10px] text-orange-200 font-semibold"
                    />
                  </div>
                </div>

                <div className="text-right space-y-1 shrink-0">
                  <LiveEditableText 
                    tag="span"
                    value={config.receiptTitle}
                    editable={editable && !isMini}
                    onSave={(val) => onUpdateConfig?.('receiptTitle', val)}
                    className="inline-block px-3 py-1 rounded-full bg-white text-slate-900 font-black text-xs uppercase shadow-sm"
                    style={{ fontSize: config.receiptTitleFontSize ? `${config.receiptTitleFontSize}px` : undefined }}
                    fontSizeControl={{
                      label: 'Receipt Title',
                      value: config.receiptTitleFontSize || 13,
                      onChange: (val) => onUpdateConfig?.('receiptTitleFontSize', val)
                    }}
                  />
                  <div className="text-xs font-mono font-bold text-white pt-1">
                    No: {config.receiptPrefix}10482
                  </div>
                  <div className="text-xs text-white/90">
                    Date: {SAMPLE_STUDENT.date}
                  </div>
                </div>
              </div>
            </div>

            <div 
              className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
              style={{ fontSize: config.studentMetaFontSize ? `${config.studentMetaFontSize}px` : undefined }}
            >
              <div>
                <LiveEditableText
                  tag="span"
                  value="Student Name"
                  editable={editable && !isMini}
                  className="text-[10px] uppercase font-bold text-slate-400 block"
                  fontSizeControl={{
                    label: 'Student Box Size',
                    value: config.studentMetaFontSize || 11,
                    onChange: (val) => onUpdateConfig?.('studentMetaFontSize', val)
                  }}
                />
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
        {config.templateId === 2 && (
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
                  <LiveEditableText 
                    tag="h2"
                    value={config.schoolName}
                    editable={editable && !isMini}
                    onSave={(val) => onUpdateConfig?.('schoolName', val)}
                    className={`font-black tracking-tight leading-tight ${isMini ? 'text-lg' : 'text-2xl'}`} 
                    style={{ color: config.accentColor, fontSize: config.schoolNameFontSize ? `${config.schoolNameFontSize}px` : undefined }}
                    fontSizeControl={{
                      label: 'Institute Name',
                      value: config.schoolNameFontSize || 22,
                      onChange: (val) => onUpdateConfig?.('schoolNameFontSize', val)
                    }}
                  />
                  <LiveEditableText
                    tag="p"
                    value={config.address}
                    editable={editable && !isMini}
                    onSave={(val) => onUpdateConfig?.('address', val)}
                    className="text-xs text-slate-500 font-medium"
                  />
                  <LiveEditableText
                    tag="p"
                    value={config.affiliation}
                    editable={editable && !isMini}
                    onSave={(val) => onUpdateConfig?.('affiliation', val)}
                    className="text-[11px] font-semibold"
                    style={{ color: config.accentColor }}
                  />
                </div>
              </div>

              <div className="sm:text-right space-y-1 shrink-0">
                <LiveEditableText 
                  tag="span"
                  value={config.receiptTitle}
                  editable={editable && !isMini}
                  onSave={(val) => onUpdateConfig?.('receiptTitle', val)}
                  className="inline-block px-3 py-1 rounded-lg text-white font-black text-xs uppercase" 
                  style={{ backgroundColor: config.accentColor, fontSize: config.receiptTitleFontSize ? `${config.receiptTitleFontSize}px` : undefined }}
                  fontSizeControl={{
                    label: 'Receipt Title',
                    value: config.receiptTitleFontSize || 13,
                    onChange: (val) => onUpdateConfig?.('receiptTitleFontSize', val)
                  }}
                />
                <div className="text-xs font-mono font-bold text-slate-800">
                  Invoice No: {config.receiptPrefix}10482
                </div>
                <div className="text-xs text-slate-500">
                  Issued: {SAMPLE_STUDENT.date} &bull; Session: {config.session}
                </div>
              </div>
            </div>

            <div 
              className="p-3.5 rounded-xl border grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs" 
              style={{ backgroundColor: `${config.accentColor}0a`, borderColor: `${config.accentColor}30`, fontSize: config.studentMetaFontSize ? `${config.studentMetaFontSize}px` : undefined }}
            >
              <div>
                <LiveEditableText
                  tag="span"
                  value="Student"
                  editable={editable && !isMini}
                  className="text-[10px] uppercase font-bold block"
                  style={{ color: config.accentColor }}
                  fontSizeControl={{
                    label: 'Student Box Size',
                    value: config.studentMetaFontSize || 11,
                    onChange: (val) => onUpdateConfig?.('studentMetaFontSize', val)
                  }}
                />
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
        {config.templateId === 3 && (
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
              <LiveEditableText 
                tag="h2"
                value={config.schoolName}
                editable={editable && !isMini}
                onSave={(val) => onUpdateConfig?.('schoolName', val)}
                className={`font-serif font-black tracking-wide text-amber-300 leading-tight ${isMini ? 'text-lg' : 'text-2xl'}`}
                style={{ fontSize: config.schoolNameFontSize ? `${config.schoolNameFontSize}px` : undefined }}
                fontSizeControl={{
                  label: 'Institute Name',
                  value: config.schoolNameFontSize || 22,
                  onChange: (val) => onUpdateConfig?.('schoolNameFontSize', val)
                }}
              />
              <LiveEditableText
                tag="p"
                value={config.address}
                editable={editable && !isMini}
                onSave={(val) => onUpdateConfig?.('address', val)}
                className="text-xs text-indigo-200 max-w-xl mx-auto"
              />
              <div className="flex items-center justify-center gap-4 text-[11px] text-amber-200/90 font-medium pt-1">
                <LiveEditableText
                  tag="span"
                  value={config.affiliation}
                  editable={editable && !isMini}
                  onSave={(val) => onUpdateConfig?.('affiliation', val)}
                />
                <span>&bull;</span>
                <span>Session: {config.session}</span>
              </div>
            </div>

            <div 
              className="border border-indigo-900 rounded-xl p-3 bg-indigo-50/50 flex justify-between items-center text-xs"
              style={{ fontSize: config.studentMetaFontSize ? `${config.studentMetaFontSize}px` : undefined }}
            >
              <div className="flex items-center gap-2.5">
                <LiveEditableText 
                  tag="span"
                  value={config.receiptTitle}
                  editable={editable && !isMini}
                  onSave={(val) => onUpdateConfig?.('receiptTitle', val)}
                  className="px-2.5 py-1 rounded bg-indigo-900 text-amber-300 font-black text-xs uppercase tracking-wider"
                  style={{ fontSize: config.receiptTitleFontSize ? `${config.receiptTitleFontSize}px` : undefined }}
                  fontSizeControl={{
                    label: 'Receipt Title',
                    value: config.receiptTitleFontSize || 13,
                    onChange: (val) => onUpdateConfig?.('receiptTitleFontSize', val)
                  }}
                />
                <span className="font-bold text-indigo-950">
                  Scholar: <strong>{SAMPLE_STUDENT.name}</strong> ({SAMPLE_STUDENT.class} - {SAMPLE_STUDENT.section})
                </span>
              </div>
              <div className="text-right text-indigo-900 font-bold">
                <span>Receipt: {config.receiptPrefix}10482 &bull; Date: {SAMPLE_STUDENT.date}</span>
              </div>
            </div>
          </>
        )}

        {/* ── TEMPLATE 4: SMART DIGITAL QR ── */}
        {config.templateId === 4 && (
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
                    <span 
                      className="px-2 py-0.5 rounded text-white text-[9px] font-black uppercase" 
                      style={{ backgroundColor: config.accentColor, fontSize: config.receiptTitleFontSize ? `${config.receiptTitleFontSize}px` : undefined }}
                    >
                      E-INVOICE &bull; GSTIN VALIDATED
                    </span>
                    <span className="text-xs text-slate-400 font-mono">CODE: 84920</span>
                  </div>
                  <LiveEditableText 
                    tag="h2"
                    value={config.schoolName}
                    editable={editable && !isMini}
                    onSave={(val) => onUpdateConfig?.('schoolName', val)}
                    className={`font-black tracking-tight leading-tight ${isMini ? 'text-lg' : 'text-2xl'}`} 
                    style={{ color: config.accentColor, fontSize: config.schoolNameFontSize ? `${config.schoolNameFontSize}px` : undefined }}
                    fontSizeControl={{
                      label: 'Institute Name',
                      value: config.schoolNameFontSize || 22,
                      onChange: (val) => onUpdateConfig?.('schoolNameFontSize', val)
                    }}
                  />
                  <LiveEditableText
                    tag="p"
                    value={config.address}
                    editable={editable && !isMini}
                    onSave={(val) => onUpdateConfig?.('address', val)}
                    className="text-xs text-slate-500"
                  />
                  <LiveEditableText
                    tag="p"
                    value={config.affiliation}
                    editable={editable && !isMini}
                    onSave={(val) => onUpdateConfig?.('affiliation', val)}
                    className="text-[11px] font-semibold"
                    style={{ color: config.accentColor }}
                  />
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

            <div 
              className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs"
              style={{ fontSize: config.studentMetaFontSize ? `${config.studentMetaFontSize}px` : undefined }}
            >
              <div>
                <LiveEditableText
                  tag="span"
                  value="Student"
                  editable={editable && !isMini}
                  className="text-[10px] uppercase font-bold text-slate-400 block"
                  fontSizeControl={{
                    label: 'Student Box Size',
                    value: config.studentMetaFontSize || 11,
                    onChange: (val) => onUpdateConfig?.('studentMetaFontSize', val)
                  }}
                />
                <strong className="text-slate-900 font-black">{SAMPLE_STUDENT.name}</strong>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Class &bull; Roll</span>
                <strong className="text-slate-900 font-bold">{SAMPLE_STUDENT.class} - {SAMPLE_STUDENT.section} (R: {SAMPLE_STUDENT.rollNo})</strong>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Receipt ID</span>
                <strong className="text-slate-900 font-mono font-bold">{config.receiptPrefix}10482</strong>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Payment Mode</span>
                <strong className="font-bold" style={{ color: config.accentColor }}>{SAMPLE_STUDENT.paymentMode}</strong>
              </div>
            </div>
          </>
        )}

        {/* ── ITEMIZED FEE TABLE ── */}
        <div 
          className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs"
          style={{ fontSize: config.bodyFontSize ? `${config.bodyFontSize}px` : undefined }}
        >
          <table className="w-full text-xs text-left border-collapse">
            <thead
              className="text-white text-[11px] font-black uppercase tracking-wider"
              style={{ backgroundColor: config.accentColor }}
            >
              <tr>
                <th className="py-2.5 px-3.5 w-10 text-center">#</th>
                <th className="py-2.5 px-3.5">
                  <LiveEditableText
                    tag="span"
                    value="Fee Particulars"
                    editable={editable && !isMini}
                    fontSizeControl={{
                      label: 'Table Items Size',
                      value: config.bodyFontSize || 12,
                      onChange: (val) => onUpdateConfig?.('bodyFontSize', val)
                    }}
                  />
                </th>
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

        {/* Amount In Words & Ref */}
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

        {/* Barcode Token */}
        {config.showBarcode && (
          <div className="flex items-center justify-between p-2 rounded-xl bg-slate-100/70 border border-slate-200 text-[10px] text-slate-500">
            <span className="font-mono tracking-widest text-sm font-bold text-slate-800">
              * {config.receiptPrefix}10482 *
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

        {/* Signatures & Seal */}
        <div className={`flex justify-between items-end text-xs relative ${isMini ? 'pt-4' : 'pt-6'}`}>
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

        {/* Footer Note */}
        <div className="pt-2 border-t border-slate-100 text-center text-[10px] text-slate-400">
          {config.footerNote}
        </div>

      </div>
    </div>
  )
}

export default function SetupFeeReceiptPage() {
  const router = useRouter()
  const [types, setTypes] = useState<ReceiptTypeItem[]>([])
  const [loading, setLoading] = useState(true)
  const [previewItem, setPreviewItem] = useState<ReceiptTypeItem | null>(null)
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const [activeView, setActiveView] = useState<'TABLE' | 'GRID'>('TABLE')
  const [modalZoom, setModalZoom] = useState<number>(100)

  // Load types from localStorage (or fallback to defaults)
  useEffect(() => {
    loadReceiptTypes()
  }, [])

  const loadReceiptTypes = () => {
    setLoading(true)
    try {
      const saved = localStorage.getItem('school_fee_receipt_types')
      if (saved) {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed) && parsed.length > 0) {
          setTypes(parsed)
          setLoading(false)
          return
        }
      }
      // Initialize with defaults if none saved
      setTypes(DEFAULT_RECEIPT_TYPES)
      localStorage.setItem('school_fee_receipt_types', JSON.stringify(DEFAULT_RECEIPT_TYPES))
    } catch (e) {
      console.error(e)
      setTypes(DEFAULT_RECEIPT_TYPES)
    } finally {
      setLoading(false)
    }
  }

  // Set default active template
  const handleSetActive = (id: number | string) => {
    const updated = types.map(t => ({
      ...t,
      isActive: t.id === id
    }))
    setTypes(updated)
    try {
      localStorage.setItem('school_fee_receipt_types', JSON.stringify(updated))
      const target = updated.find(t => t.id === id)
      if (target) {
        localStorage.setItem('school_fee_invoice_template_id', String(target.designId))
        const cfg = receiptItemToConfig(target)
        localStorage.setItem('school_fee_invoice_design_config', JSON.stringify(cfg))
      }
    } catch (e) {}
    setToastMessage(`"${types.find(t => t.id === id)?.title}" set as active default receipt!`)
    setTimeout(() => setToastMessage(null), 3000)
  }

  // Delete a receipt template
  const handleDelete = (id: number | string) => {
    if (!confirm('Are you sure you want to delete this fee receipt template?')) return
    const updated = types.filter(t => t.id !== id)
    setTypes(updated)
    try {
      localStorage.setItem('school_fee_receipt_types', JSON.stringify(updated))
    } catch (e) {}
    setToastMessage('Fee receipt template removed successfully.')
    setTimeout(() => setToastMessage(null), 3000)
  }

  // Types list
  const filteredTypes = types

  return (
    <div className="flex flex-col gap-6 w-full pb-14 animate-in fade-in duration-300">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 bg-[#0f766e] text-white px-5 py-3 rounded-xl shadow-xl flex items-center gap-2 text-xs font-bold animate-in slide-in-from-top-4 duration-300">
          <CheckCircle2 className="w-4 h-4 text-emerald-300" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ── HEADER (MATCHING CERTIFICATE TYPE HEADER) ── */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 md:p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <span>Setup Fee Receipt</span>
            <span className="text-xs bg-teal-50 dark:bg-teal-900/40 text-[#0f766e] dark:text-teal-300 border border-teal-200 dark:border-teal-800 px-2.5 py-0.5 rounded-full font-bold">
              {types.length} Templates
            </span>
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Configure fee receipt categories, serial numbering, multiple applicable classes, and print layouts
          </p>
        </div>
        
        <div className="flex items-center gap-3 flex-wrap">
          {/* Quick View Switcher Pill */}
          <div className="flex items-center p-0.5 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setActiveView('TABLE')}
              className={`px-2.5 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${
                activeView === 'TABLE' ? 'bg-white dark:bg-slate-800 text-[#0f766e] shadow-2xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Table View
            </button>
            <button
              type="button"
              onClick={() => setActiveView('GRID')}
              className={`px-2.5 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${
                activeView === 'GRID' ? 'bg-white dark:bg-slate-800 text-[#0f766e] shadow-2xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              4 Templates Grid
            </button>
          </div>

          {/* Fees Collection Link */}
          <Link 
            href="/institute/fees-collection" 
            className="px-3.5 h-9 flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-900 text-slate-700 dark:text-slate-200 transition-colors text-xs font-bold shadow-2xs"
          >
            <FileText className="w-4 h-4 text-slate-500" />
            <span>Fees Collection</span>
          </Link>

          {/* Add Receipt Type Button */}
          <Link 
            href="/institute/fees-collection/invoice-design/create" 
            className="px-4 h-9 flex items-center gap-1.5 rounded-lg bg-[#0f766e] text-white hover:bg-teal-800 transition-colors shadow-sm text-xs font-black cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Receipt Type</span>
          </Link>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 1. SETUP CERTIFICATE STYLE DATA TABLE */}
      {/* ===================================================================== */}
      {activeView === 'TABLE' && (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 md:p-6 shadow-xs overflow-hidden">
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
            <table className="w-full text-xs text-center whitespace-nowrap">
              <thead className="bg-slate-50 dark:bg-slate-800/80 font-black text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="px-4 py-4 text-left">S. No.</th>
                  <th className="px-4 py-4 text-left">Receipt Title &amp; Subtitle</th>
                  <th className="px-4 py-4">Prefix / Serial</th>
                  <th className="px-4 py-4 text-left">Applicable Classes</th>
                  <th className="px-4 py-4">Receipt Design</th>
                  <th className="px-4 py-4">Default Status</th>
                  <th className="px-4 py-4">Created At</th>
                  <th className="px-4 py-4">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredTypes.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center text-slate-400 font-medium">
                      No fee receipt types found matching your criteria.
                    </td>
                  </tr>
                ) : (
                  filteredTypes.map((item, i) => (
                    <tr 
                      key={item.id} 
                      className={`border-b border-slate-100 dark:border-slate-700/50 last:border-0 hover:bg-slate-50/70 dark:hover:bg-slate-700/30 transition-colors ${
                        item.isActive ? 'bg-teal-50/30 dark:bg-teal-950/20' : ''
                      }`}
                    >
                      <td className="px-4 py-4 text-left text-slate-500 font-semibold">{i + 1}.</td>
                      
                      {/* Title & Subtitle */}
                      <td className="px-4 py-4 text-left">
                        <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                          <span>{item.title}</span>
                          {item.isActive && (
                            <span className="text-[9px] bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300 px-2 py-0.5 rounded-full font-black">
                              Default
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400 font-medium mt-0.5">{item.subtitle}</div>
                      </td>

                      {/* Prefix & Start No */}
                      <td className="px-4 py-4">
                        <span className="font-mono font-bold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 px-2.5 py-1 rounded-md text-[11px] border border-slate-200 dark:border-slate-600">
                          {item.prefix}{item.startNo}
                        </span>
                      </td>

                      {/* Multiple Applicable Classes */}
                      <td className="px-4 py-4 text-left">
                        <div className="flex flex-wrap items-center gap-1 max-w-xs">
                          {item.classes.slice(0, 3).map((cls, idx) => (
                            <span key={idx} className="bg-teal-50 dark:bg-teal-900/40 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 text-[10px] font-bold px-2 py-0.5 rounded-md">
                              {cls}
                            </span>
                          ))}
                          {item.classes.length > 3 && (
                            <span className="bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-[10px] font-bold px-1.5 py-0.5 rounded-md">
                              +{item.classes.length - 3} more
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Receipt Design & Theme Palette Swatch */}
                      <td className="px-4 py-4">
                        <div className="flex justify-center">
                          <button
                            type="button"
                            onClick={() => setPreviewItem(item)}
                            className="group flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:border-teal-500 hover:bg-teal-50/50 transition-all shadow-2xs cursor-pointer"
                            title="Click to view full receipt design preview"
                          >
                            <span 
                              className="w-3.5 h-3.5 rounded-full border border-black/10 shrink-0 shadow-2xs"
                              style={{ backgroundColor: item.themeColor || '#0f766e' }}
                            />
                            <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 group-hover:text-[#0f766e] flex items-center gap-1">
                              <span>Design {item.designId}</span>
                              <Eye className="w-3 h-3 text-slate-400 group-hover:text-[#0f766e]" />
                            </span>
                          </button>
                        </div>
                      </td>

                      {/* Default Toggle / Status */}
                      <td className="px-4 py-4">
                        {item.isActive ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[10px] font-black">
                            <Check className="w-3 h-3" /> Active Default
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSetActive(item.id)}
                            className="px-2.5 py-1 rounded-full border border-slate-200 hover:border-teal-500 hover:bg-teal-50 text-slate-500 hover:text-teal-700 text-[10px] font-bold transition-all cursor-pointer"
                          >
                            Set as Default
                          </button>
                        )}
                      </td>

                      {/* Created Date */}
                      <td className="px-4 py-4">
                        <div className="flex flex-col text-[10px] text-slate-500">
                          <span className="font-semibold text-slate-700 dark:text-slate-300">🗓 {item.date}</span>
                          <span>🕒 {item.time}</span>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-4">
                        <div className="flex items-center justify-center gap-1.5">
                          <button 
                            type="button"
                            onClick={() => setPreviewItem(item)}
                            title="Preview Fee Receipt Design"
                            className="w-7 h-7 rounded-md bg-teal-50 text-teal-700 flex items-center justify-center hover:bg-teal-100 border border-teal-100 transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <Link 
                            href={`/institute/fees-collection/invoice-design/create?id=${item.id}`}
                            title="Edit Receipt Template"
                            className="w-7 h-7 rounded-md bg-emerald-50 text-emerald-700 flex items-center justify-center hover:bg-emerald-100 border border-emerald-100 transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </Link>
                          <button 
                            type="button"
                            onClick={() => handleDelete(item.id)}
                            title="Delete Receipt Type"
                            className="w-7 h-7 rounded-md bg-red-50 text-red-600 flex items-center justify-center hover:bg-red-100 border border-red-100 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Table Footer Info */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-5 text-xs font-medium text-slate-500">
            <span>Showing 1-{filteredTypes.length} of {types.length} Entries</span>
            <div className="flex gap-1">
              <button className="px-3 py-1.5 rounded hover:bg-slate-100 text-slate-400">«</button>
              <button className="px-3 py-1.5 rounded hover:bg-slate-100 text-slate-400">‹</button>
              <button className="px-3 py-1.5 rounded bg-[#0f766e] text-white font-bold shadow-xs">1</button>
              <button className="px-3 py-1.5 rounded hover:bg-slate-100 text-slate-400">›</button>
              <button className="px-3 py-1.5 rounded hover:bg-slate-100 text-slate-400">»</button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 2. 4 TEMPLATES GRID VIEW (OPTIONAL SWITCH) */}
      {/* ===================================================================== */}
      {activeView === 'GRID' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
          {[
            {
              id: 1,
              name: 'Executive Modern',
              desc: 'Bold geometric header, high-contrast slate subtotal block, dynamic accent ribbon. Perfect for secondary schools & institutes.',
              accent: '#0f766e',
              features: ['Angled Accent Banner', 'Student Meta Box', 'Double Signature Slots', 'Watermark Supported']
            },
            {
              id: 2,
              name: 'Corporate Minimalist',
              desc: 'Clean and modern layout with clean border aesthetics, clear fee head lines, discount chips, and organized student meta.',
              accent: '#1e293b',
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
          ].map(tpl => {
            const matchedItem = types.find(t => t.designId === tpl.id)
            const isCurrentlyActive = matchedItem?.isActive || false

            return (
              <div
                key={tpl.id}
                onClick={() => {
                  if (matchedItem) handleSetActive(matchedItem.id)
                }}
                className={`bg-white dark:bg-slate-800 rounded-2xl border-2 p-4 flex flex-col justify-between transition-all duration-200 cursor-pointer shadow-xs hover:shadow-md ${
                  isCurrentlyActive
                    ? 'border-[#0f766e] ring-4 ring-teal-500/10'
                    : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: tpl.accent }} />
                      <span>Template {tpl.id} &bull; {tpl.name}</span>
                    </span>
                    {isCurrentlyActive ? (
                      <span className="px-2 py-0.5 rounded-full bg-teal-50 text-[#0f766e] text-[10px] font-black border border-teal-200 flex items-center gap-1">
                        <Check className="w-3 h-3" /> Active
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-slate-400 group-hover:text-teal-600">
                        Click to select
                      </span>
                    )}
                  </div>

                  {/* Thumbnail Container */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-2 overflow-hidden h-72 relative">
                    <div className="pointer-events-none select-none origin-top scale-[0.42] w-[238%]">
                      <RenderReceiptTemplateView
                        config={matchedItem ? receiptItemToConfig(matchedItem) : { ...DEFAULT_CONFIG, templateId: tpl.id, accentColor: tpl.accent }}
                        isMini={true}
                      />
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    {tpl.desc}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 mt-3 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      if (matchedItem) setPreviewItem(matchedItem)
                    }}
                    className="text-xs font-bold text-[#0f766e] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" /> Full Preview
                  </button>
                  <Link
                    href={`/institute/fees-collection/invoice-design/create?id=${matchedItem?.id || tpl.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="text-xs font-bold text-slate-600 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Edit
                  </Link>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* ===================================================================== */}
      {/* ─── FULL HIGH-RESOLUTION RECEIPT PREVIEW MODAL (LIKE CERTIFICATE) ─── */}
      {/* ===================================================================== */}
      {previewItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-4xl max-h-[92vh] overflow-hidden flex flex-col">
            
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between bg-slate-50 dark:bg-slate-900/50 shrink-0">
              <div>
                <h3 className="font-black text-slate-800 dark:text-slate-100 text-base flex items-center gap-2">
                  <span>{previewItem.title}</span>
                  <span className="text-[10px] bg-teal-100 dark:bg-teal-900/60 text-teal-800 dark:text-teal-300 px-2.5 py-0.5 rounded-full font-bold">
                    {previewItem.designName}
                  </span>
                  {previewItem.isActive && (
                    <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">
                      Active Default
                    </span>
                  )}
                </h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  Prefix: <strong className="font-mono text-slate-700 dark:text-slate-300">{previewItem.prefix}{previewItem.startNo}</strong> &bull; Applicable to: {previewItem.classes.join(', ')}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {/* Font Size Sizing (Less A- / More A+) */}
                <div className="flex items-center bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 text-xs">
                  <span className="text-[10px] font-bold text-slate-400 px-1.5 flex items-center gap-1">
                    <Type className="w-3 h-3 text-[#0f766e]" />
                    <span>Font:</span>
                  </span>
                  <button
                    type="button"
                    title="Make receipt text smaller (Less A-)"
                    onClick={() => {
                      if (!previewItem) return
                      setPreviewItem({
                        ...previewItem,
                        schoolNameFontSize: String(Math.max(12, Number(previewItem.schoolNameFontSize || 22) - 1)),
                        receiptTitleFontSize: String(Math.max(10, Number(previewItem.receiptTitleFontSize || 13) - 1)),
                        bodyFontSize: String(Math.max(9, Number(previewItem.bodyFontSize || 12) - 1)),
                        studentMetaFontSize: String(Math.max(9, Number(previewItem.studentMetaFontSize || 11) - 1))
                      })
                    }}
                    className="p-1 px-1.5 hover:bg-slate-100 rounded text-slate-700 font-black cursor-pointer text-xs"
                  >
                    A-
                  </button>
                  <button
                    type="button"
                    title="Make receipt text larger (More A+)"
                    onClick={() => {
                      if (!previewItem) return
                      setPreviewItem({
                        ...previewItem,
                        schoolNameFontSize: String(Math.min(36, Number(previewItem.schoolNameFontSize || 22) + 1)),
                        receiptTitleFontSize: String(Math.min(28, Number(previewItem.receiptTitleFontSize || 13) + 1)),
                        bodyFontSize: String(Math.min(20, Number(previewItem.bodyFontSize || 12) + 1)),
                        studentMetaFontSize: String(Math.min(18, Number(previewItem.studentMetaFontSize || 11) + 1))
                      })
                    }}
                    className="p-1 px-1.5 hover:bg-slate-100 rounded text-slate-700 font-black cursor-pointer text-xs"
                  >
                    A+
                  </button>
                </div>

                <div className="flex items-center bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setModalZoom(prev => Math.max(60, prev - 10))}
                    className="p-1 hover:bg-slate-100 rounded text-slate-600 cursor-pointer"
                    title="Zoom Out"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-2 font-mono font-bold text-[11px] text-slate-700">{modalZoom}%</span>
                  <button
                    type="button"
                    onClick={() => setModalZoom(prev => Math.min(130, prev + 10))}
                    className="p-1 hover:bg-slate-100 rounded text-slate-600 cursor-pointer"
                    title="Zoom In"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button 
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Modal Receipt Viewport */}
            <div className="p-6 md:p-8 flex flex-col items-center justify-start bg-slate-100 dark:bg-slate-900/60 overflow-y-auto flex-1">
              <div className="w-full max-w-2xl mb-3">
                <FeeReceiptOnTemplateSizingBar
                  config={receiptItemToConfig(previewItem)}
                  onUpdateConfig={(field, val) => {
                    setPreviewItem(prev => prev ? ({ ...prev, [field]: val }) : null)
                  }}
                />
              </div>
              <div
                className="w-full max-w-2xl bg-white rounded-2xl shadow-lg border border-slate-200 p-6 md:p-8 transition-transform duration-200"
                style={{ transform: modalZoom !== 100 ? `scale(${modalZoom / 100})` : undefined, transformOrigin: 'top center' }}
              >
                <RenderReceiptTemplateView
                  config={receiptItemToConfig(previewItem)}
                  isMini={false}
                />
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3.5 border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-between shrink-0">
              <div className="text-xs text-slate-400 font-medium">
                Receipt Layout: <strong>Design {previewItem.designId}</strong> &bull; Color: <span className="font-mono">{previewItem.themeColor}</span>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-xl border border-[#0f766e] text-[#0f766e] hover:bg-teal-50 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Sample</span>
                </button>

                {!previewItem.isActive && (
                  <button
                    type="button"
                    onClick={() => {
                      handleSetActive(previewItem.id)
                      setPreviewItem(prev => prev ? ({ ...prev, isActive: true }) : null)
                    }}
                    className="px-4 py-2 rounded-xl border border-slate-300 hover:border-slate-400 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Set as Default</span>
                  </button>
                )}

                <Link
                  href={`/institute/fees-collection/invoice-design/create?id=${previewItem.id}`}
                  className="px-4 py-2 rounded-xl bg-[#0f766e] hover:bg-teal-700 text-white text-xs font-black flex items-center gap-1.5 shadow-sm"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit Template</span>
                </Link>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  )
}
