'use client'

import React, { useState, useEffect, useRef, Suspense } from 'react'
import {
  ArrowLeft, Check, Save, Printer, RefreshCw, Eye, Sliders, Palette,
  Building2, School, Phone, Mail, MapPin, QrCode, FileText, CheckCircle2,
  Sparkles, Layers, ShieldCheck, ArrowRight, Stamp, Upload, X,
  CheckSquare, Square, AlertCircle, ZoomIn, ZoomOut, RotateCcw,
  Award, LayoutTemplate, UserCheck, Users, Calendar, Type
} from 'lucide-react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { toast } from 'sonner'
import {
  InvoiceTemplateConfig,
  ReceiptTypeItem,
  DEFAULT_CONFIG,
  DEFAULT_RECEIPT_TYPES,
  receiptItemToConfig,
  RenderReceiptTemplateView,
  FeeReceiptOnTemplateSizingBar,
  OfficialStampSeal
} from '../page'
import { ALL_CLASSES } from '@/lib/curriculum'

const RECEIPT_TITLE_PRESETS = [
  {
    title: 'Student Fee Receipt',
    subtitle: 'Official Tuition & Term Collection',
    prefix: 'REC-2026-',
    tag: 'Tuition'
  },
  {
    title: 'Institutional Fee Invoice',
    subtitle: 'Itemized Term Billing & Clearance Record',
    prefix: 'INV/2026/',
    tag: 'Invoice'
  },
  {
    title: 'Tuition & Term Fee Voucher',
    subtitle: 'Authorized Academic Fee Voucher',
    prefix: 'FEE/2026/',
    tag: 'Voucher'
  },
  {
    title: 'Hostel & Transport Fee Receipt',
    subtitle: 'Facility & Commute Fee Clearance',
    prefix: 'HT/2026/',
    tag: 'Hostel & Transport'
  },
  {
    title: 'Quarterly Assessment & Exam Voucher',
    subtitle: 'Examination Fee & Admit Card Clearance',
    prefix: 'EXAM/2026/',
    tag: 'Examination'
  },
  {
    title: 'Admission & Registration Fee Receipt',
    subtitle: 'Institutional Enrollment & Scholar Token',
    prefix: 'ADM-REC/',
    tag: 'Admission'
  },
  {
    title: 'Library & Lab Clearance Receipt',
    subtitle: 'Practical & Learning Resource Assessment',
    prefix: 'LIB/2026/',
    tag: 'Library'
  }
]

const RECEIPT_COLOR_PRESETS = [
  { name: 'Deep Teal', hex: '#0f766e' },
  { name: 'Classic Slate / Orange', hex: '#ea580c' },
  { name: 'Royal Navy / Indigo', hex: '#3730a3' },
  { name: 'Emerald Green', hex: '#059669' },
  { name: 'Burgundy / Rose', hex: '#be123c' },
  { name: 'Charcoal Dark', hex: '#1e293b' },
  { name: 'Electric Blue', hex: '#2563eb' },
  { name: 'Warm Amber', hex: '#d97706' },
]

function loadInstituteAddedClasses(): string[] {
  if (typeof window === 'undefined') return ALL_CLASSES
  const classesSet = new Set<string>()

  try {
    const saved = localStorage.getItem('school_masters_classes')
    if (saved) {
      const parsed = JSON.parse(saved)
      if (Array.isArray(parsed)) {
        parsed.filter((c: any) => !c.deleted).forEach((c: any) => {
          const name = (c.className || c.name || c.title || '').trim()
          if (name) classesSet.add(name)
        })
      }
    }
  } catch (e) {}

  try {
    const saved = localStorage.getItem('school_classes')
    if (saved) {
      const parsed = JSON.parse(saved)
      if (Array.isArray(parsed)) {
        parsed.forEach((c: any) => {
          const name = typeof c === 'string' ? c.trim() : (c.className || c.name || '').trim()
          if (name) classesSet.add(name)
        })
      }
    }
  } catch (e) {}

  if (classesSet.size === 0) {
    ALL_CLASSES.forEach(c => classesSet.add(c))
  }

  return Array.from(classesSet)
}

function CreateReceiptTypeContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const editId = searchParams.get('id')

  // Top Settings
  const [prefix, setPrefix] = useState('REC-2026-')
  const [startNo, setStartNo] = useState('1001')
  const [title, setTitle] = useState('Student Fee Receipt')
  const [subtitle, setSubtitle] = useState('Official Tuition & Term Collection')

  // Target Classes
  const [availableClasses, setAvailableClasses] = useState<string[]>([])
  const [selectedClasses, setSelectedClasses] = useState<string[]>(['All Classes'])

  // Theme & Design Selection
  const [themeColor, setThemeColor] = useState<string>('#0f766e')
  const [selectedDesign, setSelectedDesign] = useState<1 | 2 | 3 | 4>(1)
  const [customHexInput, setCustomHexInput] = useState('#0f766e')

  // Live Canvas Preview Scale
  const [previewScale, setPreviewScale] = useState<number>(0.92)

  // Institute Header & Branding
  const [schoolName, setSchoolName] = useState('Cosmopolitan International Academy')
  const [tagline, setTagline] = useState('Excellence in Education & Character Building')
  const [affiliation, setAffiliation] = useState('Affiliated to CBSE Board • Affiliation No: 2130892 • School Code: 84920')
  const [address, setAddress] = useState('Knowledge Park, Institutional Enclave, Sector 62, New Delhi - 110001')
  const [phone, setPhone] = useState('+91 11 2894 5821 / +91 98765 43210')
  const [email, setEmail] = useState('accounts@cosmopolitan.edu.in')
  const [website, setWebsite] = useState('www.cosmopolitan.edu.in')
  const [schoolLogo, setSchoolLogo] = useState('')

  // Receipt Particulars & Verification Toggles
  const [session, setSession] = useState('2026-27')
  const [currency, setCurrency] = useState('₹')
  const [watermarkEnabled, setWatermarkEnabled] = useState(true)
  const [watermarkText, setWatermarkText] = useState('PAID')
  const [showQrCode, setShowQrCode] = useState(true)
  const [showBarcode, setShowBarcode] = useState(true)
  const [termsAndConditions, setTermsAndConditions] = useState(
    '1. Fees once paid are non-refundable.\n2. Please preserve this receipt for future administrative reference.\n3. Dishonored cheques/reversals are subject to a ₹500 penalty.'
  )
  const [footerNote, setFooterNote] = useState(
    'This is a computer-generated fee receipt and does not require a physical signature if verified digitally.'
  )

  // Signatures & Stamp
  const [signatory1, setSignatory1] = useState('Authorized Cashier / Accountant')
  const [signature1Url, setSignature1Url] = useState('')
  const [signatory2, setSignatory2] = useState('Principal / Bursar')
  const [signature2Url, setSignature2Url] = useState('')
  const [showStamp, setShowStamp] = useState(true)
  const [stampUrl, setStampUrl] = useState('')
  const [isDefaultActive, setIsDefaultActive] = useState(false)

  // Typography & Font Sizing (A- / A+ Real-Time Controls)
  const [schoolNameFontSize, setSchoolNameFontSize] = useState<string>('22')
  const [receiptTitleFontSize, setReceiptTitleFontSize] = useState<string>('13')
  const [bodyFontSize, setBodyFontSize] = useState<string>('12')
  const [studentMetaFontSize, setStudentMetaFontSize] = useState<string>('11')

  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const logoFileInputRef = useRef<HTMLInputElement>(null)
  const sign1FileInputRef = useRef<HTMLInputElement>(null)
  const sign2FileInputRef = useRef<HTMLInputElement>(null)
  const stampFileInputRef = useRef<HTMLInputElement>(null)

  // Load classes & item data on mount
  useEffect(() => {
    const cls = loadInstituteAddedClasses()
    setAvailableClasses(cls)

    // Load saved institute details if any
    try {
      const savedSchool = localStorage.getItem('school_institute_details')
      if (savedSchool) {
        const parsed = JSON.parse(savedSchool)
        if (parsed.name) setSchoolName(parsed.name)
        if (parsed.address) setAddress(parsed.address)
        if (parsed.phone) setPhone(parsed.phone)
        if (parsed.email) setEmail(parsed.email)
        if (parsed.affiliation) setAffiliation(parsed.affiliation)
        if (parsed.logo) setSchoolLogo(parsed.logo)
      }
    } catch (e) {}

    // If editing existing item
    if (editId) {
      try {
        const saved = localStorage.getItem('school_fee_receipt_types')
        if (saved) {
          const parsed: ReceiptTypeItem[] = JSON.parse(saved)
          const target = parsed.find(t => String(t.id) === String(editId))
          if (target) {
            setTitle(target.title || 'Student Fee Receipt')
            setSubtitle(target.subtitle || 'Official Tuition & Term Collection')
            setPrefix(target.prefix || 'REC-2026-')
            setStartNo(target.startNo || '1001')
            setSelectedClasses(target.classes && target.classes.length > 0 ? target.classes : ['All Classes'])
            setSelectedDesign(target.designId || 1)
            setThemeColor(target.themeColor || '#0f766e')
            setCustomHexInput(target.themeColor || '#0f766e')
            setIsDefaultActive(!!target.isActive)
            if (target.schoolName) setSchoolName(target.schoolName)
            if (target.tagline) setTagline(target.tagline)
            if (target.address) setAddress(target.address)
            if (target.affiliation) setAffiliation(target.affiliation)
            if (target.phone) setPhone(target.phone)
            if (target.email) setEmail(target.email)
            if (target.website) setWebsite(target.website)
            if (target.logoUrl) setSchoolLogo(target.logoUrl)
            if (target.session) setSession(target.session)
            if (target.currency) setCurrency(target.currency)
            if (target.watermarkEnabled !== undefined) setWatermarkEnabled(target.watermarkEnabled)
            if (target.watermarkText) setWatermarkText(target.watermarkText)
            if (target.showQrCode !== undefined) setShowQrCode(target.showQrCode)
            if (target.showBarcode !== undefined) setShowBarcode(target.showBarcode)
            if (target.signatory1) setSignatory1(target.signatory1)
            if (target.signature1Url) setSignature1Url(target.signature1Url)
            if (target.signatory2) setSignatory2(target.signatory2)
            if (target.signature2Url) setSignature2Url(target.signature2Url)
            if (target.stampUrl) setStampUrl(target.stampUrl)
            if (target.showStamp !== undefined) setShowStamp(target.showStamp)
            if (target.termsAndConditions) setTermsAndConditions(target.termsAndConditions)
            if (target.footerNote) setFooterNote(target.footerNote)
            if (target.schoolNameFontSize) setSchoolNameFontSize(target.schoolNameFontSize)
            if (target.receiptTitleFontSize) setReceiptTitleFontSize(target.receiptTitleFontSize)
            if (target.bodyFontSize) setBodyFontSize(target.bodyFontSize)
            if (target.studentMetaFontSize) setStudentMetaFontSize(target.studentMetaFontSize)
          }
        }
      } catch (e) {
        console.error('Failed to load item for edit', e)
      }
    }
  }, [editId])

  // Class Selection Handlers
  const handleToggleClass = (className: string) => {
    if (className === 'All Classes') {
      setSelectedClasses(['All Classes'])
      return
    }

    setSelectedClasses(prev => {
      const withoutAll = prev.filter(c => c !== 'All Classes')
      if (withoutAll.includes(className)) {
        const next = withoutAll.filter(c => c !== className)
        return next.length === 0 ? ['All Classes'] : next
      } else {
        return [...withoutAll, className]
      }
    })
  }

  const handleSelectAllClasses = () => {
    if (selectedClasses.length === availableClasses.length) {
      setSelectedClasses([])
    } else {
      setSelectedClasses([...availableClasses])
    }
  }

  // Preset Title Handler
  const handleApplyTitlePreset = (preset: typeof RECEIPT_TITLE_PRESETS[0]) => {
    setTitle(preset.title)
    setSubtitle(preset.subtitle)
    setPrefix(preset.prefix)
    setToastMessage(`Applied preset: ${preset.title}`)
    setTimeout(() => setToastMessage(null), 2500)
  }

  // Theme Color Handler
  const handleColorSelect = (hex: string) => {
    setThemeColor(hex)
    setCustomHexInput(hex)
  }

  const handleCustomHexChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value
    setCustomHexInput(val)
    if (/^#[0-9A-Fa-f]{6}$/.test(val)) {
      setThemeColor(val)
    }
  }

  // File Upload Helper
  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (url: string) => void,
    label: string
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
      setter(dataUrl)
      setToastMessage(`${label} uploaded and applied!`)
      setTimeout(() => setToastMessage(null), 2500)
    }
    reader.readAsDataURL(file)
  }

  // Live Config Object for Real-Time Canvas
  const liveConfig: InvoiceTemplateConfig = {
    templateId: selectedDesign,
    schoolName,
    tagline,
    address,
    affiliation,
    phone,
    email,
    website,
    logoUrl: schoolLogo,
    receiptTitle: title,
    receiptPrefix: prefix,
    session,
    currency,
    accentColor: themeColor,
    watermarkEnabled,
    watermarkText,
    showQrCode,
    showBarcode,
    showDualCopy: false,
    signatory1,
    signature1Url,
    signatory2,
    signature2Url,
    stampUrl,
    showStamp,
    termsAndConditions,
    footerNote,
    schoolNameFontSize,
    receiptTitleFontSize,
    bodyFontSize,
    studentMetaFontSize
  }

  // Save Handler
  const handleSave = () => {
    if (!title.trim()) {
      toast.error('Receipt Title / Heading is required!')
      return
    }

    setIsSaving(true)
    try {
      const saved = localStorage.getItem('school_fee_receipt_types')
      let list: ReceiptTypeItem[] = saved ? JSON.parse(saved) : [...DEFAULT_RECEIPT_TYPES]

      const designNames: Record<number, string> = {
        1: 'Design 1 (Executive Modern)',
        2: 'Design 2 (Corporate Minimalist)',
        3: 'Design 3 (Royal Academy)',
        4: 'Design 4 (Smart Digital QR)'
      }

      const now = new Date()
      const formattedDate = now.toLocaleDateString('en-GB')
      const formattedTime = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })

      const itemPayload: ReceiptTypeItem = {
        id: editId ? (isNaN(Number(editId)) ? editId : Number(editId)) : Date.now(),
        title: title.trim(),
        subtitle: subtitle.trim() || 'Official Tuition & Term Collection',
        prefix: prefix.trim() || 'REC-2026-',
        startNo: startNo.trim() || '1001',
        classes: selectedClasses.length > 0 ? selectedClasses : ['All Classes'],
        designId: selectedDesign,
        designName: designNames[selectedDesign] || `Design ${selectedDesign}`,
        themeColor,
        isActive: isDefaultActive,
        schoolName,
        tagline,
        address,
        affiliation,
        phone,
        email,
        website,
        logoUrl: schoolLogo,
        session,
        currency,
        watermarkEnabled,
        watermarkText,
        showQrCode,
        showBarcode,
        signatory1,
        signature1Url,
        signatory2,
        signature2Url,
        stampUrl,
        showStamp,
        termsAndConditions,
        footerNote,
        schoolNameFontSize,
        receiptTitleFontSize,
        bodyFontSize,
        studentMetaFontSize,
        date: formattedDate,
        time: formattedTime
      }

      if (editId) {
        list = list.map(item => 
          String(item.id) === String(editId) 
            ? { ...item, ...itemPayload } 
            : (isDefaultActive ? { ...item, isActive: false } : item)
        )
      } else {
        if (isDefaultActive) {
          list = list.map(item => ({ ...item, isActive: false }))
        }
        list.push(itemPayload)
      }

      localStorage.setItem('school_fee_receipt_types', JSON.stringify(list))

      // Sync active template settings for Fee Collection
      if (isDefaultActive || list.length === 1) {
        localStorage.setItem('school_fee_invoice_template_id', String(selectedDesign))
        localStorage.setItem('school_fee_invoice_design_config', JSON.stringify(liveConfig))
      }

      toast.success(editId ? 'Fee receipt template updated successfully!' : 'New fee receipt type created successfully!')
      router.push('/institute/fees-collection/invoice-design')
    } catch (e) {
      console.error(e)
      toast.error('Failed to save fee receipt template')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-6 w-full pb-20 animate-in fade-in duration-300">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 bg-[#0f766e] text-white px-5 py-3 rounded-xl shadow-xl flex items-center gap-2 text-xs font-bold animate-in slide-in-from-top-4 duration-300">
          <CheckCircle2 className="w-4 h-4 text-emerald-300" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ── TOP HEADER BAR (MATCHING CERTIFICATE TYPE CREATE) ── */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-900/40 text-[#0f766e] dark:text-teal-300 flex items-center justify-center font-bold shadow-xs">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-black text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <span>{editId ? 'Edit Fee Receipt Type' : 'Configure Fee Receipt Type'}</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider bg-teal-100 text-[#0f766e] dark:bg-teal-900/60 dark:text-teal-200">
                Setup Wizard
              </span>
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              Create a fee receipt template setup applicable to multiple target classes with live editing &amp; theme color
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link 
            href="/institute/fees-collection/invoice-design" 
            className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl border border-slate-200 dark:border-slate-700 transition-colors"
          >
            Cancel
          </Link>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="px-5 py-2 text-xs font-bold text-white bg-[#0f766e] hover:bg-teal-700 rounded-xl shadow-md transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            <Check className="w-4 h-4 stroke-[2.5]" />
            <span>{isSaving ? 'Saving...' : 'Save Fee Receipt Type'}</span>
          </button>
        </div>
      </div>

      {/* ── MAIN FULL-WIDTH DESIGNING WIZARD CARD ── */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 md:p-8 shadow-sm flex flex-col gap-9">
        
        {/* ─── 1. NUMBERING & SERIAL SETUP ─── */}
        <section>
          <div className="flex items-center gap-4 mb-4">
            <div className="w-6 h-6 rounded-full bg-[#0f766e] text-white font-bold text-xs flex items-center justify-center shrink-0">
              1
            </div>
            <h2 className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider">
              Fee Receipt Numbering &amp; Serial Setup
            </h2>
            <div className="h-px bg-slate-200 dark:bg-slate-700 flex-1"></div>
          </div>

          <div className="bg-slate-50 dark:bg-slate-900/40 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-4 mb-4">
            
            {/* Primary Receipt Title Field */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-[#0f766e]" />
                  <span>Receipt Title / Type Heading <span className="text-red-500">*</span></span>
                </label>
                <span className="text-[11px] text-slate-400 font-medium">Updates live on fee receipt canvas</span>
              </div>
              <input 
                type="text" 
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Student Fee Receipt, Tuition & Term Fee Voucher" 
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm font-bold outline-none focus:border-[#0f766e] transition-all text-slate-800 dark:text-slate-100 shadow-xs" 
              />
              
              {/* Examples and Quick Presets */}
              <div className="pt-1 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400">
                    Popular Fee Receipt Examples (Click to apply):
                  </span>
                  <span className="text-[10px] text-[#0f766e] font-semibold">
                    1-Click Auto-Fill
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {RECEIPT_TITLE_PRESETS.map((p) => {
                    const isCurrent = title.toLowerCase() === p.title.toLowerCase()
                    return (
                      <button
                        key={p.title}
                        type="button"
                        onClick={() => handleApplyTitlePreset(p)}
                        className={`text-[11px] px-3 py-1.5 rounded-xl border font-bold transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer ${
                          isCurrent
                            ? 'bg-[#0f766e] text-white border-[#0f766e] shadow-xs scale-102 ring-2 ring-teal-500/20'
                            : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-teal-400 hover:bg-teal-50/50'
                        }`}
                      >
                        <span>{p.title}</span>
                        {isCurrent && <Check className="w-3 h-3 stroke-[3]" />}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Subtitle / Category Tagline */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Receipt Subtitle &bull; Category Tagline
              </label>
              <input 
                type="text" 
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="e.g. Official Tuition & Term Collection" 
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs outline-none focus:border-[#0f766e] transition-all text-slate-800 dark:text-slate-200 shadow-xs" 
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50 dark:bg-slate-900/40 p-5 rounded-2xl border border-slate-200 dark:border-slate-700">
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Receipt Serial Prefix <span className="text-red-500">*</span>
              </label>
              <input 
                type="text" 
                value={prefix}
                onChange={(e) => setPrefix(e.target.value)}
                placeholder="e.g. REC-2026-" 
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm outline-none focus:border-[#0f766e] transition-all text-slate-800 dark:text-slate-200 font-mono shadow-xs font-bold" 
              />
              <span className="text-[11px] text-slate-400">Prefix will appear before every issued receipt number (e.g. REC-2026-1001)</span>
            </div>
            
            <div className="flex flex-col gap-2">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Receipt No. Start From <span className="text-red-500">*</span>
              </label>
              <input 
                type="text" 
                value={startNo}
                onChange={(e) => setStartNo(e.target.value)}
                placeholder="e.g. 1001" 
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-sm outline-none focus:border-[#0f766e] transition-all text-slate-800 dark:text-slate-200 font-mono shadow-xs font-bold" 
              />
              <span className="text-[11px] text-slate-400">Initial sequence counter for newly issued fee receipts</span>
            </div>
          </div>
        </section>

        {/* ─── 2. APPLICABLE TARGET CLASSES ─── */}
        <section>
          <div className="flex items-center gap-4 mb-4">
            <div className="w-6 h-6 rounded-full bg-[#0f766e] text-white font-bold text-xs flex items-center justify-center shrink-0">
              2
            </div>
            <h2 className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider">
              Applicable Classes (Select Multiple Target Classes) <span className="text-red-500">*</span>
            </h2>
            <div className="h-px bg-slate-200 dark:bg-slate-700 flex-1"></div>
          </div>

          <p className="text-xs text-slate-500 mb-3">
            Select the classes eligible for this fee receipt template. All student fee collections in selected classes will use this layout.
          </p>

          <div className="bg-slate-50 dark:bg-slate-900/60 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-4">
            
            {/* Quick Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSelectAllClasses}
                  className="px-3.5 py-1.5 rounded-xl bg-teal-50 dark:bg-teal-900/40 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800 text-xs font-bold hover:bg-teal-100 transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer"
                >
                  {selectedClasses.length === availableClasses.length ? (
                    <>
                      <CheckSquare className="w-3.5 h-3.5" />
                      <span>Deselect All</span>
                    </>
                  ) : (
                    <>
                      <Square className="w-3.5 h-3.5" />
                      <span>Select All ({availableClasses.length})</span>
                    </>
                  )}
                </button>

                <span className="text-xs text-slate-500 font-medium">
                  <strong>{selectedClasses.length}</strong> of <strong>{availableClasses.length}</strong> classes selected
                </span>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="defaultActiveCheck"
                  checked={isDefaultActive}
                  onChange={(e) => setIsDefaultActive(e.target.checked)}
                  className="w-4 h-4 text-teal-600 rounded cursor-pointer"
                />
                <label htmlFor="defaultActiveCheck" className="text-xs font-bold text-slate-700 cursor-pointer">
                  Set as Default Active Receipt for School
                </label>
              </div>
            </div>

            {/* Checkbox Chips Grid (Matching Certificate Type) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 max-h-56 overflow-y-auto p-1">
              <button
                type="button"
                onClick={() => handleToggleClass('All Classes')}
                className={`px-3 py-2 rounded-xl text-xs font-bold border text-left flex items-center justify-between transition-all cursor-pointer ${
                  selectedClasses.includes('All Classes')
                    ? 'bg-[#0f766e] text-white border-[#0f766e] shadow-xs'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-teal-400'
                }`}
              >
                <span className="truncate">All Classes</span>
                {selectedClasses.includes('All Classes') ? (
                  <Check className="w-3.5 h-3.5 stroke-[3] shrink-0 ml-1 text-white" />
                ) : (
                  <span className="w-3.5 h-3.5 rounded-xs border border-slate-300 dark:border-slate-600 shrink-0 ml-1"></span>
                )}
              </button>

              {availableClasses.map((cls) => {
                const isSelected = selectedClasses.includes(cls)

                return (
                  <button
                    key={cls}
                    type="button"
                    onClick={() => handleToggleClass(cls)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold border text-left flex items-center justify-between transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#0f766e] text-white border-[#0f766e] shadow-xs'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-teal-400'
                    }`}
                  >
                    <span className="truncate">{cls}</span>
                    {isSelected ? (
                      <Check className="w-3.5 h-3.5 stroke-[3] shrink-0 ml-1 text-white" />
                    ) : (
                      <span className="w-3.5 h-3.5 rounded-xs border border-slate-300 dark:border-slate-600 shrink-0 ml-1"></span>
                    )}
                  </button>
                )
              })}
            </div>

            {/* Selected Tags Display */}
            {selectedClasses.length > 0 && (
              <div className="pt-3 border-t border-slate-200 dark:border-slate-700 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold text-slate-500 mr-1">Active Classes:</span>
                {selectedClasses.map(cls => (
                  <span 
                    key={cls}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-teal-100/70 dark:bg-teal-900/40 text-teal-800 dark:text-teal-200 rounded-lg text-[11px] font-semibold"
                  >
                    <span>{cls}</span>
                    <X 
                      className="w-3 h-3 cursor-pointer hover:text-red-500" 
                      onClick={() => handleToggleClass(cls)}
                    />
                  </span>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ─── 3. THEME COLOR PALETTE (WHOLE TEMPLATE REACTIVE) ─── */}
        <section>
          <div className="flex items-center gap-4 mb-4">
            <div className="w-6 h-6 rounded-full bg-[#0f766e] text-white font-bold text-xs flex items-center justify-center shrink-0">
              3
            </div>
            <h2 className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-2">
              <Palette className="w-4 h-4 text-[#0f766e]" />
              <span>Theme Color Palette (Whole Fee Receipt Styling)</span>
            </h2>
            <div className="h-px bg-slate-200 dark:bg-slate-700 flex-1"></div>
          </div>

          <p className="text-xs text-slate-500 mb-3">
            Choose a theme color palette. Every element of the fee receipt (header banners, table columns, subtotals, verification badges, and stamp accents) dynamically transforms according to the chosen color.
          </p>

          <div className="bg-slate-50 dark:bg-slate-900/60 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 flex flex-col md:flex-row md:items-center justify-between gap-5">
            {/* Presets */}
            <div className="flex flex-wrap items-center gap-2">
              {RECEIPT_COLOR_PRESETS.map((preset) => {
                const isSelected = themeColor.toLowerCase() === preset.hex.toLowerCase()
                return (
                  <button
                    key={preset.hex}
                    type="button"
                    onClick={() => handleColorSelect(preset.hex)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-white dark:bg-slate-800 border-[#0f766e] shadow-md ring-2 ring-teal-500/20 scale-105'
                        : 'bg-white/80 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <span 
                      className="w-4 h-4 rounded-full border border-black/10 shrink-0 shadow-2xs" 
                      style={{ backgroundColor: preset.hex }}
                    />
                    <span className="text-slate-700 dark:text-slate-200">{preset.name}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 text-[#0f766e] stroke-[3]" />}
                  </button>
                )
              })}
            </div>

            {/* Custom Hex Picker */}
            <div className="flex items-center gap-3 border-t md:border-t-0 md:border-l border-slate-200 dark:border-slate-700 pt-3 md:pt-0 md:pl-5 shrink-0">
              <div className="flex items-center gap-2">
                <input 
                  type="color" 
                  value={themeColor}
                  onChange={(e) => handleColorSelect(e.target.value)}
                  className="w-9 h-9 rounded-xl border border-slate-200 cursor-pointer p-0.5 bg-white"
                  title="Choose custom color"
                />
                <div className="flex flex-col">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Custom Hex</span>
                  <input 
                    type="text" 
                    value={customHexInput}
                    onChange={handleCustomHexChange}
                    className="w-24 px-2 py-1 text-xs font-mono font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg outline-none focus:border-[#0f766e] uppercase"
                    placeholder="#0F766E"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ─── 4. TEMPLATE SELECTION (4 DESIGNS) ─── */}
        <section>
          <div className="flex items-center gap-4 mb-4">
            <div className="w-6 h-6 rounded-full bg-[#0f766e] text-white font-bold text-xs flex items-center justify-center shrink-0">
              4
            </div>
            <h2 className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-2">
              <LayoutTemplate className="w-4 h-4 text-[#0f766e]" />
              <span>Fee Receipt Design Selection <span className="text-red-500">*</span></span>
            </h2>
            <div className="h-px bg-slate-200 dark:bg-slate-700 flex-1"></div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { id: 1, name: 'Design 1: Executive Modern', desc: 'Angled accent ribbon with bold dark banner' },
              { id: 2, name: 'Design 2: Corporate Minimalist', desc: 'Crisp borders with clean ledger table aesthetics' },
              { id: 3, name: 'Design 3: Royal Academy', desc: 'Heritage deep navy banner with gold serif accents' },
              { id: 4, name: 'Design 4: Smart Digital QR', desc: 'UPI verification QR with GSTIN tax validation' },
            ].map(item => {
              const isSelected = selectedDesign === item.id

              return (
                <div 
                  key={item.id} 
                  onClick={() => setSelectedDesign(item.id as 1 | 2 | 3 | 4)}
                  className={`flex flex-col gap-3 p-3.5 rounded-2xl border-2 cursor-pointer transition-all ${
                    isSelected 
                      ? 'border-[#0f766e] bg-teal-50/40 dark:bg-teal-950/20 shadow-md ring-2 ring-teal-500/20 scale-[1.01]' 
                      : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 bg-white dark:bg-slate-800'
                  }`}
                >
                  {/* Miniature Preview Thumbnail */}
                  <div className="w-full h-44 rounded-xl border border-slate-200 bg-slate-50 p-2 overflow-hidden relative">
                    <div className="pointer-events-none select-none origin-top scale-[0.38] w-[263%]">
                      <RenderReceiptTemplateView
                        config={{ ...liveConfig, templateId: item.id }}
                        isMini={true}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 px-1">
                    <div className="flex flex-col">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                        {item.name}
                      </span>
                      <span className="text-[10px] text-slate-400 line-clamp-1">
                        {item.desc}
                      </span>
                    </div>

                    <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                      isSelected ? 'border-[#0f766e] bg-[#0f766e] text-white' : 'border-slate-300'
                    }`}>
                      {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        {/* ─── QUICK TYPOGRAPHY & FONT SIZING CONTROLS ─── */}
        <div className="border border-slate-200/90 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-850 p-4 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Type className="w-4 h-4 text-[#0f766e] dark:text-teal-400" />
              <span className="text-xs font-black text-slate-800 dark:text-slate-100 uppercase tracking-wide">
                Quick Typography &amp; Font Sizing Controls (Less / More A- &amp; A+)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-slate-400 font-semibold">
                Customize institute name, receipt title, table items, and student details font sizes in real time
              </span>
              <button
                type="button"
                onClick={() => {
                  setSchoolNameFontSize('22')
                  setReceiptTitleFontSize('13')
                  setBodyFontSize('12')
                  setStudentMetaFontSize('11')
                }}
                className="text-[10px] font-bold text-[#0f766e] hover:text-teal-700 underline ml-2 cursor-pointer"
              >
                Reset Defaults
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* 1. School / Institute Name Font Size */}
            <div className="flex items-center justify-between gap-1.5 bg-slate-50 dark:bg-slate-800/60 px-3 py-2 rounded-xl border border-slate-200/70 dark:border-slate-700">
              <div className="flex items-center gap-1 shrink-0">
                <span className="font-bold text-slate-700 dark:text-slate-200 text-[10.5px]">Institute Name:</span>
                <span className="font-mono font-black text-[#0f766e] dark:text-teal-400 text-[10.5px] bg-teal-50 dark:bg-teal-950/60 px-1 rounded">{schoolNameFontSize}px</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  title="Make Institute Name smaller (Less)"
                  onClick={() => setSchoolNameFontSize(prev => String(Math.max(12, Number(prev) - 1)))}
                  className="w-5 h-5 rounded bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 hover:bg-slate-100 flex items-center justify-center font-black text-[10px] text-slate-700 dark:text-slate-200 shadow-2xs cursor-pointer"
                >
                  A-
                </button>
                <input
                  type="range"
                  min="12"
                  max="36"
                  step="1"
                  value={Number(schoolNameFontSize) || 22}
                  onChange={e => setSchoolNameFontSize(e.target.value)}
                  className="w-14 sm:w-16 accent-[#0f766e] h-1 bg-slate-200 dark:bg-slate-700 rounded-lg cursor-pointer"
                />
                <button
                  type="button"
                  title="Make Institute Name bigger (More)"
                  onClick={() => setSchoolNameFontSize(prev => String(Math.min(36, Number(prev) + 1)))}
                  className="w-5 h-5 rounded bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 hover:bg-slate-100 flex items-center justify-center font-black text-[10px] text-slate-700 dark:text-slate-200 shadow-2xs cursor-pointer"
                >
                  A+
                </button>
              </div>
            </div>

            {/* 2. Receipt Title Font Size */}
            <div className="flex items-center justify-between gap-1.5 bg-slate-50 dark:bg-slate-800/60 px-3 py-2 rounded-xl border border-slate-200/70 dark:border-slate-700">
              <div className="flex items-center gap-1 shrink-0">
                <span className="font-bold text-slate-700 dark:text-slate-200 text-[10.5px]">Receipt Title:</span>
                <span className="font-mono font-black text-[#0f766e] dark:text-teal-400 text-[10.5px] bg-teal-50 dark:bg-teal-950/60 px-1 rounded">{receiptTitleFontSize}px</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  title="Make Receipt Title smaller (Less)"
                  onClick={() => setReceiptTitleFontSize(prev => String(Math.max(10, Number(prev) - 1)))}
                  className="w-5 h-5 rounded bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 hover:bg-slate-100 flex items-center justify-center font-black text-[10px] text-slate-700 dark:text-slate-200 shadow-2xs cursor-pointer"
                >
                  A-
                </button>
                <input
                  type="range"
                  min="10"
                  max="28"
                  step="1"
                  value={Number(receiptTitleFontSize) || 13}
                  onChange={e => setReceiptTitleFontSize(e.target.value)}
                  className="w-14 sm:w-16 accent-[#0f766e] h-1 bg-slate-200 dark:bg-slate-700 rounded-lg cursor-pointer"
                />
                <button
                  type="button"
                  title="Make Receipt Title bigger (More)"
                  onClick={() => setReceiptTitleFontSize(prev => String(Math.min(28, Number(prev) + 1)))}
                  className="w-5 h-5 rounded bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 hover:bg-slate-100 flex items-center justify-center font-black text-[10px] text-slate-700 dark:text-slate-200 shadow-2xs cursor-pointer"
                >
                  A+
                </button>
              </div>
            </div>

            {/* 3. Fee Table Particulars Font Size */}
            <div className="flex items-center justify-between gap-1.5 bg-slate-50 dark:bg-slate-800/60 px-3 py-2 rounded-xl border border-slate-200/70 dark:border-slate-700">
              <div className="flex items-center gap-1 shrink-0">
                <span className="font-bold text-slate-700 dark:text-slate-200 text-[10.5px]">Table Items:</span>
                <span className="font-mono font-black text-[#0f766e] dark:text-teal-400 text-[10.5px] bg-teal-50 dark:bg-teal-950/60 px-1 rounded">{bodyFontSize}px</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  title="Make Table Items smaller (Less)"
                  onClick={() => setBodyFontSize(prev => String(Math.max(9, Number(prev) - 1)))}
                  className="w-5 h-5 rounded bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 hover:bg-slate-100 flex items-center justify-center font-black text-[10px] text-slate-700 dark:text-slate-200 shadow-2xs cursor-pointer"
                >
                  A-
                </button>
                <input
                  type="range"
                  min="9"
                  max="20"
                  step="1"
                  value={Number(bodyFontSize) || 12}
                  onChange={e => setBodyFontSize(e.target.value)}
                  className="w-14 sm:w-16 accent-[#0f766e] h-1 bg-slate-200 dark:bg-slate-700 rounded-lg cursor-pointer"
                />
                <button
                  type="button"
                  title="Make Table Items bigger (More)"
                  onClick={() => setBodyFontSize(prev => String(Math.min(20, Number(prev) + 1)))}
                  className="w-5 h-5 rounded bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 hover:bg-slate-100 flex items-center justify-center font-black text-[10px] text-slate-700 dark:text-slate-200 shadow-2xs cursor-pointer"
                >
                  A+
                </button>
              </div>
            </div>

            {/* 4. Student Meta Box Font Size */}
            <div className="flex items-center justify-between gap-1.5 bg-slate-50 dark:bg-slate-800/60 px-3 py-2 rounded-xl border border-slate-200/70 dark:border-slate-700">
              <div className="flex items-center gap-1 shrink-0">
                <span className="font-bold text-slate-700 dark:text-slate-200 text-[10.5px]">Student Box:</span>
                <span className="font-mono font-black text-[#0f766e] dark:text-teal-400 text-[10.5px] bg-teal-50 dark:bg-teal-950/60 px-1 rounded">{studentMetaFontSize}px</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  title="Make Student Box smaller (Less)"
                  onClick={() => setStudentMetaFontSize(prev => String(Math.max(9, Number(prev) - 1)))}
                  className="w-5 h-5 rounded bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 hover:bg-slate-100 flex items-center justify-center font-black text-[10px] text-slate-700 dark:text-slate-200 shadow-2xs cursor-pointer"
                >
                  A-
                </button>
                <input
                  type="range"
                  min="9"
                  max="18"
                  step="1"
                  value={Number(studentMetaFontSize) || 11}
                  onChange={e => setStudentMetaFontSize(e.target.value)}
                  className="w-14 sm:w-16 accent-[#0f766e] h-1 bg-slate-200 dark:bg-slate-700 rounded-lg cursor-pointer"
                />
                <button
                  type="button"
                  title="Make Student Box bigger (More)"
                  onClick={() => setStudentMetaFontSize(prev => String(Math.min(18, Number(prev) + 1)))}
                  className="w-5 h-5 rounded bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 hover:bg-slate-100 flex items-center justify-center font-black text-[10px] text-slate-700 dark:text-slate-200 shadow-2xs cursor-pointer"
                >
                  A+
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ─── 5. LIVE INTERACTIVE RECEIPT CANVAS (FULL-WIDTH DISPLAY) ─── */}
        <section>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-4">
              <div className="w-6 h-6 rounded-full bg-[#0f766e] text-white font-bold text-xs flex items-center justify-center shrink-0">
                5
              </div>
              <h2 className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#0f766e]" />
                <span>Live Interactive Fee Receipt Canvas (Real-Time Rendering)</span>
              </h2>
            </div>
            
            <div className="flex items-center gap-2 flex-wrap">
              {/* Quick Font Sizing Buttons (Less / More A- & A+) */}
              <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
                <span className="text-[10px] font-bold text-slate-400 pl-1 flex items-center gap-1">
                  <Type className="w-3 h-3 text-[#0f766e]" />
                  <span>Text:</span>
                </span>
                <button
                  type="button"
                  title="Decrease all text font sizes (Less A-)"
                  onClick={() => {
                    setSchoolNameFontSize(p => String(Math.max(12, Number(p) - 1)))
                    setReceiptTitleFontSize(p => String(Math.max(10, Number(p) - 1)))
                    setBodyFontSize(p => String(Math.max(9, Number(p) - 1)))
                    setStudentMetaFontSize(p => String(Math.max(9, Number(p) - 1)))
                  }}
                  className="w-6 h-6 flex items-center justify-center rounded-lg hover:bg-white dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-black text-xs cursor-pointer border border-slate-200/60 dark:border-slate-600 shadow-2xs"
                >
                  A-
                </button>
                <button
                  type="button"
                  title="Increase all text font sizes (More A+)"
                  onClick={() => {
                    setSchoolNameFontSize(p => String(Math.min(36, Number(p) + 1)))
                    setReceiptTitleFontSize(p => String(Math.min(28, Number(p) + 1)))
                    setBodyFontSize(p => String(Math.min(20, Number(p) + 1)))
                    setStudentMetaFontSize(p => String(Math.min(18, Number(p) + 1)))
                  }}
                  className="w-6 h-6 flex items-center justify-center rounded-lg hover:bg-white dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-black text-xs cursor-pointer border border-slate-200/60 dark:border-slate-600 shadow-2xs"
                >
                  A+
                </button>
              </div>

              {/* Zoom / Scale Controls */}
              <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
                <button 
                  type="button"
                  onClick={() => setPreviewScale(prev => Math.max(0.55, prev - 0.10))}
                  className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white dark:hover:bg-slate-700 text-slate-600 cursor-pointer"
                title="Zoom Out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono text-[11px] font-bold text-slate-600 px-1">
                {Math.round(previewScale * 100)}%
              </span>
              <button 
                type="button"
                onClick={() => setPreviewScale(prev => Math.min(1.30, prev + 0.10))}
                className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white dark:hover:bg-slate-700 text-slate-600 cursor-pointer"
                title="Zoom In"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button 
                type="button"
                onClick={() => setPreviewScale(0.92)}
                className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white dark:hover:bg-slate-700 text-slate-600 cursor-pointer"
                title="Reset Zoom"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

          {/* Direct Live Template Interactive Sizing Guide Banner */}
          <div className="p-3 bg-teal-50/80 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 rounded-xl mb-4 text-xs font-medium text-teal-900 dark:text-teal-200 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#0f766e] shrink-0" />
            <span>
              <strong>Direct On-Template Text Resizing:</strong> Use the sizing bar directly on top of the receipt below or click directly on any text (Institute Name, Receipt Title, Address, Table Items) to resize font live with <strong>A- / A+</strong> buttons or edit text live!
            </span>
          </div>

          {/* Quick Font Sizing Bar (Placed OUTSIDE the receipt paper) */}
          <div className="mb-3 max-w-2xl mx-auto">
            <FeeReceiptOnTemplateSizingBar
              config={liveConfig}
              onUpdateConfig={(field, val) => {
                if (field === 'schoolName') setSchoolName(val)
                else if (field === 'receiptTitle') setTitle(val)
                else if (field === 'tagline') setTagline(val)
                else if (field === 'address') setAddress(val)
                else if (field === 'affiliation') setAffiliation(val)
                else if (field === 'schoolNameFontSize') setSchoolNameFontSize(String(val))
                else if (field === 'receiptTitleFontSize') setReceiptTitleFontSize(String(val))
                else if (field === 'bodyFontSize') setBodyFontSize(String(val))
                else if (field === 'studentMetaFontSize') setStudentMetaFontSize(String(val))
              }}
            />
          </div>

          <div className="w-full bg-slate-100 dark:bg-slate-900/60 p-6 md:p-8 rounded-2xl border border-slate-200 dark:border-slate-700 flex items-center justify-center overflow-x-auto min-h-[500px]">
            <div
              className="w-full max-w-2xl bg-white rounded-2xl shadow-xl border border-slate-200 p-6 md:p-8 transition-transform duration-200 shrink-0"
              style={{ transform: `scale(${previewScale})`, transformOrigin: 'top center' }}
            >
              <RenderReceiptTemplateView 
                config={liveConfig} 
                isMini={false} 
                editable={true}
                onUpdateConfig={(field, val) => {
                  if (field === 'schoolName') setSchoolName(val)
                  else if (field === 'receiptTitle') setTitle(val)
                  else if (field === 'tagline') setTagline(val)
                  else if (field === 'address') setAddress(val)
                  else if (field === 'affiliation') setAffiliation(val)
                  else if (field === 'schoolNameFontSize') setSchoolNameFontSize(String(val))
                  else if (field === 'receiptTitleFontSize') setReceiptTitleFontSize(String(val))
                  else if (field === 'bodyFontSize') setBodyFontSize(String(val))
                  else if (field === 'studentMetaFontSize') setStudentMetaFontSize(String(val))
                }}
              />
            </div>
          </div>
        </section>

        {/* ─── 6. INSTITUTE BRANDING, HEADER & LOGO ─── */}
        <section>
          <div className="flex items-center gap-4 mb-4">
            <div className="w-6 h-6 rounded-full bg-[#0f766e] text-white font-bold text-xs flex items-center justify-center shrink-0">
              6
            </div>
            <h2 className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#0f766e]" />
              <span>Institute Branding, Header &amp; Official Logo</span>
            </h2>
            <div className="h-px bg-slate-200 dark:bg-slate-700 flex-1"></div>
          </div>

          <input 
            ref={logoFileInputRef}
            type="file" 
            accept="image/*" 
            className="hidden" 
            onChange={(e) => handleFileUpload(e, setSchoolLogo, 'Institute Logo')} 
          />

          <div className="bg-slate-50 dark:bg-slate-900/60 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-4">
            
            {/* Logo Row */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-3">
                {schoolLogo ? (
                  <div className="w-14 h-14 rounded-xl border border-slate-200 p-1 bg-white shrink-0 relative shadow-2xs">
                    <img src={schoolLogo} alt="Logo" className="w-full h-full object-contain" />
                    <button
                      type="button"
                      onClick={() => setSchoolLogo('')}
                      className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-red-500 text-white flex items-center justify-center text-[10px]"
                      title="Remove logo"
                    >
                      &times;
                    </button>
                  </div>
                ) : (
                  <div className="w-14 h-14 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-400 flex items-center justify-center shrink-0">
                    <School className="w-7 h-7" />
                  </div>
                )}
                <div>
                  <strong className="text-xs text-slate-800 dark:text-slate-100 block">Institute Crest / Official Logo</strong>
                  <span className="text-[10px] text-slate-400">PNG, JPG, or SVG image (Max 3MB)</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => logoFileInputRef.current?.click()}
                  className="px-4 py-2 rounded-xl bg-[#0f766e] text-white text-xs font-bold hover:bg-teal-700 transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{schoolLogo ? 'Change Logo' : 'Upload Logo'}</span>
                </button>
                {schoolLogo && (
                  <button
                    type="button"
                    onClick={() => setSchoolLogo('')}
                    className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>

            {/* School Name & Tagline */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Institute / School Legal Name <span className="text-red-500">*</span>
                </label>
                <input 
                  type="text" 
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  placeholder="e.g. Cosmopolitan International Academy" 
                  className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#0f766e]" 
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Tagline / Institutional Motto
                </label>
                <input 
                  type="text" 
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="e.g. Excellence in Education & Character Building" 
                  className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#0f766e]" 
                />
              </div>
            </div>

            {/* Board Affiliation & Complete Address */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Board Affiliation &amp; Code
                </label>
                <input 
                  type="text" 
                  value={affiliation}
                  onChange={(e) => setAffiliation(e.target.value)}
                  placeholder="Affiliated to CBSE Board • Affiliation No: 2130892" 
                  className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#0f766e]" 
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Complete Address Line
                </label>
                <input 
                  type="text" 
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Knowledge Park, Institutional Enclave, Sector 62, New Delhi" 
                  className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#0f766e]" 
                />
              </div>
            </div>

            {/* Contact Phones & Accounts Email / Web */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Phone Numbers
                </label>
                <input 
                  type="text" 
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 11 2894 5821 / +91 98765 43210" 
                  className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#0f766e]" 
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Accounts Email &amp; Web
                </label>
                <input 
                  type="text" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="accounts@cosmopolitan.edu.in" 
                  className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#0f766e]" 
                />
              </div>
            </div>

          </div>
        </section>

        {/* ─── 7. FEE PARTICULARS, WATERMARK & VERIFICATION OPTIONS ─── */}
        <section>
          <div className="flex items-center gap-4 mb-4">
            <div className="w-6 h-6 rounded-full bg-[#0f766e] text-white font-bold text-xs flex items-center justify-center shrink-0">
              7
            </div>
            <h2 className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-2">
              <QrCode className="w-4 h-4 text-[#0f766e]" />
              <span>Fee Particulars, Watermark &amp; Verification Toggles</span>
            </h2>
            <div className="h-px bg-slate-200 dark:bg-slate-700 flex-1"></div>
          </div>

          <div className="bg-slate-50 dark:bg-slate-900/60 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-4">
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Academic Session
                </label>
                <input 
                  type="text" 
                  value={session}
                  onChange={(e) => setSession(e.target.value)}
                  placeholder="2026-27" 
                  className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100" 
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Currency Symbol
                </label>
                <input 
                  type="text" 
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  placeholder="₹" 
                  className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100" 
                />
              </div>
            </div>

            {/* Verification Toggles */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-slate-200 dark:border-slate-700">
              <div className="flex items-center justify-between p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">Paid Watermark</span>
                <input
                  type="checkbox"
                  checked={watermarkEnabled}
                  onChange={(e) => setWatermarkEnabled(e.target.checked)}
                  className="w-4 h-4 text-teal-600 rounded cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">UPI QR Verification</span>
                <input
                  type="checkbox"
                  checked={showQrCode}
                  onChange={(e) => setShowQrCode(e.target.checked)}
                  className="w-4 h-4 text-teal-600 rounded cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">Reconciliation Barcode</span>
                <input
                  type="checkbox"
                  checked={showBarcode}
                  onChange={(e) => setShowBarcode(e.target.checked)}
                  className="w-4 h-4 text-teal-600 rounded cursor-pointer"
                />
              </div>
            </div>

            {/* Terms and conditions */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Terms &amp; Instructions Box
              </label>
              <textarea
                rows={3}
                value={termsAndConditions}
                onChange={(e) => setTermsAndConditions(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs font-sans text-slate-800 dark:text-slate-200"
              />
            </div>
          </div>
        </section>

        {/* ─── 8. SIGNATURES & OFFICIAL AUTHORIZATION SEAL ─── */}
        <section>
          <div className="flex items-center gap-4 mb-4">
            <div className="w-6 h-6 rounded-full bg-[#0f766e] text-white font-bold text-xs flex items-center justify-center shrink-0">
              8
            </div>
            <h2 className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-2">
              <Stamp className="w-4 h-4 text-[#0f766e]" />
              <span>Signatures &amp; Official Authorization Seal</span>
            </h2>
            <div className="h-px bg-slate-200 dark:bg-slate-700 flex-1"></div>
          </div>

          <input 
            ref={sign1FileInputRef}
            type="file" 
            accept="image/*" 
            className="hidden" 
            onChange={(e) => handleFileUpload(e, setSignature1Url, 'Cashier Signature')} 
          />
          <input 
            ref={sign2FileInputRef}
            type="file" 
            accept="image/*" 
            className="hidden" 
            onChange={(e) => handleFileUpload(e, setSignature2Url, 'Principal Signature')} 
          />
          <input 
            ref={stampFileInputRef}
            type="file" 
            accept="image/*" 
            className="hidden" 
            onChange={(e) => handleFileUpload(e, setStampUrl, 'Rubber Stamp Seal')} 
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-50 dark:bg-slate-900/60 p-5 rounded-2xl border border-slate-200 dark:border-slate-700">
            
            {/* Signatory 1 (Cashier) */}
            <div className="p-4 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-3">
              <strong className="text-xs text-slate-800 dark:text-slate-100 block">
                Signatory 1 &bull; Cashier / Accounts
              </strong>
              <input 
                type="text" 
                value={signatory1}
                onChange={(e) => setSignatory1(e.target.value)}
                placeholder="Authorized Cashier / Accountant"
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 font-bold"
              />
              <button
                type="button"
                onClick={() => sign1FileInputRef.current?.click()}
                className="w-full py-1.5 px-3 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{signature1Url ? 'Replace Signature' : 'Upload Signature'}</span>
              </button>
            </div>

            {/* Rubber Stamp */}
            <div className="p-4 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-3">
              <div className="flex items-center justify-between">
                <strong className="text-xs text-slate-800 dark:text-slate-100">
                  Official Rubber Stamp Seal
                </strong>
                <input
                  type="checkbox"
                  checked={showStamp}
                  onChange={(e) => setShowStamp(e.target.checked)}
                  className="w-4 h-4 text-teal-600 rounded cursor-pointer"
                />
              </div>
              <p className="text-[10px] text-slate-400">
                Dynamic circular FEES VERIFIED seal with school name &amp; registrar token
              </p>
              <button
                type="button"
                onClick={() => stampFileInputRef.current?.click()}
                className="w-full py-1.5 px-3 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{stampUrl ? 'Replace Custom Stamp' : 'Upload Custom Stamp'}</span>
              </button>
            </div>

            {/* Signatory 2 (Principal) */}
            <div className="p-4 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-3">
              <strong className="text-xs text-slate-800 dark:text-slate-100 block">
                Signatory 2 &bull; Principal / Bursar
              </strong>
              <input 
                type="text" 
                value={signatory2}
                onChange={(e) => setSignatory2(e.target.value)}
                placeholder="Principal / Bursar"
                className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 font-bold"
              />
              <button
                type="button"
                onClick={() => sign2FileInputRef.current?.click()}
                className="w-full py-1.5 px-3 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{signature2Url ? 'Replace Signature' : 'Upload Signature'}</span>
              </button>
            </div>

          </div>
        </section>

        {/* ─── BOTTOM SUBMISSION BAR ─── */}
        <div className="pt-6 border-t border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row items-center justify-between gap-4">
          <Link
            href="/institute/fees-collection/invoice-design"
            className="px-5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-bold"
          >
            ← Back to Setup Fee Receipt
          </Link>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2.5 rounded-xl border border-[#0f766e] text-[#0f766e] hover:bg-teal-50 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print Test Sample</span>
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="px-6 py-2.5 rounded-xl bg-[#0f766e] hover:bg-teal-700 text-white text-xs font-black flex items-center gap-2 shadow-md cursor-pointer transition-all active:scale-[0.99]"
            >
              <Check className="w-4 h-4 stroke-[2.5]" />
              <span>{isSaving ? 'Saving...' : editId ? 'Update Fee Receipt Type' : 'Save Fee Receipt Type'}</span>
            </button>
          </div>
        </div>

      </div>

    </div>
  )
}

export default function CreateReceiptTypePage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3">
          <div className="w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-bold text-slate-500">Loading Fee Receipt Designer...</span>
        </div>
      }
    >
      <CreateReceiptTypeContent />
    </Suspense>
  )
}
