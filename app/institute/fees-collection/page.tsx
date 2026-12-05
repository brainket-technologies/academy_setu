'use client'

import React, { useState, useEffect, useMemo, useRef, Suspense } from 'react'
import Link from 'next/link'
import {
  Search, Upload, Filter, Plus, MoreHorizontal, ChevronLeft, ChevronRight, ChevronDown, ChevronUp,
  ChevronsLeft, ChevronsRight, Receipt, Printer, X, Check, CheckCircle2,
  Clock, DollarSign, Wallet, ArrowRight, ArrowLeft, Download, CreditCard, RotateCcw,
  AlertCircle, Building2, User, Phone, FileText, Trash2, GraduationCap, BookOpen,
  Bed, Bus, Sparkles, ShieldCheck, QrCode, Copy, Image as ImageIcon, CheckCheck,
  Calendar, Layers, CheckSquare, Square, Ticket, Tag, Percent, RefreshCw, UploadCloud,
  Eye, CheckCircle, Mail, MapPin, Coins, Paperclip, Send, Landmark, Sliders, School, Stamp
} from 'lucide-react'
import { useSearchParams } from 'next/navigation'
import { toast } from 'sonner'
import { fetchStudents } from '@/app/institute/students/actions'
import { calculateFinalFee } from '@/components/students/AddStudentWizard'
import { recordCashCollection, fetchCashReceivers, fetchOnlineManualSettings, fetchBankAccounts } from '@/app/institute/payment-settings/actions'
import { OfficialStampSeal } from './invoice-design/page'

// =========================================================================
// ── TYPE DEFINITIONS ──
// =========================================================================

export interface FeeAttachment {
  id: string
  name: string
  size?: string
  type?: string
  uploadedAt: string
  dataUrl?: string
}

export interface PaymentDetailEntry {
  id: string
  amount: string
  txnId: string
  remarks?: string
  attachment?: FeeAttachment | null
  previewUrl?: string
}

export interface StudentFeeItem {
  id: string | number
  class: string
  section: string
  name: string
  admissionNo?: string
  admissionDate?: string
  rollNo?: string
  reg: string
  adm: string
  classFee: string
  lib: string
  exam: string
  hostel: string
  trans: string
  extra: string
  fine: string
  total: string
  paid: string
  pending: string
  status: 'Paid' | 'Unpaid' | 'Partial' | 'Requested'
  paymentMode?: string
  receiptNo?: string
  paymentDate?: string
  remarks?: string
  fatherName?: string
  motherName?: string
  mobile?: string
  phone?: string
  address?: string
  [key: string]: any
}

export interface StudentMonthlyRecord {
  id: string
  studentId: string
  monthKey: string // e.g. '2026-11'
  monthName: string // e.g. 'November 2026'
  year: string // e.g. '2026'
  monthIndex: number // 1 to 12
  dueDate: string // e.g. '15-Nov-2026'
  isOverdue: boolean
  grossFee: number
  discount: number
  netFee: number
  paidAmount: number
  pendingAmount: number
  requestedAmount?: number
  status: 'Paid' | 'Partial' | 'Unpaid' | 'Requested'
  paymentMethod?: string
  receiptNo?: string
  paymentDate?: string
  transactionId?: string
  remarks?: string
  attachmentName?: string
  attachments?: FeeAttachment[]
  verifiedAt?: string
  heads: {
    headKey: string
    headName: string
    gross: number
    discount: number
    net: number
    promoCode?: string
  }[]
}

const DEFAULT_STUDENT_FEES: StudentFeeItem[] = [
  {
    id: 'stu-1',
    class: 'Class VII',
    section: 'Section A',
    name: 'Rajesh Sharma',
    admissionNo: 'ADM-701',
    rollNo: '01',
    reg: '3,000/-',
    adm: '6,000/-',
    classFee: '12,000/-',
    lib: '3,000/-',
    exam: '6,000/-',
    hostel: '0/-',
    trans: '2,500/-',
    extra: '1,500/-',
    fine: '0/-',
    total: '34,000/-',
    paid: '34,000/-',
    pending: '0/-',
    status: 'Paid',
    paymentMode: 'UPI',
    receiptNo: 'REC-2026-701',
    paymentDate: '2026-11-15',
    remarks: 'Full term fee payment cleared',
    fatherName: 'Mahesh Sharma',
    mobile: '9876543210'
  },
  {
    id: 'stu-2',
    class: 'Class VIII',
    section: 'Section B',
    name: 'Suresh Patel',
    admissionNo: 'ADM-802',
    rollNo: '02',
    reg: '6,000/-',
    adm: '12,000/-',
    classFee: '24,000/-',
    lib: '6,000/-',
    exam: '12,000/-',
    hostel: '15,000/-',
    trans: '0/-',
    extra: '2,000/-',
    fine: '500/-',
    total: '77,500/-',
    paid: '40,000/-',
    pending: '37,500/-',
    status: 'Partial',
    paymentMode: 'Bank Transfer',
    receiptNo: 'REC-2026-802',
    paymentDate: '2026-11-10',
    remarks: 'First installment received',
    fatherName: 'Dinesh Patel',
    mobile: '9876543211'
  },
  {
    id: 'stu-3',
    class: 'Class IX',
    section: 'Section C',
    name: 'Aditya Verma',
    admissionNo: 'ADM-903',
    rollNo: '03',
    reg: '4,500/-',
    adm: '9,000/-',
    classFee: '18,000/-',
    lib: '4,500/-',
    exam: '9,000/-',
    hostel: '0/-',
    trans: '3,000/-',
    extra: '1,000/-',
    fine: '0/-',
    total: '49,000/-',
    paid: '0/-',
    pending: '49,000/-',
    status: 'Unpaid',
    remarks: 'Awaiting fee submission',
    fatherName: 'Ramesh Verma',
    mobile: '9876543212'
  },
  {
    id: 'stu-4',
    class: 'Class 1',
    section: 'Section A',
    name: 'Md fahad',
    admissionNo: 'ADM-6666',
    rollNo: '04',
    reg: '2,000/-',
    adm: '5,000/-',
    classFee: '10,000/-',
    lib: '1,500/-',
    exam: '3,000/-',
    hostel: '0/-',
    trans: '2,000/-',
    extra: '1,000/-',
    fine: '0/-',
    total: '24,500/-',
    paid: '0/-',
    pending: '24,500/-',
    status: 'Unpaid',
    remarks: 'Admission pending confirmation',
    fatherName: 'Tariq Anwar',
    mobile: '9876543213'
  }
]

// Academic session month configuration (April 2026 - March 2027)
const SESSION_MONTHS = [
  { key: '2026-04', name: 'April 2026', year: '2026', monthIndex: 1, dueDay: '15-Apr-2026', isAdmission: true },
  { key: '2026-05', name: 'May 2026', year: '2026', monthIndex: 2, dueDay: '15-May-2026' },
  { key: '2026-06', name: 'June 2026', year: '2026', monthIndex: 3, dueDay: '15-Jun-2026' },
  { key: '2026-07', name: 'July 2026', year: '2026', monthIndex: 4, dueDay: '15-Jul-2026' },
  { key: '2026-08', name: 'August 2026', year: '2026', monthIndex: 5, dueDay: '15-Aug-2026' },
  { key: '2026-09', name: 'September 2026', year: '2026', monthIndex: 6, dueDay: '15-Sep-2026', isExam: true },
  { key: '2026-10', name: 'October 2026', year: '2026', monthIndex: 7, dueDay: '15-Oct-2026' },
  { key: '2026-11', name: 'November 2026', year: '2026', monthIndex: 8, dueDay: '15-Nov-2026', isCurrent: true },
  { key: '2026-12', name: 'December 2026', year: '2026', monthIndex: 9, dueDay: '15-Dec-2026' },
  { key: '2027-01', name: 'January 2027', year: '2027', monthIndex: 10, dueDay: '15-Jan-2027' },
  { key: '2027-02', name: 'February 2027', year: '2027', monthIndex: 11, dueDay: '15-Feb-2027', isExam: true },
  { key: '2027-03', name: 'March 2027', year: '2027', monthIndex: 12, dueDay: '15-Mar-2027' }
]

// =========================================================================
// ── HELPER FUNCTIONS ──
// =========================================================================

const parseAmt = (val: any): number => {
  if (!val) return 0
  const str = String(val).replace(/[^0-9.]/g, '')
  return parseFloat(str) || 0
}

const fmtAmt = (num: number): string => `${Math.round(num).toLocaleString('en-IN')}/-`

export function isDatePassed(dateStr: string): boolean {
  if (!dateStr) return false
  const parts = dateStr.split('-')
  let dueTime = 0
  if (parts.length === 3) {
    const day = parseInt(parts[0], 10)
    const monthNames = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
    const mIdx = monthNames.indexOf(parts[1].toLowerCase())
    const year = parseInt(parts[2], 10)
    if (mIdx >= 0 && !isNaN(day) && !isNaN(year)) {
      dueTime = new Date(year, mIdx, day, 23, 59, 59).getTime()
    } else {
      dueTime = new Date(dateStr).getTime()
    }
  } else {
    dueTime = new Date(dateStr).getTime()
  }
  return dueTime < Date.now()
}

// Helper to extract student's admission month key (e.g. '2026-11')
export function getStudentAdmissionMonthKey(student: any): string {
  const rawDate = student?.admissionDate || student?.admission_date || student?.created_at || student?.createdAt
  if (!rawDate) return '2026-11'
  const str = String(rawDate).trim()
  if (/^\d{4}-\d{2}/.test(str)) {
    return str.substring(0, 7)
  }
  const parts = str.split(/[-/]/)
  if (parts.length === 3) {
    if (parts[2].length === 4) {
      return `${parts[2]}-${parts[1].padStart(2, '0')}`
    } else if (parts[0].length === 4) {
      return `${parts[0]}-${parts[1].padStart(2, '0')}`
    }
  }
  const d = new Date(str)
  if (!isNaN(d.getTime())) {
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    return `${y}-${m}`
  }
  return '2026-11'
}

// Generate the schedule for any student starting from their admission date month
export function generateStudentMonthlyRecords(student: StudentFeeItem, rawStudentProfile?: any): StudentMonthlyRecord[] {
  if (!student) return []
  const sp = { ...(rawStudentProfile || {}), ...student }
  const studentId = String(student.id || student.admissionNo || student.name || 'stu-1')

  // Find start month from student admission date
  const admissionMonthKey = getStudentAdmissionMonthKey(student)
  let startIdx = SESSION_MONTHS.findIndex(m => m.key === admissionMonthKey)
  if (startIdx < 0) {
    const parts = admissionMonthKey.split('-')
    const y = parseInt(parts[0]) || 2026
    const m = parseInt(parts[1]) || 11
    if (y < 2026 || (y === 2026 && m < 4)) {
      startIdx = 0
    } else {
      startIdx = SESSION_MONTHS.findIndex(m => m.isCurrent)
      if (startIdx < 0) startIdx = 0
    }
  }

  const applicableMonths = SESSION_MONTHS.slice(startIdx)
  const firstApplicableKey = applicableMonths[0]?.key

  // Check saved state in localStorage
  if (typeof window !== 'undefined') {
    try {
      const saved = localStorage.getItem(`school_student_monthly_fees_${studentId}`) ||
                    (student.admissionNo ? localStorage.getItem(`school_student_monthly_fees_${student.admissionNo}`) : null) ||
                    (student.admission_no ? localStorage.getItem(`school_student_monthly_fees_${student.admission_no}`) : null)
      if (saved) {
        const parsed = JSON.parse(saved)
        // Verify saved records start with the student's admission month
        if (Array.isArray(parsed) && parsed.length > 0 && parsed[0]?.monthKey === firstApplicableKey) {
          return parsed
        }
      }
    } catch (e) {}
  }

  // Calculate monthly heads
  const classBase = parseAmt(sp.classFeeGross || sp.classFee || 1000)
  const classDiscount = parseAmt(sp.classFeeDiscount || 0)
  const classNet = Math.max(0, classBase - classDiscount)

  const transBase = parseAmt(sp.transGross || sp.trans || 0)
  const transDiscount = parseAmt(sp.transDiscount || 0)
  const transNet = Math.max(0, transBase - transDiscount)

  const regBase = parseAmt(sp.regGross || sp.reg || 0)
  const regDiscount = parseAmt(sp.regDiscount || 0)
  const regNet = Math.max(0, regBase - regDiscount)

  const admBase = parseAmt(sp.admGross || sp.adm || 0)
  const admDiscount = parseAmt(sp.admDiscount || 0)
  const admNet = Math.max(0, admBase - admDiscount)

  const libBase = parseAmt(sp.libGross || sp.lib || 0)
  const examBase = parseAmt(sp.examGross || sp.exam || 0)
  const hostelBase = parseAmt(sp.hostelGross || sp.hostel || 0)
  const extraBase = parseAmt(sp.extraGross || sp.extra || 0)
  const fineBase = parseAmt(sp.fine || 0)

  const records: StudentMonthlyRecord[] = applicableMonths.map((m, idx) => {
    const heads: StudentMonthlyRecord['heads'] = []

    // Tuition / Class fee applies every month
    if (classBase > 0) {
      heads.push({
        headKey: 'classFee',
        headName: 'Class Tuition Fee',
        gross: classBase,
        discount: classDiscount,
        net: classNet,
        promoCode: sp.classFeePromo
      })
    }

    // Transport fee applies every month if opted
    if (transBase > 0) {
      heads.push({
        headKey: 'trans',
        headName: 'Transportation Fee',
        gross: transBase,
        discount: transDiscount,
        net: transNet,
        promoCode: sp.transFeePromo
      })
    }

    // Hostel fee if monthly
    if (hostelBase > 0) {
      heads.push({
        headKey: 'hostel',
        headName: 'Hostel Accommodation',
        gross: Math.round(hostelBase / 12),
        discount: 0,
        net: Math.round(hostelBase / 12)
      })
    }

    // Admission & Registration & Annual Library fees in the first applicable admission month
    if (idx === 0) {
      if (regBase > 0) {
        heads.push({
          headKey: 'reg',
          headName: 'Registration Fee',
          gross: regBase,
          discount: regDiscount,
          net: regNet,
          promoCode: sp.regFeePromo
        })
      }
      if (admBase > 0) {
        heads.push({
          headKey: 'adm',
          headName: 'Admission Fee',
          gross: admBase,
          discount: admDiscount,
          net: admNet,
          promoCode: sp.admFeePromo
        })
      }
      if (libBase > 0) {
        heads.push({
          headKey: 'lib',
          headName: 'Annual Library Fee',
          gross: libBase,
          discount: 0,
          net: libBase
        })
      }
    }

    // Exam fee in Exam months (September & February)
    if (m.isExam && examBase > 0) {
      const semExam = Math.round(examBase / 2)
      heads.push({
        headKey: 'exam',
        headName: `${m.name.split(' ')[0]} Term Examination Fee`,
        gross: semExam,
        discount: 0,
        net: semExam
      })
    }

    // Extra / Fine in current month (November)
    if (m.isCurrent) {
      if (extraBase > 0) {
        heads.push({
          headKey: 'extra',
          headName: 'Extra Curricular Fee',
          gross: extraBase,
          discount: 0,
          net: extraBase
        })
      }
      if (fineBase > 0) {
        heads.push({
          headKey: 'fine',
          headName: 'Late Fine Adjustment',
          gross: fineBase,
          discount: 0,
          net: fineBase
        })
      }
    }

    const monthGross = heads.reduce((sum, h) => sum + (h.gross || 0), 0)
    const monthDiscount = heads.reduce((sum, h) => sum + (h.discount || 0), 0)
    const monthNet = Math.max(0, monthGross - monthDiscount)

    // Initial status starts as Unpaid (on pay, a request will submit, not directly paid)
    return {
      id: `${studentId}-${m.key}`,
      studentId,
      monthKey: m.key,
      monthName: m.name,
      year: m.year,
      monthIndex: m.monthIndex,
      dueDate: m.dueDay,
      isOverdue: isDatePassed(m.dueDay),
      grossFee: monthGross,
      discount: monthDiscount,
      netFee: monthNet,
      paidAmount: 0,
      pendingAmount: monthNet,
      requestedAmount: 0,
      status: 'Unpaid' as const,
      paymentMethod: '',
      receiptNo: '',
      paymentDate: '',
      attachments: [],
      heads
    }
  })

  // Persist to localStorage
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(`school_student_monthly_fees_${studentId}`, JSON.stringify(records))
    } catch (e) {}
  }

  return records
}

// =========================================================================
// ── MAIN COMPONENT (WITH SUSPENSE) ──
// =========================================================================

function FeeCollectionContent() {
  const searchParams = useSearchParams()

  // ── CORE STATE ──
  const [feeRecords, setFeeRecords] = useState<StudentFeeItem[]>([])
  const [classList, setClassList] = useState<string[]>([])
  const [loading, setLoading] = useState(true)

  // ── VIEW 1 (DIRECTORY) FILTERS ──
  const [activeTab, setActiveTab] = useState<'All Fee Data' | 'Paid Student' | 'Pending Student'>('All Fee Data')
  const [searchQuery, setSearchQuery] = useState('')
  const [filterYear, setFilterYear] = useState('2025-26')
  const [filterClass, setFilterClass] = useState('All')
  const [filterSection, setFilterSection] = useState('All')

  // ── VIEW 2 (STUDENT MONTH-WISE) STATE ──
  const [selectedStudent, setSelectedStudent] = useState<StudentFeeItem | null>(null)
  const [monthlyRecords, setMonthlyRecords] = useState<StudentMonthlyRecord[]>([])
  const [loadingMonthly, setLoadingMonthly] = useState(false)
  const [selectedMonthIds, setSelectedMonthIds] = useState<string[]>([])

  // View 2 Filters
  const [filterStatementYear, setFilterStatementYear] = useState('All')
  const [filterStatementMonth, setFilterStatementMonth] = useState('All')
  const [filterStatementStatus, setFilterStatementStatus] = useState<'All' | 'Paid' | 'Unpaid' | 'Partial' | 'Requested'>('All')
  const [statementSearch, setStatementSearch] = useState('')

  // ── MODALS STATE ──
  // Single Month Collect Modal
  const [collectModalMonth, setCollectModalMonth] = useState<StudentMonthlyRecord | null>(null)
  const [collectAmount, setCollectAmount] = useState<string>('')
  const [collectPaymentMethod, setCollectPaymentMethod] = useState<string>('UPI')
  const [collectTxnId, setCollectTxnId] = useState<string>('')
  const [collectRemarks, setCollectRemarks] = useState<string>('')
  const [collectAttachments, setCollectAttachments] = useState<FeeAttachment[]>([])
  const [collectMethodError, setCollectMethodError] = useState<boolean>(false)
  const [collectStep, setCollectStep] = useState<'PAY_FEE' | 'SUMMARY' | 'ONLINE_MANUAL' | 'ATTACH_SCREENSHOT' | 'CASH_COUNTER' | 'GATEWAY'>('PAY_FEE')
  const [manualTab, setManualTab] = useState<'QR' | 'BANK' | 'UPI'>('QR')
  const [monthExpanded, setMonthExpanded] = useState<boolean>(false)
  const [summaryBreakdownOpen, setSummaryBreakdownOpen] = useState<boolean>(false)
  const [isCustomAmount, setIsCustomAmount] = useState<boolean>(false)
  const [copiedField, setCopiedField] = useState<string | null>(null)
  const [paymentEntries, setPaymentEntries] = useState<PaymentDetailEntry[]>([
    {
      id: 'entry-1',
      amount: '',
      txnId: '',
      remarks: '',
      attachment: null,
      previewUrl: ''
    }
  ])
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Cash Receiver & Online Manual Payment Configuration states
  const [activeReceivers, setActiveReceivers] = useState<any[]>([])
  const [selectedReceiverName, setSelectedReceiverName] = useState<string>('')
  const [onlineManualInfo, setOnlineManualInfo] = useState<any>(null)
  const [availableBanks, setAvailableBanks] = useState<any[]>([])
  const [selectedDirectBankId, setSelectedDirectBankId] = useState<string>('')

  // Multi Month Collect Modal
  const [multiCollectModalOpen, setMultiCollectModalOpen] = useState(false)
  const [multiCollectAmounts, setMultiCollectAmounts] = useState<Record<string, number>>({})
  const [multiCollectMethod, setMultiCollectMethod] = useState<string>('UPI')
  const [multiCollectTxnId, setMultiCollectTxnId] = useState<string>('')
  const [multiCollectRemarks, setMultiCollectRemarks] = useState<string>('')
  const [multiCollectAttachments, setMultiCollectAttachments] = useState<FeeAttachment[]>([])
  const [multiMethodError, setMultiMethodError] = useState<boolean>(false)
  const [multiCollectStep, setMultiCollectStep] = useState<'SELECT' | 'SUMMARY' | 'ONLINE_MANUAL' | 'CASH_COUNTER'>('SELECT')
  const [multiManualTab, setMultiManualTab] = useState<'QR' | 'BANK' | 'UPI'>('QR')
  const [multiSummaryBreakdownOpen, setMultiSummaryBreakdownOpen] = useState<boolean>(false)
  const [expandedMonthIds, setExpandedMonthIds] = useState<Record<string, boolean>>({})
  const multiFileInputRef = useRef<HTMLInputElement>(null)

  // Attachment Viewer Modal State
  const [viewingAttachmentRecord, setViewingAttachmentRecord] = useState<StudentMonthlyRecord | null>(null)

  // Ref to prevent duplicate open calls and router flickering loops
  const openedStudentIdRef = useRef<string | null>(null)

  // Receipt Modal
  const [receiptRecord, setReceiptRecord] = useState<StudentFeeItem | null>(null)

  // Transaction History Modal
  const [historyStudent, setHistoryStudent] = useState<StudentFeeItem | null>(null)

  // Head Breakdown Modal
  const [breakdownRecord, setBreakdownRecord] = useState<StudentMonthlyRecord | null>(null)

  // Backward-compatible wizard modal
  const [wizardStudent, setWizardStudent] = useState<StudentFeeItem | null>(null)

  // ── LOAD STUDENTS & DIRECTORY DATA ──
  const loadFeeDirectory = async () => {
    setLoading(true)

    // Helper to compute student heads
    const computeStudentHeads = (src: any, studentProfile?: any) => {
      const sp = { ...(src || {}), ...(studentProfile || {}) }
      const regPromo = sp.regFeePromo || sp.regPromo || sp.promocode || sp.promoCode
      const admPromo = sp.admFeePromo || sp.admPromo || sp.promocode || sp.promoCode
      const classPromo = sp.classFeePromo || sp.classPromo || sp.promocode || sp.promoCode
      const transPromo = sp.transFeePromo || sp.transPromo || sp.promocode || sp.promoCode

      const computeOne = (baseVal: any, promo?: string) => {
        const base = parseAmt(baseVal)
        if (!promo || base <= 0) return { base, discount: 0, net: base }
        const res = calculateFinalFee(base, promo)
        return { base: res.baseFee, discount: res.discount, net: res.finalFee }
      }

      const reg = computeOne(sp.regFee || sp.reg || src.regFee || src.reg, regPromo)
      const adm = computeOne(sp.admFee || sp.adm || src.admFee || src.adm, admPromo)
      const rawClassBase = parseAmt(sp.classFee || sp.class_fee || src.classFee || 1000)
      const classFee = computeOne(rawClassBase, classPromo)
      const lib = computeOne(sp.libFee || sp.lib || src.libFee || src.lib)
      const exam = computeOne(sp.examFee || sp.exam || src.examFee || src.exam)
      const hostel = computeOne(sp.hostelFee || sp.hostel || src.hostelFee || src.hostel)
      const trans = computeOne(sp.transFee || sp.trans || src.transFee || src.trans, transPromo)
      const extra = computeOne(sp.extraFee || sp.extra || src.extraFee || src.extra)
      const fineNum = parseAmt(sp.fine || src.fine)

      const totalGrossNum = reg.base + adm.base + classFee.base + lib.base + exam.base + hostel.base + trans.base + extra.base + fineNum
      const totalDiscountNum = reg.discount + adm.discount + classFee.discount + trans.discount
      const netTotalNum = Math.max(0, totalGrossNum - totalDiscountNum)

      const isPaid = (sp.fees_status === 'Paid' || sp.status === 'Paid' || src.status === 'Paid')
      const rawPaid = parseAmt(src.paid || sp.paid)
      const paidNum = isPaid ? netTotalNum : Math.min(netTotalNum, rawPaid)
      const pendingNum = Math.max(0, netTotalNum - paidNum)
      const statusVal: 'Paid' | 'Unpaid' | 'Partial' = (pendingNum <= 0 && netTotalNum > 0 && isPaid) ? 'Paid' : (paidNum > 0 ? 'Partial' : 'Unpaid')

      return {
        reg: fmtAmt(reg.net),
        regGross: fmtAmt(reg.base),
        regDiscount: reg.discount,
        adm: fmtAmt(adm.net),
        admGross: fmtAmt(adm.base),
        admDiscount: adm.discount,
        classFee: fmtAmt(classFee.net),
        classFeeGross: fmtAmt(classFee.base),
        classFeeDiscount: classFee.discount,
        lib: fmtAmt(lib.net),
        libGross: fmtAmt(lib.base),
        exam: fmtAmt(exam.net),
        examGross: fmtAmt(exam.base),
        hostel: fmtAmt(hostel.net),
        hostelGross: fmtAmt(hostel.base),
        trans: fmtAmt(trans.net),
        transGross: fmtAmt(trans.base),
        transDiscount: trans.discount,
        extra: fmtAmt(extra.net),
        extraGross: fmtAmt(extra.base),
        fine: fmtAmt(fineNum),
        total: fmtAmt(netTotalNum),
        totalGross: fmtAmt(totalGrossNum),
        totalDiscount: fmtAmt(totalDiscountNum),
        totalDiscountNum,
        paid: fmtAmt(paidNum),
        pending: fmtAmt(pendingNum),
        status: statusVal
      }
    }

    let registeredStudents: any[] = []
    if (typeof window !== 'undefined') {
      const savedStudentsRaw = localStorage.getItem('school_students')
      if (savedStudentsRaw) {
        try {
          const list = JSON.parse(savedStudentsRaw)
          if (Array.isArray(list)) registeredStudents = list
        } catch (e) {}
      }
    }

    try {
      const res = await fetchStudents()
      if (res && res.success && Array.isArray(res.data) && res.data.length > 0) {
        // Database students are authoritative source of truth for student IDs
        const dbStudents = res.data.map(dbStu => {
          const matchLocal = registeredStudents.find(s =>
            (s.admission_no && String(s.admission_no).trim().toLowerCase() === String(dbStu.admission_no || '').trim().toLowerCase()) ||
            (s.admissionNo && String(s.admissionNo).trim().toLowerCase() === String(dbStu.admission_no || '').trim().toLowerCase()) ||
            (s.name && String(s.name).trim().toLowerCase() === String(dbStu.name || '').trim().toLowerCase()) ||
            String(s.id).trim().toLowerCase() === String(dbStu.id).trim().toLowerCase()
          )
          return {
            ...(matchLocal || {}),
            ...dbStu,
            id: String(dbStu.id),
            studentId: String(dbStu.id),
            dbId: String(dbStu.id),
            admissionNo: dbStu.admission_no || matchLocal?.admissionNo || matchLocal?.admission_no || 'ADM-101'
          }
        })

        // Keep any local-only students not yet in database
        const localOnly = registeredStudents.filter(s => {
          const adm = String(s.admission_no || s.admissionNo || '').trim().toLowerCase()
          return !dbStudents.some(d => String(d.admission_no || d.admissionNo || '').trim().toLowerCase() === adm)
        })

        registeredStudents = [...dbStudents, ...localOnly]
      }
    } catch (e) {}

    const uniqueStudents: any[] = []
    const seenAdm = new Set<string>()
    registeredStudents.forEach(s => {
      const key = String(s.admission_no || s.admissionNo || s.id || s.name).trim().toLowerCase()
      if (!seenAdm.has(key)) {
        seenAdm.add(key)
        uniqueStudents.push(s)
      }
    })

    let existingFeesList: any[] = []
    if (typeof window !== 'undefined') {
      const savedAllFees = localStorage.getItem('school_all_fees')
      if (savedAllFees) {
        try {
          const parsed = JSON.parse(savedAllFees)
          if (Array.isArray(parsed)) existingFeesList = parsed
        } catch (e) {}
      }
    }

    let combined: StudentFeeItem[] = []
    if (uniqueStudents.length > 0) {
      combined = uniqueStudents.map((stu, i) => {
        const stuId = String(stu.id || stu.admission_no || stu.admissionNo || `stu-${i + 1}`).trim()
        const stuAdm = String(stu.admission_no || stu.admissionNo || `ADM-${i + 101}`).trim()
        const stuName = `${stu.first_name || stu.firstName || ''} ${stu.last_name || stu.lastName || ''}`.trim() || stu.name || 'Student'

        const existingFee = existingFeesList.find(f =>
          (f.id && String(f.id).trim() === stuId) ||
          (f.admissionNo && String(f.admissionNo).trim().toLowerCase() === stuAdm.toLowerCase()) ||
          (f.name && f.name.trim().toLowerCase() === stuName.toLowerCase())
        )

        const calc = computeStudentHeads(existingFee || {}, stu)

        return {
          ...stu,
          ...(existingFee || {}),
          ...calc,
          id: stuId,
          studentId: stuId,
          class: stu.class || (stu.class_name ? stu.class_name.replace(/\s*\([^)]*\)/, '').trim() : (existingFee?.class || 'Class 1')),
          section: stu.section || (stu.class_name ? stu.class_name.match(/\(([^)]+)\)/)?.[1] || 'Section A' : (stu.section_name ? `Section ${stu.section_name}` : (existingFee?.section || 'Section A'))),
          name: stuName,
          admissionNo: stu.admission_no || stu.admissionNo || existingFee?.admissionNo || stuAdm,
          admissionDate: stu.admissionDate || stu.admission_date || stu.created_at || existingFee?.admissionDate || '2026-11-22',
          rollNo: stu.roll_no || stu.rollNo || existingFee?.rollNo || `${i + 1}`,
          paymentMode: stu.paymentMode || existingFee?.paymentMode || 'Cash',
          receiptNo: stu.receiptNo || existingFee?.receiptNo || '',
          paymentDate: stu.paymentDate || existingFee?.paymentDate || '',
          remarks: stu.remarks || existingFee?.remarks || '',
          fatherName: stu.father_name || stu.fatherName || stu.parent_name || stu.guardian_name || 'Guardian',
          motherName: stu.mother_name || stu.motherName || '',
          mobile: stu.mobile || stu.phone || stu.emergency_contact || '9876543210',
          address: stu.address || stu.current_address || 'Main Campus Area'
        }
      })
    } else {
      combined = [...DEFAULT_STUDENT_FEES]
    }

    setFeeRecords(combined)
    if (typeof window !== 'undefined') {
      localStorage.setItem('school_all_fees', JSON.stringify(combined))
    }

    const classes = Array.from(new Set(combined.map(c => c.class).filter(Boolean)))
    setClassList(classes.length > 0 ? classes : ['Class VII', 'Class VIII', 'Class IX', 'Class 1'])
    setLoading(false)
  }

  useEffect(() => {
    loadFeeDirectory()
    fetchCashReceivers().then(res => {
      if (res.success && res.data && res.data.length > 0) {
        setActiveReceivers(res.data)
        setSelectedReceiverName(res.data[0].receiverName)
      } else {
        setActiveReceivers([])
        setSelectedReceiverName('')
      }
    }).catch(e => console.error(e))

    fetchOnlineManualSettings().then(res => {
      if (res.success && res.data) {
        setOnlineManualInfo(res.data)
      }
    }).catch(e => console.error(e))

    fetchBankAccounts().then(res => {
      if (res.success && res.data && res.data.length > 0) {
        setAvailableBanks(res.data)
        setSelectedDirectBankId(res.data[0].id)
      }
    }).catch(e => console.error(e))
  }, [])

  // Check URL query param ?studentId=... or ?student_id=... on load or when feeRecords change
  useEffect(() => {
    const studentIdParam = searchParams.get('studentId') || searchParams.get('student_id')
    if (studentIdParam && feeRecords.length > 0) {
      const q = studentIdParam.trim().toLowerCase()
      const found = feeRecords.find(s => 
        String(s.id).trim().toLowerCase() === q ||
        String(s.studentId || '').trim().toLowerCase() === q ||
        String(s.admissionNo || '').trim().toLowerCase() === q ||
        String(s.admission_no || '').trim().toLowerCase() === q ||
        String(s.dbId || '').trim().toLowerCase() === q ||
        String(s.name || '').trim().toLowerCase() === q
      )
      if (found) {
        if (openedStudentIdRef.current !== String(found.id)) {
          handleOpenStudentFees(found, false)
        }
      }
    } else if (!studentIdParam) {
      if (openedStudentIdRef.current !== null) {
        openedStudentIdRef.current = null
        setSelectedStudent(null)
        setMonthlyRecords([])
      }
    }
  }, [searchParams, feeRecords])

  // ── OPEN STUDENT MONTH-WISE STATEMENT (VIEW 2) ──
  const handleOpenStudentFees = (student: StudentFeeItem, updateUrl = true) => {
    if (!student) return
    openedStudentIdRef.current = String(student.id)
    setSelectedStudent(student)
    setLoadingMonthly(true)
    setSelectedMonthIds([])
    setFilterStatementYear('All')
    setFilterStatementMonth('All')
    setFilterStatementStatus('All')
    setStatementSearch('')

    // Update URL query param without full page reload
    if (updateUrl && typeof window !== 'undefined') {
      try {
        const studentKey = String(student.id || student.admissionNo || student.name)
        const currentUrl = new URL(window.location.href)
        if (currentUrl.searchParams.get('studentId') !== studentKey) {
          currentUrl.searchParams.set('studentId', studentKey)
          window.history.replaceState(null, '', currentUrl.toString())
        }
      } catch (e) {}
    }

    // Load monthly schedule
    try {
      const schedule = generateStudentMonthlyRecords(student)
      setMonthlyRecords(schedule)
    } catch (e) {
      console.error('Error loading student monthly records:', e)
    } finally {
      setLoadingMonthly(false)
    }
  }

  // ── BACK TO ALL STUDENTS DIRECTORY (VIEW 1) ──
  const handleBackToDirectory = () => {
    openedStudentIdRef.current = null
    setSelectedStudent(null)
    setSelectedMonthIds([])
    setMonthlyRecords([])
    if (typeof window !== 'undefined') {
      try {
        const url = new URL(window.location.href)
        url.searchParams.delete('studentId')
        url.searchParams.delete('student_id')
        window.history.replaceState(null, '', url.pathname)
      } catch (e) {}
    }
    loadFeeDirectory()
  }

  // ── DIRECTORY FILTERED RECORDS ──
  const filteredDirectoryStudents = useMemo(() => {
    return feeRecords.filter(item => {
      // Tab filter
      if (activeTab === 'Paid Student' && item.status !== 'Paid') return false
      if (activeTab === 'Pending Student' && (item.status === 'Paid' || parseAmt(item.pending) <= 0)) return false

      // Class filter
      if (filterClass !== 'All' && item.class !== filterClass) return false

      // Section filter
      if (filterSection !== 'All' && !item.section.toLowerCase().includes(filterSection.toLowerCase())) return false

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim()
        const matches =
          item.name.toLowerCase().includes(q) ||
          item.class.toLowerCase().includes(q) ||
          item.section.toLowerCase().includes(q) ||
          (item.admissionNo && item.admissionNo.toLowerCase().includes(q)) ||
          (item.rollNo && item.rollNo.toLowerCase().includes(q)) ||
          (item.fatherName && item.fatherName.toLowerCase().includes(q)) ||
          (item.mobile && item.mobile.toLowerCase().includes(q))
        if (!matches) return false
      }

      return true
    })
  }, [feeRecords, activeTab, filterClass, filterSection, searchQuery])

  // ── DIRECTORY STATS ──
  const directoryStats = useMemo(() => {
    const totalStudents = feeRecords.length
    const paidCount = feeRecords.filter(s => s.status === 'Paid').length
    const pendingCount = feeRecords.filter(s => s.status !== 'Paid' && parseAmt(s.pending) > 0).length

    const totalCombinedBudget = feeRecords.reduce((sum, s) => sum + parseAmt(s.total), 0)
    const totalCollected = feeRecords.reduce((sum, s) => sum + parseAmt(s.paid), 0)
    const totalPending = feeRecords.reduce((sum, s) => sum + parseAmt(s.pending), 0)

    // Current month (Nov 2026) estimate
    const currentMonthCollected = feeRecords.reduce((sum, s) => sum + (s.status === 'Paid' ? Math.round(parseAmt(s.paid) / 12) : 0), 0)
    const currentMonthPending = feeRecords.reduce((sum, s) => sum + (s.status !== 'Paid' ? Math.round(parseAmt(s.pending) / 12) : 0), 0)

    return {
      totalStudents,
      paidCount,
      pendingCount,
      totalCombinedBudget,
      totalCollected,
      totalPending,
      currentMonthCollected: currentMonthCollected > 0 ? currentMonthCollected : 42500,
      currentMonthPending: currentMonthPending > 0 ? currentMonthPending : 14200
    }
  }, [feeRecords])

  // ── STATEMENT FILTERED MONTH RECORDS (VIEW 2) ──
  const filteredStatementRecords = useMemo(() => {
    return monthlyRecords.filter(m => {
      if (filterStatementYear !== 'All' && m.year !== filterStatementYear) return false
      if (filterStatementMonth !== 'All' && m.monthKey.split('-')[1] !== filterStatementMonth) return false
      if (filterStatementStatus !== 'All' && m.status !== filterStatementStatus) return false

      if (statementSearch.trim()) {
        const q = statementSearch.toLowerCase().trim()
        const matches =
          m.monthName.toLowerCase().includes(q) ||
          (m.receiptNo && m.receiptNo.toLowerCase().includes(q)) ||
          (m.transactionId && m.transactionId.toLowerCase().includes(q))
        if (!matches) return false
      }
      return true
    })
  }, [monthlyRecords, filterStatementYear, filterStatementMonth, filterStatementStatus, statementSearch])

  // ── VIEW 2 SUMMARY METRICS ──
  const studentStatementSummary = useMemo(() => {
    if (!monthlyRecords || monthlyRecords.length === 0) {
      return {
        totalGross: 0,
        totalDiscount: 0,
        totalNetScheduled: 0,
        totalPaid: 0,
        totalPending: 0,
        totalRequested: 0,
        paidMonthsCount: 0,
        unpaidMonthsCount: 0,
        partialMonthsCount: 0,
        requestedMonthsCount: 0
      }
    }
    const totalGross = monthlyRecords.reduce((sum, m) => sum + (m.grossFee || 0), 0)
    const totalDiscount = monthlyRecords.reduce((sum, m) => sum + (m.discount || 0), 0)
    const totalNetScheduled = monthlyRecords.reduce((sum, m) => sum + (m.netFee || 0), 0)
    const totalPaid = monthlyRecords.reduce((sum, m) => sum + (m.paidAmount || 0), 0)
    const totalPending = monthlyRecords.reduce((sum, m) => sum + (m.pendingAmount || 0), 0)
    const totalRequested = monthlyRecords.reduce((sum, m) => sum + (m.requestedAmount || 0), 0)

    const paidMonthsCount = monthlyRecords.filter(m => m.status === 'Paid').length
    const unpaidMonthsCount = monthlyRecords.filter(m => m.status === 'Unpaid').length
    const partialMonthsCount = monthlyRecords.filter(m => m.status === 'Partial').length
    const requestedMonthsCount = monthlyRecords.filter(m => m.status === 'Requested').length

    return {
      totalGross,
      totalDiscount,
      totalNetScheduled,
      totalPaid,
      totalPending,
      totalRequested,
      paidMonthsCount,
      unpaidMonthsCount,
      partialMonthsCount,
      requestedMonthsCount
    }
  }, [monthlyRecords])

  // ── SINGLE-MONTH COLLECT / REQUEST MODAL ACTIONS ──
  const handleOpenCollectModal = (record: StudentMonthlyRecord) => {
    setCollectModalMonth(record)
    const initialAmt = String(record.pendingAmount > 0 ? record.pendingAmount : record.netFee)
    setCollectAmount(initialAmt)
    setIsCustomAmount(false)
    setCollectPaymentMethod('UPI')
    setCollectMethodError(false)
    setCollectStep('PAY_FEE')
    setManualTab('QR')
    setMonthExpanded(false)
    setSummaryBreakdownOpen(false)
    setCollectTxnId('')
    setCollectRemarks(`Fee payment request for ${record.monthName}`)
    setPaymentEntries([
      {
        id: `entry-${Date.now()}`,
        amount: initialAmt,
        txnId: '',
        remarks: `Fee payment request for ${record.monthName}`,
        attachment: null,
        previewUrl: ''
      }
    ])
    setCollectAttachments(record.attachments && record.attachments.length > 0 ? [...record.attachments] : (record.attachmentName ? [{
      id: 'att-1',
      name: record.attachmentName,
      size: '180 KB',
      type: 'image/png',
      uploadedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }] : []))
  }

  const handleAddPaymentEntry = () => {
    const curTotal = paymentEntries.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0)
    const pendingTotal = collectModalMonth?.pendingAmount || 0
    const rem = Math.max(0, pendingTotal - curTotal)
    setPaymentEntries(prev => [
      ...prev,
      {
        id: `entry-${Date.now()}-${prev.length + 1}`,
        amount: rem > 0 ? String(rem) : '',
        txnId: '',
        remarks: `Fee installment ${prev.length + 1} for ${collectModalMonth?.monthName || 'fees'}`,
        attachment: null,
        previewUrl: ''
      }
    ])
  }

  const handleRemovePaymentEntry = (id: string) => {
    if (paymentEntries.length <= 1) return
    setPaymentEntries(prev => prev.filter(e => e.id !== id))
  }

  const handleUpdatePaymentEntry = (id: string, field: keyof PaymentDetailEntry, val: any) => {
    setPaymentEntries(prev => prev.map(e => e.id === id ? { ...e, [field]: val } : e))
  }

  const handleEntryFileUpload = (id: string, e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0]
      const previewUrl = URL.createObjectURL(file)
      const att: FeeAttachment = {
        id: `att-${Date.now()}`,
        name: file.name,
        size: file.size < 1024 * 1024 
          ? `${Math.round(file.size / 1024)} KB` 
          : `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
        type: file.type || 'image/png',
        uploadedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        dataUrl: previewUrl
      }
      setPaymentEntries(prev => prev.map(item => item.id === id ? { ...item, attachment: att, previewUrl } : item))
      e.target.value = ''
    }
  }

  const handleRemoveEntryAttachment = (id: string) => {
    setPaymentEntries(prev => prev.map(item => item.id === id ? { ...item, attachment: null, previewUrl: '' } : item))
  }

  const handleCopyFieldValue = (val: string, label: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(val)
      setCopiedField(label)
      toast.success(`Copied ${label}!`)
      setTimeout(() => setCopiedField(null), 2000)
    }
  }

  const renderHeadIcon = (name: string) => {
    const n = name.toLowerCase()
    if (n.includes('tuition') || n.includes('class')) {
      return <GraduationCap className="w-5 h-5 text-teal-600 dark:text-teal-400" />
    }
    if (n.includes('trans') || n.includes('bus') || n.includes('van')) {
      return <Bus className="w-5 h-5 text-teal-600 dark:text-teal-400" />
    }
    if (n.includes('lib') || n.includes('book')) {
      return <BookOpen className="w-5 h-5 text-teal-600 dark:text-teal-400" />
    }
    if (n.includes('hostel') || n.includes('room') || n.includes('bed')) {
      return <Bed className="w-5 h-5 text-teal-600 dark:text-teal-400" />
    }
    return <FileText className="w-5 h-5 text-teal-600 dark:text-teal-400" />
  }

  // Multi-attachment file upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files)
      const newItems: FeeAttachment[] = files.map((f, i) => ({
        id: `att-${Date.now()}-${i}`,
        name: f.name,
        size: f.size < 1024 * 1024 
          ? `${Math.round(f.size / 1024)} KB` 
          : `${(f.size / (1024 * 1024)).toFixed(1)} MB`,
        type: f.type || 'file',
        uploadedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }))
      setCollectAttachments(prev => [...prev, ...newItems])
      e.target.value = ''
    }
  }

  const handleRemoveAttachment = (id: string) => {
    setCollectAttachments(prev => prev.filter(a => a.id !== id))
  }

  // Submit payment request (status: Requested, NOT marked paid)
  const handleConfirmSingleCollection = () => {
    if (!collectModalMonth || !selectedStudent) return

    if (!collectPaymentMethod) {
      setCollectMethodError(true)
      toast.error('Please select a payment method before submitting request')
      return
    }

    const totalFromEntries = paymentEntries.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0)
    const payNum = totalFromEntries > 0 ? totalFromEntries : (parseFloat(collectAmount) || 0)
    if (payNum <= 0) {
      toast.error('Please enter a valid amount to request')
      return
    }

    const allAttachments: FeeAttachment[] = []
    paymentEntries.forEach(entry => {
      if (entry.attachment) allAttachments.push(entry.attachment)
    })
    collectAttachments.forEach(att => {
      if (!allAttachments.some(a => a.id === att.id)) allAttachments.push(att)
    })

    const allTxnIds = paymentEntries
      .map(e => e.txnId?.trim())
      .filter(Boolean)
      .join(', ') || (collectTxnId ? collectTxnId.trim() : '')

    // For non-cash payments, Transaction ID and Payment Attachment are strictly required
    if (collectPaymentMethod !== 'Cash') {
      if (!allTxnIds) {
        toast.error('Transaction Reference / UTR ID is required')
        return
      }
      if (allAttachments.length === 0) {
        toast.error('Payment screenshot / receipt attachment is required')
        return
      }
    }

    const allRemarks = paymentEntries
      .map(e => e.remarks?.trim())
      .filter(Boolean)
      .join('; ') || collectRemarks || `Fee payment request for ${collectModalMonth.monthName}`

    const newPayDate = new Date().toISOString().split('T')[0]

    // On pay on request will submit, not paid!
    const updatedMonthly = monthlyRecords.map(m => {
      if (m.id === collectModalMonth.id) {
        return {
          ...m,
          requestedAmount: payNum,
          status: 'Requested' as const,
          paymentMethod: collectPaymentMethod,
          transactionId: allTxnIds,
          remarks: allRemarks,
          attachments: allAttachments,
          attachmentName: allAttachments.map(a => a.name).join(', '),
          paymentDate: newPayDate
        }
      }
      return m
    })

    setMonthlyRecords(updatedMonthly)

    // Route Cash to Cash Receiver queue, and Online Manual / Gateway to Bank Verifier queue
    if (collectPaymentMethod === 'Cash') {
      const chosenReceiver = activeReceivers.find(r => r.receiverName === selectedReceiverName) || activeReceivers[0]
      recordCashCollection({
        receiverName: chosenReceiver?.receiverName || selectedReceiverName || 'Counter Cash Desk',
        receiverRole: chosenReceiver?.receiverRole || 'Cashier',
        studentName: selectedStudent.name,
        studentId: String(selectedStudent.id),
        receiptNo: `REC-2026-${Date.now().toString().slice(-5)}`,
        feeType: collectModalMonth.heads[0]?.headName || 'Monthly Class Fee',
        amount: payNum,
        bankName: 'Cash In Hand',
        bankAccountNo: 'N/A',
        notes: collectRemarks || `Desk counter cash collection for ${collectModalMonth.monthName}`,
        attachments: allAttachments
      }).catch(err => console.error('recordCashCollection error:', err))
    } else {
      const chosenBank = availableBanks.find(b => b.id === selectedDirectBankId) || availableBanks[0]
      recordCashCollection({
        receiverName: chosenBank?.accountHolderName || 'Online Portal',
        receiverRole: collectPaymentMethod,
        studentName: selectedStudent.name,
        studentId: String(selectedStudent.id),
        receiptNo: allTxnIds || `ONL-2026-${Date.now().toString().slice(-5)}`,
        feeType: collectModalMonth.heads[0]?.headName || 'Monthly Class Fee',
        amount: payNum,
        bankName: chosenBank?.bankName || onlineManualInfo?.bankName || 'HDFC Bank Ltd',
        bankAccountNo: chosenBank?.accountNo || onlineManualInfo?.accountNo || '50100492817263',
        notes: `Online Manual (${collectPaymentMethod}) | UTR: ${allTxnIds}${allRemarks ? ' | ' + allRemarks : ''}`,
        attachments: allAttachments
      }).catch(err => console.error('recordOnlineCollection error:', err))
    }

    // Persist monthly records
    const studentId = String(selectedStudent.id)
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(`school_student_monthly_fees_${studentId}`, JSON.stringify(updatedMonthly))
      } catch (e) {}
    }

    setCollectModalMonth(null)
    toast.success(`Payment request of ₹${payNum.toLocaleString('en-IN')}/- for ${collectModalMonth.monthName} submitted! Status: REQUESTED.`)
  }

  // Approve & Mark Paid (for verifying submitted requests)
  const handleApprovePaymentRequest = (record: StudentMonthlyRecord) => {
    if (!selectedStudent) return
    const reqAmt = record.requestedAmount || record.pendingAmount
    const newPaid = (record.paidAmount || 0) + reqAmt
    const remainingDue = Math.max(0, record.netFee - newPaid)
    const newStatus: 'Paid' | 'Partial' = remainingDue === 0 ? 'Paid' : 'Partial'
    const newReceiptNo = record.receiptNo || `REC-2026-${Date.now().toString().slice(-5)}`
    const newPayDate = new Date().toISOString().split('T')[0]

    const updatedMonthly = monthlyRecords.map(m => {
      if (m.id === record.id) {
        return {
          ...m,
          paidAmount: newPaid,
          pendingAmount: remainingDue,
          requestedAmount: 0,
          status: newStatus,
          receiptNo: newReceiptNo,
          paymentDate: newPayDate,
          verifiedAt: new Date().toISOString()
        }
      }
      return m
    })

    setMonthlyRecords(updatedMonthly)

    const studentId = String(selectedStudent.id)
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(`school_student_monthly_fees_${studentId}`, JSON.stringify(updatedMonthly))
      } catch (e) {}
    }

    // Recalculate parent student totals
    const newTotalPaid = updatedMonthly.reduce((sum, m) => sum + m.paidAmount, 0)
    const newTotalPending = updatedMonthly.reduce((sum, m) => sum + m.pendingAmount, 0)
    const newOverallStatus: 'Paid' | 'Partial' | 'Unpaid' =
      newTotalPending === 0 ? 'Paid' : (newTotalPaid > 0 ? 'Partial' : 'Unpaid')

    const updatedStudent: StudentFeeItem = {
      ...selectedStudent,
      paid: fmtAmt(newTotalPaid),
      pending: fmtAmt(newTotalPending),
      status: newOverallStatus,
      receiptNo: newReceiptNo,
      paymentDate: newPayDate,
      paymentMode: record.paymentMethod || 'Cash'
    }

    setSelectedStudent(updatedStudent)

    // Sync directory state & localStorage
    const updatedDirectory = feeRecords.map(s => {
      if (String(s.id) === studentId) return updatedStudent
      return s
    })
    setFeeRecords(updatedDirectory)
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('school_all_fees', JSON.stringify(updatedDirectory))
      } catch (e) {}
    }

    toast.success(`Payment request approved! ${record.monthName} marked as ${newStatus.toUpperCase()}.`)
    setReceiptRecord(updatedStudent)
  }

  // ── MULTI-MONTH PAYMENT SELECTION & MODAL ──
  const toggleSelectMonth = (id: string) => {
    setSelectedMonthIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    )
  }

  const toggleSelectAllMonths = () => {
    const selectable = filteredStatementRecords.filter(m => m.status !== 'Paid')
    if (selectedMonthIds.length === selectable.length) {
      setSelectedMonthIds([])
    } else {
      setSelectedMonthIds(selectable.map(m => m.id))
    }
  }

  const handleOpenMultiCollectModal = () => {
    if (selectedMonthIds.length === 0) return
    const amounts: Record<string, number> = {}
    selectedMonthIds.forEach(id => {
      const found = monthlyRecords.find(m => m.id === id)
      if (found) amounts[id] = found.pendingAmount > 0 ? found.pendingAmount : found.netFee
    })
    setMultiCollectAmounts(amounts)
    setMultiCollectMethod('UPI')
    setMultiCollectStep('SELECT')
    setMultiManualTab('QR')
    setMultiSummaryBreakdownOpen(false)
    setExpandedMonthIds({})
    setMultiMethodError(false)
    setMultiCollectTxnId('')
    setMultiCollectRemarks(`Consolidated payment request for ${selectedMonthIds.length} months`)
    setMultiCollectAttachments([])
    setMultiCollectModalOpen(true)
  }

  const handleMultiFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files)
      const newItems: FeeAttachment[] = files.map((f, i) => ({
        id: `att-multi-${Date.now()}-${i}`,
        name: f.name,
        size: f.size < 1024 * 1024 
          ? `${Math.round(f.size / 1024)} KB` 
          : `${(f.size / (1024 * 1024)).toFixed(1)} MB`,
        type: f.type || 'file',
        uploadedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }))
      setMultiCollectAttachments(prev => [...prev, ...newItems])
      e.target.value = ''
    }
  }

  const handleRemoveMultiAttachment = (id: string) => {
    setMultiCollectAttachments(prev => prev.filter(a => a.id !== id))
  }

  // Submit consolidated payment request (status: Requested, NOT marked paid)
  const handleConfirmMultiCollection = () => {
    if (!selectedStudent || selectedMonthIds.length === 0) return

    if (!multiCollectMethod) {
      setMultiMethodError(true)
      toast.error('Please select a payment method before submitting request')
      return
    }

    // For non-cash payments, Transaction ID and Payment Attachment are strictly required
    if (multiCollectMethod !== 'Cash') {
      if (!multiCollectTxnId || !multiCollectTxnId.trim()) {
        toast.error('Transaction Reference / UTR ID is required')
        return
      }
      if (multiCollectAttachments.length === 0) {
        toast.error('Payment screenshot / receipt attachment is required')
        return
      }
    }

    const newPayDate = new Date().toISOString().split('T')[0]
    let totalRequestedNow = 0

    const updatedMonthly = monthlyRecords.map(m => {
      if (selectedMonthIds.includes(m.id)) {
        const payNum = multiCollectAmounts[m.id] || 0
        totalRequestedNow += payNum
        return {
          ...m,
          requestedAmount: payNum,
          status: 'Requested' as const,
          paymentMethod: multiCollectMethod,
          transactionId: multiCollectTxnId?.trim() || '',
          remarks: multiCollectRemarks,
          attachments: multiCollectAttachments,
          attachmentName: multiCollectAttachments.map(a => a.name).join(', '),
          paymentDate: newPayDate
        }
      }
      return m
    })

    setMonthlyRecords(updatedMonthly)

    if (multiCollectMethod === 'Cash') {
      const chosenReceiver = activeReceivers.find(r => r.receiverName === selectedReceiverName) || activeReceivers[0]
      recordCashCollection({
        receiverName: chosenReceiver?.receiverName || selectedReceiverName || 'Counter Cash Desk',
        receiverRole: chosenReceiver?.receiverRole || 'Cashier',
        studentName: selectedStudent.name,
        studentId: String(selectedStudent.id),
        receiptNo: `REC-2026-${Date.now().toString().slice(-5)}`,
        feeType: `Consolidated Fee (${selectedMonthIds.length} Months)`,
        amount: totalRequestedNow,
        bankName: 'Cash In Hand',
        bankAccountNo: 'N/A',
        notes: multiCollectRemarks || `Desk counter cash collection for ${selectedMonthIds.length} months`,
        attachments: multiCollectAttachments
      }).catch(err => console.error('recordCashCollection error:', err))
    } else {
      const chosenBank = availableBanks.find(b => b.id === selectedDirectBankId) || availableBanks[0]
      recordCashCollection({
        receiverName: chosenBank?.accountHolderName || 'Online Portal',
        receiverRole: multiCollectMethod,
        studentName: selectedStudent.name,
        studentId: String(selectedStudent.id),
        receiptNo: multiCollectTxnId?.trim() || `ONL-2026-${Date.now().toString().slice(-5)}`,
        feeType: `Consolidated Fee (${selectedMonthIds.length} Months)`,
        amount: totalRequestedNow,
        bankName: chosenBank?.bankName || onlineManualInfo?.bankName || 'HDFC Bank Ltd',
        bankAccountNo: chosenBank?.accountNo || onlineManualInfo?.accountNo || '50100492817263',
        notes: `Online Manual (${multiCollectMethod}) | UTR: ${multiCollectTxnId?.trim() || ''}${multiCollectRemarks ? ' | ' + multiCollectRemarks : ''}`,
        attachments: multiCollectAttachments
      }).catch(err => console.error('recordOnlineCollection error:', err))
    }

    const studentId = String(selectedStudent.id)
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(`school_student_monthly_fees_${studentId}`, JSON.stringify(updatedMonthly))
      } catch (e) {}
    }

    setMultiCollectModalOpen(false)
    toast.success(`Consolidated payment request of ₹${totalRequestedNow.toLocaleString('en-IN')}/- for ${selectedMonthIds.length} months submitted! Status: REQUESTED.`)
  }

  // ── VOID / RESET PAYMENT FOR MONTH ──
  const handleResetMonthPayment = (record: StudentMonthlyRecord) => {
    if (!confirm(`Are you sure you want to void payment for "${record.monthName}" and reset status to Unpaid?`)) return
    if (!selectedStudent) return

    const updatedMonthly = monthlyRecords.map(m => {
      if (m.id === record.id) {
        return {
          ...m,
          paidAmount: 0,
          pendingAmount: m.netFee,
          status: 'Unpaid' as const,
          paymentMethod: '',
          transactionId: '',
          receiptNo: '',
          paymentDate: '',
          attachmentName: ''
        }
      }
      return m
    })

    setMonthlyRecords(updatedMonthly)
    const studentId = String(selectedStudent.id)
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(`school_student_monthly_fees_${studentId}`, JSON.stringify(updatedMonthly))
      } catch (e) {}
    }

    const newTotalPaid = updatedMonthly.reduce((sum, m) => sum + m.paidAmount, 0)
    const newTotalPending = updatedMonthly.reduce((sum, m) => sum + m.pendingAmount, 0)
    const newOverallStatus: 'Paid' | 'Partial' | 'Unpaid' =
      newTotalPending === 0 ? 'Paid' : (newTotalPaid > 0 ? 'Partial' : 'Unpaid')

    const updatedStudent: StudentFeeItem = {
      ...selectedStudent,
      paid: fmtAmt(newTotalPaid),
      pending: fmtAmt(newTotalPending),
      status: newOverallStatus
    }
    setSelectedStudent(updatedStudent)

    const updatedDirectory = feeRecords.map(s => {
      if (String(s.id) === studentId) return updatedStudent
      return s
    })
    setFeeRecords(updatedDirectory)
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('school_all_fees', JSON.stringify(updatedDirectory))
      } catch (e) {}
    }

    toast.success(`Payment for ${record.monthName} has been voided`)
  }

  // ── EXPORT CSV FUNCTIONS ──
  const handleExportDirectoryCSV = () => {
    const headers = [
      'S. No.', 'Student Name', 'Admission No', 'Roll No', 'Class', 'Section',
      'Guardian Name', 'Mobile', 'Tuition Fee (₹)', 'Registration Fee (₹)',
      'Admission Fee (₹)', 'Transport Fee (₹)', 'Net Total Scale (₹)',
      'Total Paid (₹)', 'Pending Due (₹)', 'Status'
    ]

    const rows = filteredDirectoryStudents.map((s, idx) => [
      idx + 1,
      `"${s.name}"`,
      `"${s.admissionNo || ''}"`,
      `"${s.rollNo || ''}"`,
      `"${s.class}"`,
      `"${s.section}"`,
      `"${s.fatherName || ''}"`,
      `"${s.mobile || ''}"`,
      `"${s.classFee}"`,
      `"${s.reg}"`,
      `"${s.adm}"`,
      `"${s.trans}"`,
      `"${s.total}"`,
      `"${s.paid}"`,
      `"${s.pending}"`,
      `"${s.status}"`
    ])

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `student_fee_directory_${filterYear}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast.success('Student fee directory exported!')
  }

  const handleExportStatementCSV = () => {
    if (!selectedStudent) return
    const headers = [
      'S. No.', 'Month & Period', 'Gross Fee (₹)', 'Discount (₹)', 'Net Due (₹)',
      'Paid Amount (₹)', 'Pending Due (₹)', 'Due Date', 'Status', 'Payment Method', 'Receipt No', 'Payment Date'
    ]

    const rows = monthlyRecords.map((m, idx) => [
      idx + 1,
      `"${m.monthName}"`,
      m.grossFee,
      m.discount,
      m.netFee,
      m.paidAmount,
      m.pendingAmount,
      `"${m.dueDate}"`,
      `"${m.status}"`,
      `"${m.paymentMethod || ''}"`,
      `"${m.receiptNo || ''}"`,
      `"${m.paymentDate || ''}"`
    ])

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `fee_statement_${selectedStudent.name.replace(/\s+/g, '_')}_${filterYear}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast.success('Student monthly fee statement exported!')
  }

  return (
    <div className="flex flex-col gap-6 w-full pb-14 animate-in fade-in duration-300">

      {/* ========================================================================= */}
      {/* ── VIEW 1: ALL STUDENTS FEE DIRECTORY (!selectedStudent) ── */}
      {/* ========================================================================= */}
      {!selectedStudent ? (
        <>
          {/* HEADER */}
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 shadow-xs flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl md:text-2xl font-black text-slate-800 dark:text-slate-100 flex items-center gap-2">
                  <Wallet className="w-6 h-6 text-[#0f766e]" />
                  <span>Student Fee Collection</span>
                </h1>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                  Student Fee Directory
                </span>
              </div>
              <p className="text-xs text-slate-400 font-medium mt-1">
                Select any student to view their complete academic session month-wise fee statement, head breakdown, and collection records
              </p>
            </div>

            {/* Quick Actions */}
            <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
              <button
                type="button"
                onClick={loadFeeDirectory}
                className="px-4 py-2 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-[#0f766e] dark:text-teal-300 font-black text-xs hover:bg-teal-100 transition-colors flex items-center gap-2 cursor-pointer shadow-2xs"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Sync &amp; Refresh Fees</span>
              </button>

              <button
                type="button"
                onClick={handleExportDirectoryCSV}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-[#0f766e] dark:text-teal-300 bg-white dark:bg-slate-800 hover:bg-slate-50 text-xs font-black flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                title="Export Student Fee Directory CSV"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Directory (CSV)</span>
              </button>
            </div>
          </div>

          {/* 3 SUMMARY KPI METRIC BOXES */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* BOX 1: TOTAL ACTIVE STUDENTS */}
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 shadow-xs flex items-center justify-between group hover:border-indigo-500/40 transition-all">
              <div className="space-y-1">
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
                  TOTAL ENROLLED STUDENTS
                </span>
                <div className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                  {directoryStats.totalStudents} Students
                </div>
                <p className="text-[11px] text-slate-400 font-semibold">
                  {directoryStats.paidCount} Fully Paid &bull; {directoryStats.pendingCount} Pending Dues
                </p>
              </div>
              <div className="w-13 h-13 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold shadow-2xs group-hover:scale-105 transition-transform">
                <GraduationCap className="w-6 h-6" />
              </div>
            </div>

            {/* BOX 2: TOTAL COMBINED ANNUAL FEE SCALE */}
            <div className="bg-white dark:bg-slate-800 border border-teal-200 dark:border-teal-800/60 rounded-2xl p-5 shadow-xs flex items-center justify-between group hover:border-teal-500 transition-all">
              <div className="space-y-1">
                <span className="text-[11px] font-black uppercase tracking-wider text-[#0f766e] dark:text-teal-300 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-teal-500"></span>
                  ANNUAL FEE BUDGET
                </span>
                <div className="text-2xl md:text-3xl font-black text-[#0f766e] dark:text-teal-300 tracking-tight">
                  ₹{directoryStats.totalCombinedBudget.toLocaleString('en-IN')}/-
                </div>
                <p className="text-[11px] text-slate-400 font-semibold">
                  Combined session scale across all classes
                </p>
              </div>
              <div className="w-13 h-13 rounded-2xl bg-teal-50 dark:bg-teal-950/50 text-[#0f766e] dark:text-teal-300 flex items-center justify-center font-bold shadow-2xs group-hover:scale-105 transition-transform">
                <Wallet className="w-6 h-6" />
              </div>
            </div>

            {/* BOX 3: CURRENT MONTH COLLECTION (NOV 2026) */}
            <div className="bg-white dark:bg-slate-800 border border-amber-200 dark:border-amber-800/60 rounded-2xl p-5 shadow-xs flex items-center justify-between group hover:border-amber-500 transition-all">
              <div className="space-y-1">
                <span className="text-[11px] font-black uppercase tracking-wider text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                  CURRENT MONTH (November 2026)
                </span>
                <div className="text-2xl md:text-3xl font-black text-amber-700 dark:text-amber-300 tracking-tight">
                  ₹{directoryStats.currentMonthCollected.toLocaleString('en-IN')}/-
                </div>
                <p className="text-[11px] text-slate-400 font-semibold">
                  ₹{directoryStats.currentMonthPending.toLocaleString('en-IN')}/- Awaiting Collection
                </p>
              </div>
              <div className="w-13 h-13 rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold shadow-2xs group-hover:scale-105 transition-transform">
                <Clock className="w-6 h-6" />
              </div>
            </div>
          </div>

          {/* SEARCH & FILTER BAR */}
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-xs flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between">
            {/* Search Input */}
            <div className="relative w-full lg:w-80">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 pointer-events-none" />
              <input
                type="text"
                placeholder="Search by student, Admission No, Roll No..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold outline-none focus:border-teal-500 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 transition-colors"
              />
            </div>

            {/* Filter Tabs & Dropdowns */}
            <div className="flex flex-wrap items-center gap-2.5 justify-start lg:justify-end">
              {/* Dynamic Tabs */}
              <div className="flex flex-wrap gap-2">
                {([
                  { id: 'All Fee Data', label: 'All Students', count: feeRecords.length, color: 'border-fuchsia-200 bg-fuchsia-50/30 text-fuchsia-700' },
                  { id: 'Paid Student', label: 'Paid', count: directoryStats.paidCount, color: 'border-emerald-200 bg-emerald-50/30 text-emerald-700' },
                  { id: 'Pending Student', label: 'Pending Dues', count: directoryStats.pendingCount, color: 'border-rose-200 bg-rose-50/30 text-rose-700' }
                ] as const).map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-[11px] font-black tracking-wide transition-all cursor-pointer ${
                      activeTab === tab.id
                        ? tab.color
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:bg-slate-50'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-black ${
                      activeTab === tab.id ? 'bg-[#0f766e] text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                    }`}>
                      {tab.count.toString().padStart(2, '0')}
                    </span>
                  </button>
                ))}
              </div>

              {/* Dropdowns */}
              <select
                value={filterYear}
                onChange={e => setFilterYear(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold text-slate-800 dark:text-slate-100 outline-none focus:border-teal-500 cursor-pointer"
              >
                <option value="2025-26">2025-26</option>
                <option value="2026-27">2026-27</option>
              </select>

              <select
                value={filterClass}
                onChange={e => setFilterClass(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold text-slate-800 dark:text-slate-100 outline-none focus:border-teal-500 cursor-pointer"
              >
                <option value="All">All Classes</option>
                {classList.map(cls => (
                  <option key={cls} value={cls}>{cls}</option>
                ))}
              </select>

              <select
                value={filterSection}
                onChange={e => setFilterSection(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold text-slate-800 dark:text-slate-100 outline-none focus:border-teal-500 cursor-pointer"
              >
                <option value="All">All Sections</option>
                <option value="A">Section A</option>
                <option value="B">Section B</option>
                <option value="C">Section C</option>
              </select>

              {(filterClass !== 'All' || filterSection !== 'All' || searchQuery) && (
                <button
                  type="button"
                  onClick={() => {
                    setFilterClass('All')
                    setFilterSection('All')
                    setSearchQuery('')
                  }}
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  title="Reset filters"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* ── CLEAN STUDENTS DIRECTORY TABLE (WITH PAY BUTTON OPENING VIEW 2) ── */}
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 md:p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-sm md:text-base font-black text-slate-800 dark:text-slate-100 flex items-center gap-2">
                  <span>Enrolled Students Fee Directory</span>
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-teal-50 text-[#0f766e] border border-teal-200">
                    {filteredDirectoryStudents.length} Students
                  </span>
                </h2>
                <p className="text-[11px] text-slate-400 font-semibold mt-0.5">
                  Click the <span className="font-bold text-[#0f766e]">Pay</span> button to view student whole fee detail month-wise, breakdown of all fees, and collection records
                </p>
              </div>
              <span className="text-xs text-slate-400 font-bold">
                Showing {filteredDirectoryStudents.length} of {feeRecords.length} students
              </span>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700 font-semibold no-scrollbar">
              <table className="w-full text-xs text-center border-collapse">
                <thead className="bg-slate-50 dark:bg-slate-900 font-black text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="px-3 py-4 w-12">S. No.</th>
                    <th className="px-4 py-4 text-left">Student Profile</th>
                    <th className="px-4 py-4 text-left">Class &amp; Section</th>
                    <th className="px-4 py-4 text-left">Guardian &amp; Contact</th>
                    <th className="px-4 py-4 text-left">Basic Fee Detail</th>
                    <th className="px-4 py-4 text-right">Pending Fee</th>
                    <th className="px-4 py-4">Status</th>
                    <th className="px-4 py-4 w-44">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400 font-bold">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <RefreshCw className="w-5 h-5 animate-spin text-[#0f766e]" />
                          <span>Loading student fee directory...</span>
                        </div>
                      </td>
                    </tr>
                  ) : filteredDirectoryStudents.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400 font-bold">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <span>No students match the selected filters.</span>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTab('All Fee Data')
                              setFilterClass('All')
                              setFilterSection('All')
                              setSearchQuery('')
                            }}
                            className="text-xs text-[#0f766e] underline font-bold cursor-pointer"
                          >
                            Reset all filters
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredDirectoryStudents.map((student, idx) => (
                      <tr
                        key={student.id}
                        className="border-b border-slate-100 dark:border-slate-700/60 hover:bg-slate-50/70 dark:hover:bg-slate-700/30 transition-colors"
                      >
                        {/* S.No */}
                        <td className="px-3 py-4 font-black text-slate-400 text-[11px]">
                          {idx + 1}
                        </td>

                        {/* Student Profile Info */}
                        <td className="px-4 py-4 text-left">
                          <div className="flex items-center gap-3">
                            <div
                              onClick={() => handleOpenStudentFees(student)}
                              className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white font-black text-xs flex items-center justify-center shadow-xs shrink-0 cursor-pointer hover:opacity-90 transition-opacity"
                            >
                              {(student.name || 'Student').split(' ').map(n => n ? n[0] : '').join('').slice(0, 2).toUpperCase() || 'ST'}
                            </div>
                            <div>
                              <div
                                className="font-black text-slate-900 dark:text-white text-xs hover:text-[#0f766e] cursor-pointer"
                                onClick={() => handleOpenStudentFees(student)}
                              >
                                {student.name}
                              </div>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600">
                                  {student.admissionNo || 'N/A'}
                                </span>
                                <span className="text-[10px] text-slate-400">
                                  Roll: #{student.rollNo || '01'}
                                </span>
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Class & Section */}
                        <td className="px-4 py-4 text-left">
                          <div className="inline-flex flex-col items-start gap-0.5">
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                              {student.class}
                            </span>
                            <span className="text-[10px] text-slate-400 font-semibold">
                              {student.section}
                            </span>
                          </div>
                        </td>

                        {/* Guardian & Contact */}
                        <td className="px-4 py-4 text-left">
                          <div className="space-y-0.5">
                            <div className="font-bold text-slate-700 dark:text-slate-200 text-[11px] flex items-center gap-1">
                              <User className="w-3 h-3 text-slate-400" />
                              <span>{student.fatherName || 'Parent / Guardian'}</span>
                            </div>
                            <div className="text-[10px] text-slate-400 font-medium flex items-center gap-1">
                              <Phone className="w-3 h-3 text-teal-600" />
                              <span>{student.mobile || 'No contact'}</span>
                            </div>
                          </div>
                        </td>

                        {/* Basic Fee Detail */}
                        <td className="px-4 py-4 text-left">
                          <div className="space-y-0.5">
                            <div className="font-black text-slate-900 dark:text-white text-xs">
                              {student.total}
                              <span className="text-[10px] font-normal text-slate-400 ml-1">total scale</span>
                            </div>
                            <div className="text-[10px] text-slate-400 font-medium flex items-center gap-1.5">
                              <span>Class: {student.classFee}</span>
                              <span>&bull;</span>
                              <span>Trans: {student.trans}</span>
                            </div>
                            {student.totalDiscountNum > 0 && (
                              <div className="text-[9px] font-black text-emerald-600 flex items-center gap-1">
                                <Tag className="w-2.5 h-2.5" />
                                <span>Saved ₹{student.totalDiscountNum} Promo</span>
                              </div>
                            )}
                          </div>
                        </td>

                        {/* Pending Fee */}
                        <td className="px-4 py-4 text-right">
                          <div className={`font-black text-xs ${
                            parseAmt(student.pending) > 0
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}>
                            {student.pending}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            Paid: {student.paid}
                          </div>
                        </td>

                        {/* Status */}
                        <td className="px-4 py-4">
                          <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider inline-block ${
                            student.status === 'Paid'
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200'
                              : student.status === 'Partial'
                              ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200'
                              : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200'
                          }`}>
                            ● {student.status}
                          </span>
                        </td>

                        {/* Action: Pay Button */}
                        <td className="px-4 py-4">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenStudentFees(student)}
                              className="px-4 py-2 rounded-xl bg-[#0f766e] text-white font-black text-xs hover:bg-teal-700 transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer hover:shadow-md group"
                              title={`Pay fee and view monthly schedule for ${student.name}`}
                            >
                              <CreditCard className="w-3.5 h-3.5 group-hover:scale-110 transition-transform" />
                              <span>Pay</span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>

                            {/* Quick Receipt if any payment made */}
                            {(student.status === 'Paid' || parseAmt(student.paid) > 0) && (
                              <button
                                type="button"
                                onClick={() => setReceiptRecord(student)}
                                className="p-2 rounded-xl border border-teal-200 dark:border-teal-800 text-[#0f766e] dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/50 cursor-pointer"
                                title="Print Latest Fee Receipt"
                              >
                                <Receipt className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination / Count Bar */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-semibold text-slate-500 pt-2">
              <span>Showing 1 to {filteredDirectoryStudents.length} of {feeRecords.length} student records</span>
              <div className="flex items-center gap-1">
                <button className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-slate-100 cursor-pointer"><ChevronsLeft className="w-3.5 h-3.5" /></button>
                <button className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-slate-100 cursor-pointer"><ChevronLeft className="w-3.5 h-3.5" /></button>
                <button className="w-7 h-7 rounded-lg bg-[#0f766e] text-white font-black text-xs shadow-xs">1</button>
                <button className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-slate-100 cursor-pointer"><ChevronRight className="w-3.5 h-3.5" /></button>
                <button className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:bg-slate-100 cursor-pointer"><ChevronsRight className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          </div>
        </>
      ) : (
        /* ========================================================================= */
        /* ── VIEW 2: FULL STUDENT MONTH-WISE STATEMENT & COLLECTION PORTAL ── */
        /* ========================================================================= */
        <div className="space-y-6 animate-in fade-in duration-300">
          
          {/* TOP NAVIGATION & STUDENT PROFILE BANNER */}
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 md:p-6 shadow-xs space-y-4">
            
            {/* Top Bar with Back Button */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
              <button
                type="button"
                onClick={handleBackToDirectory}
                className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#0f766e]" />
                <span>Back to All Students</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setHistoryStudent(selectedStudent)}
                  className="px-3.5 py-1.5 rounded-xl border border-teal-200 dark:border-teal-800 text-[#0f766e] dark:text-teal-300 bg-teal-50 dark:bg-teal-950/40 hover:bg-teal-100 dark:hover:bg-teal-900/50 text-xs font-black flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="View complete transaction history & receipts for this student"
                >
                  <Receipt className="w-3.5 h-3.5" />
                  <span>Transaction History</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportStatementCSV}
                  className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-[#0f766e] hover:bg-teal-50 dark:hover:bg-teal-950/40 text-xs font-black flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Export full year statement to CSV"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Statement (CSV)</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenStudentFees(selectedStudent)}
                  className="w-8 h-8 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                  title="Refresh records"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingMonthly ? 'animate-spin text-[#0f766e]' : ''}`} />
                </button>
              </div>
            </div>

            {/* Student Profile Card Header */}
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white font-black text-xl flex items-center justify-center shadow-md shrink-0">
                  {(selectedStudent.name || 'Student').split(' ').map(n => n ? n[0] : '').join('').slice(0, 2).toUpperCase() || 'ST'}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg md:text-xl font-black text-slate-900 dark:text-white">
                      {selectedStudent.name}
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200">
                      {selectedStudent.class} &bull; {selectedStudent.section}
                    </span>
                    <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600">
                      ADM: {selectedStudent.admissionNo || 'N/A'}
                    </span>
                    <span className="text-xs font-bold px-2 py-0.5 rounded bg-teal-50 text-[#0f766e] border border-teal-200">
                      Roll: #{selectedStudent.rollNo || '01'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 font-medium mt-1.5">
                    <span className="flex items-center gap-1">
                      <User className="w-3.5 h-3.5 text-slate-500" />
                      <span>Father: <strong className="text-slate-700 dark:text-slate-200">{selectedStudent.fatherName || 'Guardian'}</strong></span>
                    </span>
                    <span className="flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-teal-600" />
                      <span>{selectedStudent.mobile || 'No Phone'}</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                      <span>Session: <strong className="text-slate-700 dark:text-slate-200">{filterYear}</strong></span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Side Quick Numbers */}
              <div className="flex items-center gap-4 bg-slate-50 dark:bg-slate-900/60 p-3 rounded-2xl border border-slate-100 dark:border-slate-700">
                <div className="text-right">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
                    TOTAL NET ANNUAL SCALE
                  </span>
                  <div className="text-base font-black text-slate-900 dark:text-white">
                    {selectedStudent.total}
                  </div>
                  {selectedStudent.totalDiscountNum > 0 && (
                    <span className="text-[10px] font-black text-emerald-600 flex items-center justify-end gap-1">
                      <Tag className="w-2.5 h-2.5" />
                      <span>Saved ₹{selectedStudent.totalDiscountNum} Promo</span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* ── STUDENT FEE STRUCTURE BREAKDOWN CARD (LIKE PAYROLL SALARY BREAKDOWN) ── */}
            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-700/80">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Coins className="w-4 h-4 text-[#0f766e]" />
                  <span className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Fee Structure Breakdown &amp; Applicable Heads
                  </span>
                </div>
                <span className="text-[10px] text-slate-400 font-bold">
                  Verified fees &amp; scholarship concessions configured for this student
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5 text-center">
                {/* Tuition / Class Fee */}
                <div className="bg-slate-50 dark:bg-slate-900/70 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Tuition / Class</span>
                  <span className="text-xs font-black text-slate-800 dark:text-slate-100 block mt-0.5">{selectedStudent.classFee}</span>
                  <span className="text-[9px] text-slate-400 font-medium">Monthly</span>
                </div>

                {/* Registration Fee */}
                <div className="bg-slate-50 dark:bg-slate-900/70 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Registration</span>
                  <span className="text-xs font-black text-slate-800 dark:text-slate-100 block mt-0.5">{selectedStudent.reg}</span>
                  <span className="text-[9px] text-slate-400 font-medium">One-time</span>
                </div>

                {/* Admission Fee */}
                <div className="bg-slate-50 dark:bg-slate-900/70 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Admission</span>
                  <span className="text-xs font-black text-slate-800 dark:text-slate-100 block mt-0.5">{selectedStudent.adm}</span>
                  <span className="text-[9px] text-slate-400 font-medium">One-time</span>
                </div>

                {/* Transportation Fee */}
                <div className="bg-slate-50 dark:bg-slate-900/70 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Transport</span>
                  <span className="text-xs font-black text-slate-800 dark:text-slate-100 block mt-0.5">{selectedStudent.trans}</span>
                  <span className="text-[9px] text-slate-400 font-medium">{parseAmt(selectedStudent.trans) > 0 ? 'Bus Opted' : 'N/A'}</span>
                </div>

                {/* Library Fee */}
                <div className="bg-slate-50 dark:bg-slate-900/70 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Library Fee</span>
                  <span className="text-xs font-black text-slate-800 dark:text-slate-100 block mt-0.5">{selectedStudent.lib}</span>
                  <span className="text-[9px] text-slate-400 font-medium">Annual</span>
                </div>

                {/* Exam Fee */}
                <div className="bg-slate-50 dark:bg-slate-900/70 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Exam Fee</span>
                  <span className="text-xs font-black text-slate-800 dark:text-slate-100 block mt-0.5">{selectedStudent.exam}</span>
                  <span className="text-[9px] text-slate-400 font-medium">Term Exams</span>
                </div>

                {/* Hostel Fee */}
                <div className="bg-slate-50 dark:bg-slate-900/70 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Hostel</span>
                  <span className="text-xs font-black text-slate-800 dark:text-slate-100 block mt-0.5">{selectedStudent.hostel}</span>
                  <span className="text-[9px] text-slate-400 font-medium">{parseAmt(selectedStudent.hostel) > 0 ? 'Boarder' : 'Day Scholar'}</span>
                </div>

                {/* Concession Savings */}
                <div className="bg-emerald-50 dark:bg-emerald-950/40 p-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800">
                  <span className="text-[10px] font-black text-emerald-700 dark:text-emerald-300 uppercase block">Concessions</span>
                  <span className="text-xs font-black text-emerald-600 dark:text-emerald-400 block mt-0.5">
                    {selectedStudent.totalDiscountNum > 0 ? `-₹${selectedStudent.totalDiscountNum}` : '₹0/-'}
                  </span>
                  <span className="text-[9px] text-emerald-600 font-semibold">Scholarship</span>
                </div>
              </div>
            </div>

          </div>

          {/* 4 SUMMARY KPI CARDS FOR THIS STUDENT */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Box 1: Scheduled Dues */}
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-xs">
              <span className="text-[10px] font-black uppercase text-slate-400 flex items-center gap-1">
                <Coins className="w-3.5 h-3.5 text-indigo-500" />
                TOTAL SCHEDULED DUES
              </span>
              <div className="text-xl font-black text-slate-900 dark:text-white mt-1">
                ₹{studentStatementSummary.totalNetScheduled.toLocaleString('en-IN')}/-
              </div>
              <span className="text-[10px] text-slate-400 font-medium">
                Gross: ₹{studentStatementSummary.totalGross.toLocaleString('en-IN')} (12 Months)
              </span>
            </div>

            {/* Box 2: Total Collected */}
            <div className="bg-white dark:bg-slate-800 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-4 shadow-xs">
              <span className="text-[10px] font-black uppercase text-emerald-600 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                TOTAL COLLECTED (PAID)
              </span>
              <div className="text-xl font-black text-emerald-700 dark:text-emerald-300 mt-1">
                ₹{studentStatementSummary.totalPaid.toLocaleString('en-IN')}/-
              </div>
              <span className="text-[10px] text-slate-400 font-medium">
                {studentStatementSummary.paidMonthsCount} Months Fully Settled
              </span>
            </div>

            {/* Box 3: Total Pending */}
            <div className="bg-white dark:bg-slate-800 border border-amber-200 dark:border-amber-800 rounded-2xl p-4 shadow-xs">
              <span className="text-[10px] font-black uppercase text-amber-600 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                TOTAL PENDING (DUE)
              </span>
              <div className="text-xl font-black text-amber-700 dark:text-amber-300 mt-1">
                ₹{studentStatementSummary.totalPending.toLocaleString('en-IN')}/-
              </div>
              <span className="text-[10px] text-slate-400 font-medium">
                {studentStatementSummary.unpaidMonthsCount + studentStatementSummary.partialMonthsCount} Months Awaiting Settlement
              </span>
            </div>

            {/* Box 4: Concessions / Discounts */}
            <div className="bg-white dark:bg-slate-800 border border-teal-200 dark:border-teal-800 rounded-2xl p-4 shadow-xs">
              <span className="text-[10px] font-black uppercase text-teal-600 flex items-center gap-1">
                <Tag className="w-3.5 h-3.5" />
                TOTAL CONCESSION / SAVINGS
              </span>
              <div className="text-xl font-black text-teal-700 dark:text-teal-300 mt-1">
                ₹{studentStatementSummary.totalDiscount.toLocaleString('en-IN')}/-
              </div>
              <span className="text-[10px] text-slate-400 font-medium">
                Scholarship &amp; Promo Code Concessions
              </span>
            </div>
          </div>

          {/* ALL-MONTHS FILTER BAR */}
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              {/* Year Filter */}
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-bold text-slate-500">Year:</span>
                <select
                  value={filterStatementYear}
                  onChange={e => setFilterStatementYear(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold text-slate-800 dark:text-slate-100 outline-none focus:border-teal-500 cursor-pointer"
                >
                  <option value="All">All Years</option>
                  <option value="2026">2026</option>
                  <option value="2027">2027</option>
                </select>
              </div>

              {/* Month Filter */}
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-bold text-slate-500">Month:</span>
                <select
                  value={filterStatementMonth}
                  onChange={e => setFilterStatementMonth(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold text-slate-800 dark:text-slate-100 outline-none focus:border-teal-500 cursor-pointer"
                >
                  <option value="All">All Months</option>
                  <option value="04">April</option>
                  <option value="05">May</option>
                  <option value="06">June</option>
                  <option value="07">July</option>
                  <option value="08">August</option>
                  <option value="09">September</option>
                  <option value="10">October</option>
                  <option value="11">November</option>
                  <option value="12">December</option>
                  <option value="01">January</option>
                  <option value="02">February</option>
                  <option value="03">March</option>
                </select>
              </div>

              {/* Status Filter */}
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-bold text-slate-500">Status:</span>
                <select
                  value={filterStatementStatus}
                  onChange={e => setFilterStatementStatus(e.target.value as any)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold text-slate-800 dark:text-slate-100 outline-none focus:border-teal-500 cursor-pointer"
                >
                  <option value="All">All Status</option>
                  <option value="Paid">Paid Only</option>
                  <option value="Unpaid">Unpaid Only</option>
                  <option value="Partial">Partial Only</option>
                </select>
              </div>

              {/* Reset Filter Button */}
              {(filterStatementYear !== 'All' || filterStatementMonth !== 'All' || filterStatementStatus !== 'All' || statementSearch) && (
                <button
                  type="button"
                  onClick={() => {
                    setFilterStatementYear('All')
                    setFilterStatementMonth('All')
                    setFilterStatementStatus('All')
                    setStatementSearch('')
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-[11px] font-bold flex items-center gap-1 hover:bg-slate-200 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset Filters</span>
                </button>
              )}
            </div>

            {/* Search inside records */}
            <div className="relative w-full sm:w-60">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-3.5 h-3.5" />
              <input
                type="text"
                placeholder="Search month, TXN ID, receipt..."
                value={statementSearch}
                onChange={e => setStatementSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium outline-none focus:border-teal-500 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          {/* ── MONTH-WISE FEE STATEMENT TABLE ── */}
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 md:p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm md:text-base font-black text-slate-800 dark:text-slate-100 flex items-center gap-2">
                  <span>Fee Statement &mdash; From Admission Date ({filteredStatementRecords.length} Months)</span>
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-teal-50 text-[#0f766e] border border-teal-200">
                    Applicable Schedule
                  </span>
                </h3>
                <p className="text-[11px] text-slate-400 font-semibold mt-0.5">
                  Fee schedule applicable starting from student admission date &bull; On pay, payment request is submitted for verification
                </p>
              </div>

              {/* Multi-Pay Action Button */}
              {selectedMonthIds.length > 0 && (
                <button
                  type="button"
                  onClick={handleOpenMultiCollectModal}
                  className="px-4 py-2 rounded-xl bg-[#0f766e] hover:bg-teal-700 text-white font-black text-xs flex items-center gap-2 shadow-md transition-all cursor-pointer animate-in zoom-in-95"
                >
                  <Send className="w-4 h-4" />
                  <span>Submit Request for Multiple Months ({selectedMonthIds.length})</span>
                </button>
              )}
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700 font-semibold no-scrollbar">
              <table className="w-full text-xs text-center border-collapse">
                <thead className="bg-slate-50 dark:bg-slate-900 font-black text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="px-3 py-4 w-10">
                      <input
                        type="checkbox"
                        checked={
                          selectedMonthIds.length > 0 &&
                          selectedMonthIds.length === filteredStatementRecords.filter(m => m.status !== 'Paid').length
                        }
                        onChange={toggleSelectAllMonths}
                        className="rounded border-slate-300 text-[#0f766e] focus:ring-[#0f766e] cursor-pointer"
                        title="Select All Pending Months"
                      />
                    </th>
                    <th className="px-3 py-4 w-12">S. No.</th>
                    <th className="px-4 py-4 text-left">Month &amp; Period</th>
                    <th className="px-4 py-4 text-right">Gross Fee</th>
                    <th className="px-4 py-4 text-right">Discount</th>
                    <th className="px-4 py-4 text-right">Net Due</th>
                    <th className="px-4 py-4 text-right">Paid / Requested</th>
                    <th className="px-4 py-4 text-right">Pending Due</th>
                    <th className="px-4 py-4">Status</th>
                    <th className="px-4 py-4 w-28">Attachments</th>
                    <th className="px-4 py-4 w-36">Payment Action</th>
                    <th className="px-4 py-4 w-24">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStatementRecords.length === 0 ? (
                    <tr>
                      <td colSpan={12} className="py-12 text-center text-slate-400 font-bold">
                        No monthly records match the selected filter.
                      </td>
                    </tr>
                  ) : (
                    filteredStatementRecords.map((m, idx) => {
                      const isSelected = selectedMonthIds.includes(m.id)
                      const isPaid = m.status === 'Paid'
                      const isRequested = m.status === 'Requested'
                      const isAdmissionMonth = idx === 0

                      return (
                        <tr
                          key={m.id}
                          className={`border-b border-slate-100 dark:border-slate-700/60 transition-colors ${
                            isSelected ? 'bg-teal-50/40 dark:bg-teal-950/20' : 'hover:bg-slate-50/70 dark:hover:bg-slate-700/30'
                          }`}
                        >
                          {/* Checkbox */}
                          <td className="px-3 py-4">
                            <input
                              type="checkbox"
                              disabled={isPaid}
                              checked={isSelected}
                              onChange={() => toggleSelectMonth(m.id)}
                              className="rounded border-slate-300 text-[#0f766e] focus:ring-[#0f766e] disabled:opacity-30 cursor-pointer"
                            />
                          </td>

                          {/* S.No */}
                          <td className="px-3 py-4 font-black text-slate-400 text-[11px]">
                            {idx + 1}
                          </td>

                          {/* Month & Period */}
                          <td className="px-4 py-4 text-left">
                            <div className="font-black text-slate-900 dark:text-white text-xs flex items-center gap-1.5">
                              <span>{m.monthName}</span>
                              {isAdmissionMonth && (
                                <span className="text-[9px] font-black uppercase px-1.5 py-0.2 rounded bg-indigo-100 text-indigo-700 border border-indigo-200">
                                  Admission Month
                                </span>
                              )}
                              {m.monthKey === '2026-11' && (
                                <span className="text-[9px] font-black uppercase px-1.5 py-0.2 rounded bg-teal-100 text-[#0f766e]">
                                  Current
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                              <Calendar className="w-3 h-3 text-slate-400" />
                              <span>Due: {m.dueDate}</span>
                              {m.isOverdue && (
                                <span className="text-[9px] font-bold text-rose-500 uppercase ml-1">
                                  (Overdue)
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Gross Fee */}
                          <td className="px-4 py-4 text-right font-bold text-slate-600 dark:text-slate-300">
                            ₹{m.grossFee.toLocaleString('en-IN')}/-
                          </td>

                          {/* Discount */}
                          <td className="px-4 py-4 text-right font-bold text-emerald-600 dark:text-emerald-400">
                            {m.discount > 0 ? `-₹${m.discount.toLocaleString('en-IN')}/-` : '₹0/-'}
                          </td>

                          {/* Net Due */}
                          <td className="px-4 py-4 text-right font-black text-slate-900 dark:text-white">
                            ₹{m.netFee.toLocaleString('en-IN')}/-
                          </td>

                          {/* Paid / Requested Amount */}
                          <td className="px-4 py-4 text-right font-black">
                            {isPaid ? (
                              <span className="text-emerald-600 dark:text-emerald-400">
                                ₹{m.paidAmount.toLocaleString('en-IN')}/-
                              </span>
                            ) : isRequested ? (
                              <span className="text-amber-600 dark:text-amber-400" title="Payment request awaiting approval">
                                Req: ₹{(m.requestedAmount || m.netFee).toLocaleString('en-IN')}/-
                              </span>
                            ) : (
                              <span className="text-slate-400">₹0/-</span>
                            )}
                          </td>

                          {/* Pending Due */}
                          <td className="px-4 py-4 text-right font-black">
                            <span className={m.pendingAmount > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}>
                              ₹{m.pendingAmount.toLocaleString('en-IN')}/-
                            </span>
                          </td>

                          {/* Status */}
                          <td className="px-4 py-4">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1 ${
                              m.status === 'Paid'
                                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                                : m.status === 'Requested'
                                ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-700'
                                : m.status === 'Partial'
                                ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 border border-indigo-200'
                                : 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200'
                            }`}>
                              {m.status === 'Requested' && <Clock className="w-2.5 h-2.5 text-amber-600" />}
                              ● {m.status}
                            </span>
                          </td>

                          {/* Attachments */}
                          <td className="px-4 py-4">
                            {m.attachments && m.attachments.length > 0 ? (
                              <button
                                type="button"
                                onClick={() => setViewingAttachmentRecord(m)}
                                className="px-2 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/40 text-[#0f766e] dark:text-teal-300 border border-teal-200 dark:border-teal-800 text-[10px] font-black inline-flex items-center gap-1 hover:bg-teal-100 cursor-pointer transition-colors"
                                title="View uploaded payment slips and attachments"
                              >
                                <Paperclip className="w-3 h-3 text-[#0f766e]" />
                                <span>{m.attachments.length} Slip{m.attachments.length > 1 ? 's' : ''}</span>
                              </button>
                            ) : m.attachmentName ? (
                              <span className="text-[10px] text-slate-500 font-bold truncate max-w-[90px] block mx-auto" title={m.attachmentName}>
                                {m.attachmentName}
                              </span>
                            ) : (
                              <span className="text-slate-300 dark:text-slate-600">-</span>
                            )}
                          </td>

                          {/* Payment Action */}
                          <td className="px-4 py-4">
                            {isPaid ? (
                              <div className="flex items-center justify-center gap-1 text-emerald-600 font-black text-xs">
                                <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
                                <span>PAID ✓</span>
                              </div>
                            ) : isRequested ? (
                              <div className="space-y-1">
                                <button
                                  type="button"
                                  onClick={() => handleApprovePaymentRequest(m)}
                                  className="w-full px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[10px] flex items-center justify-center gap-1 shadow-xs cursor-pointer transition-colors"
                                  title="Review attachments and approve payment to mark as PAID"
                                >
                                  <Check className="w-3 h-3" />
                                  <span>Approve Paid</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleOpenCollectModal(m)}
                                  className="w-full text-[10px] font-bold text-slate-400 hover:text-slate-600 cursor-pointer block text-center"
                                >
                                  Edit Request
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleOpenCollectModal(m)}
                                className="w-full px-3 py-1.5 rounded-xl bg-[#0f766e] text-white font-black text-[11px] hover:bg-teal-700 transition-all shadow-xs flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <span>{m.status === 'Partial' ? 'Pay Due' : 'PAY / COLLECT'}</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </td>

                          {/* Actions: Receipt, Breakdown, Void */}
                          <td className="px-4 py-4">
                            <div className="flex items-center justify-center gap-1">
                              {/* View Month Breakdown */}
                              <button
                                type="button"
                                onClick={() => setBreakdownRecord(m)}
                                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                                title="View month itemized heads breakdown"
                              >
                                <Eye className="w-3.5 h-3.5 text-slate-500" />
                              </button>

                              {/* Print Receipt */}
                              {m.paidAmount > 0 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setReceiptRecord({
                                      ...selectedStudent,
                                      total: fmtAmt(m.grossFee),
                                      paid: fmtAmt(m.paidAmount),
                                      pending: fmtAmt(m.pendingAmount),
                                      status: m.status,
                                      receiptNo: m.receiptNo || 'REC-2026-SETTLED',
                                      paymentDate: m.paymentDate || '2026-11-15',
                                      paymentMode: m.paymentMethod || 'UPI',
                                      remarks: m.remarks || `Fee collection for ${m.monthName}`
                                    })
                                  }}
                                  className="p-1.5 rounded-lg border border-teal-200 dark:border-teal-800 text-[#0f766e] dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/50 cursor-pointer"
                                  title="Print Month Fee Receipt"
                                >
                                  <Receipt className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Void Payment / Request */}
                              {(m.paidAmount > 0 || isRequested) && (
                                <button
                                  type="button"
                                  onClick={() => handleResetMonthPayment(m)}
                                  className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 border border-rose-200 dark:border-rose-900/40 cursor-pointer"
                                  title="Reset to Unpaid"
                                >
                                  <RotateCcw className="w-3.5 h-3.5" />
                                </button>
                              )}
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
        </div>
      )}

      {/* ========================================================================= */}
      {/* ── MODAL 1: SINGLE-MONTH FEE COLLECTION / REQUEST MODAL (MULTI-STEP FLOW) ── */}
      {/* ========================================================================= */}
      {collectModalMonth && selectedStudent && (() => {
        const activeBank = availableBanks.find(b => b.id === selectedDirectBankId) || availableBanks[0] || {
          id: 'bank-default',
          bankName: 'State Bank of India',
          accountHolderName: 'Desklyn Education Academy',
          accountNo: '0341101990',
          ifscCode: 'IFSC0341101990',
          upiId: 'academysetu@okbic',
          branchName: 'Main Branch'
        }

        const totalPaidCalculated = paymentEntries.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0)
        const totalDueAmount = collectModalMonth.pendingAmount
        const remainingDueCalculated = Math.max(0, totalDueAmount - totalPaidCalculated)
        const effectiveAmount = totalPaidCalculated > 0 ? totalPaidCalculated : (parseFloat(collectAmount) || totalDueAmount)

        const upiUri = `upi://pay?pa=${encodeURIComponent(activeBank.upiId || 'academysetu@okbic')}&pn=${encodeURIComponent(activeBank.accountHolderName || 'Desklyn Education Academy')}&am=${encodeURIComponent(String(effectiveAmount))}&cu=INR&tn=${encodeURIComponent(`Fee payment for ${collectModalMonth.monthName}`)}`
        const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(upiUri)}`

        const handleStepBack = () => {
          if (collectStep === 'PAY_FEE') setCollectModalMonth(null)
          else if (collectStep === 'SUMMARY') setCollectStep('PAY_FEE')
          else if (collectStep === 'ONLINE_MANUAL') setCollectStep('SUMMARY')
          else if (collectStep === 'ATTACH_SCREENSHOT') setCollectStep('ONLINE_MANUAL')
          else if (collectStep === 'CASH_COUNTER') setCollectStep('SUMMARY')
          else if (collectStep === 'GATEWAY') setCollectStep('SUMMARY')
        }

        const stepTitle = 
          collectStep === 'PAY_FEE' ? 'Pay Fee' :
          collectStep === 'SUMMARY' ? 'Fee Payment Summary' :
          collectStep === 'ONLINE_MANUAL' ? 'Online Manual Pay' :
          collectStep === 'ATTACH_SCREENSHOT' ? 'Attach Screenshot' :
          collectStep === 'CASH_COUNTER' ? 'Cash Payment (Counter Desk)' :
          'Payment Gateway'

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
            <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-md shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[92vh] flex flex-col overflow-hidden text-slate-800 dark:text-slate-100 font-sans">
              
              {/* TOP APP BAR (TEAL - MATCHING APP DESIGN) */}
              <div className="px-4 py-3.5 bg-[#0f766e] text-white flex items-center justify-between shrink-0 shadow-xs">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleStepBack}
                    className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center cursor-pointer transition-colors"
                    title="Back"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <h3 className="text-base font-black tracking-wide">
                    {stepTitle}
                  </h3>
                </div>

                <div className="flex items-center gap-1.5">
                  {collectStep === 'PAY_FEE' && (
                    <button
                      type="button"
                      onClick={() => {
                        setReceiptRecord({
                          ...selectedStudent,
                          total: fmtAmt(collectModalMonth.grossFee),
                          paid: fmtAmt(collectModalMonth.paidAmount),
                          pending: fmtAmt(collectModalMonth.pendingAmount),
                          status: collectModalMonth.status,
                          receiptNo: collectModalMonth.receiptNo || 'REC-ESTIMATE',
                          paymentDate: collectModalMonth.dueDate,
                          paymentMode: 'Online/Cash',
                          remarks: `Estimate fee summary for ${collectModalMonth.monthName}`
                        })
                      }}
                      className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center cursor-pointer transition-colors"
                      title="View Receipt / Estimate"
                    >
                      <Receipt className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setCollectModalMonth(null)}
                    className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer transition-colors"
                    title="Close"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* SCROLLABLE BODY */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar bg-slate-50/50 dark:bg-slate-950/40">
                
                {/* ─────────────────────────────────────────────────────────── */}
                {/* STEP 1: PAY FEE (SCREENSHOT 2) */}
                {/* ─────────────────────────────────────────────────────────── */}
                {collectStep === 'PAY_FEE' && (
                  <>
                    {/* Student Profile Card */}
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-xs flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-teal-100 dark:bg-teal-900/60 text-[#0f766e] dark:text-teal-300 flex items-center justify-center font-black text-sm shrink-0">
                        <User className="w-6 h-6 text-teal-700 dark:text-teal-300" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <h4 className="text-base font-black text-slate-900 dark:text-white truncate">
                            {selectedStudent.name}
                          </h4>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-black flex items-center gap-1">
                            <Check className="w-3 h-3 stroke-[3]" /> Active
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 mt-1 text-[11px] font-bold text-slate-500 dark:text-slate-400 flex-wrap">
                          <span className="px-2 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/50 text-[#0f766e] dark:text-teal-300 border border-teal-200 dark:border-teal-800/60">
                            Class {selectedStudent.class}{selectedStudent.section ? ` - ${selectedStudent.section}` : ''}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                            Roll: {selectedStudent.rollNo || '01'}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200/60">
                            Adm: {selectedStudent.admissionNo || 'A101'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Hero Card (Deep Teal Gradient) */}
                    <div className="bg-gradient-to-br from-[#0f766e] via-[#0d6b63] to-[#084d47] text-white rounded-3xl p-5 shadow-lg relative overflow-hidden">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] uppercase tracking-wider text-teal-100 font-black">
                          TOTAL OUTSTANDING DUE
                        </span>
                        <span className="px-2.5 py-1 rounded-full bg-rose-500/90 text-white text-[10px] font-black flex items-center gap-1 shadow-xs">
                          <Clock className="w-3 h-3" />
                          <span>Overdue: {collectModalMonth.dueDate || '15-May-2026'}</span>
                        </span>
                      </div>

                      <div className="text-4xl font-black mt-2 tracking-tight">
                        ₹ {collectModalMonth.pendingAmount.toLocaleString('en-IN')}
                      </div>

                      <div className="mt-4 bg-teal-950/40 border border-teal-500/30 rounded-2xl p-2.5 grid grid-cols-3 divide-x divide-teal-600/40 text-center">
                        <div className="px-1">
                          <span className="text-[10px] text-teal-200/80 block font-medium">Months Due</span>
                          <strong className="text-xs font-black block mt-0.5">1 Month</strong>
                        </div>
                        <div className="px-1">
                          <span className="text-[10px] text-teal-200/80 block font-medium">Total Fees</span>
                          <strong className="text-xs font-black block mt-0.5">{collectModalMonth.heads.length} Items</strong>
                        </div>
                        <div className="px-1">
                          <span className="text-[10px] text-teal-200/80 block font-medium">Fine Included</span>
                          <strong className="text-xs font-black block mt-0.5">₹0</strong>
                        </div>
                      </div>
                    </div>

                    {/* Select All Dues row */}
                    <div className="flex items-center justify-between px-1">
                      <div className="flex items-center gap-2">
                        <div className="w-5 h-5 rounded-full border-2 border-[#0f766e] bg-teal-50 dark:bg-teal-950 flex items-center justify-center text-[#0f766e]">
                          <div className="w-2.5 h-2.5 rounded-full bg-[#0f766e]" />
                        </div>
                        <span className="text-xs font-black text-slate-800 dark:text-slate-100">
                          Select All Dues
                        </span>
                      </div>
                      <span className="text-[11px] italic text-slate-400 font-medium">
                        Select fees below to pay
                      </span>
                    </div>

                    {/* Monthly Fee Structure */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between px-1">
                        <h5 className="text-sm font-black text-slate-900 dark:text-white">
                          Monthly Fee Structure
                        </h5>
                        <span className="px-2 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/60 text-[#0f766e] dark:text-teal-300 text-[10px] font-black border border-teal-200 dark:border-teal-800">
                          1 Month
                        </span>
                      </div>

                      {/* Month Card */}
                      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 flex items-center justify-center text-[#0f766e] shrink-0">
                              <Calendar className="w-5 h-5" />
                            </div>
                            <div>
                              <h6 className="text-sm font-black text-slate-900 dark:text-white">
                                {collectModalMonth.monthName}
                              </h6>
                              <span className="text-[11px] text-rose-500 font-bold flex items-center gap-1 mt-0.5">
                                <Clock className="w-3 h-3" /> Overdue: {collectModalMonth.dueDate || '15-May-2026'}
                              </span>
                            </div>
                          </div>

                          <div className="text-right">
                            <div className="text-base font-black text-rose-600 dark:text-rose-400">
                              ₹{collectModalMonth.pendingAmount.toLocaleString('en-IN')}
                            </div>
                            <button
                              type="button"
                              onClick={() => setMonthExpanded(!monthExpanded)}
                              className="text-[11px] font-black text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer mt-0.5"
                            >
                              {monthExpanded ? 'Hide ∧' : 'Show ∨'}
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800">
                          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                            {collectModalMonth.monthName} Fees
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950 text-[#0f766e] dark:text-teal-300 text-[10px] font-black">
                            {collectModalMonth.heads.length}/{collectModalMonth.heads.length}
                          </span>
                        </div>

                        {monthExpanded && (
                          <div className="space-y-2 pt-2 border-t border-dashed border-slate-200 dark:border-slate-800">
                            <span className="text-[10px] uppercase font-black tracking-wider text-slate-400 block">
                              FEE BREAKDOWN
                            </span>
                            <div className="space-y-1.5">
                              {collectModalMonth.heads.map((h, i) => (
                                <div
                                  key={i}
                                  className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-2.5 flex items-center justify-between border border-slate-100 dark:border-slate-800"
                                >
                                  <div className="flex items-center gap-2.5">
                                    <div className="w-8 h-8 rounded-lg bg-teal-100/60 dark:bg-teal-950/60 flex items-center justify-center shrink-0">
                                      {renderHeadIcon(h.headName)}
                                    </div>
                                    <div>
                                      <span className="text-xs font-black text-slate-800 dark:text-slate-200 block">
                                        {h.headName}
                                      </span>
                                      {h.discount > 0 && (
                                        <span className="text-[10px] text-emerald-600 font-bold">
                                          Discount: -₹{h.discount}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                  <span className="text-xs font-black text-rose-600 dark:text-rose-400">
                                    ₹{h.net.toLocaleString('en-IN')}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Sticky Bottom Floating Bar */}
                    <div className="sticky bottom-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md pt-3 pb-1 border-t border-slate-100 dark:border-slate-800 space-y-2">
                      {/* Custom Amount Option Mode Selector */}
                      <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl">
                        <button
                          type="button"
                          onClick={() => {
                            setIsCustomAmount(false)
                            const fullAmt = String(collectModalMonth.pendingAmount)
                            setCollectAmount(fullAmt)
                            setPaymentEntries(prev => prev.map((item, idx) => idx === 0 ? { ...item, amount: fullAmt } : item))
                          }}
                          className={`flex-1 py-1 px-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                            !isCustomAmount
                              ? 'bg-white dark:bg-slate-700 text-[#0f766e] dark:text-teal-300 shadow-xs'
                              : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                          }`}
                        >
                          Full Due (₹{collectModalMonth.pendingAmount.toLocaleString('en-IN')})
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsCustomAmount(true)
                          }}
                          className={`flex-1 py-1 px-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                            isCustomAmount
                              ? 'bg-white dark:bg-slate-700 text-[#0f766e] dark:text-teal-300 shadow-xs'
                              : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                          }`}
                        >
                          Custom Amount
                        </button>
                      </div>

                      {/* Custom Amount Input Field */}
                      {isCustomAmount && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between px-1">
                            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                              Enter Amount To Pay:
                            </span>
                            <span className="text-[10px] text-slate-400 font-medium">
                              Max: ₹{collectModalMonth.pendingAmount.toLocaleString('en-IN')}
                            </span>
                          </div>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                              ₹
                            </span>
                            <input
                              type="number"
                              min="1"
                              max={collectModalMonth.pendingAmount}
                              value={collectAmount}
                              onChange={e => {
                                const val = e.target.value
                                setCollectAmount(val)
                                const num = parseFloat(val) || 0
                                setPaymentEntries(prev => prev.map((item, idx) => idx === 0 ? { ...item, amount: String(num) } : item))
                              }}
                              placeholder="Enter custom amount..."
                              className="w-full pl-7 pr-3 py-1.5 rounded-xl border border-teal-500 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white outline-none focus:ring-1 focus:ring-[#0f766e]"
                              autoFocus
                            />
                          </div>
                        </div>
                      )}

                      <div className="text-center pt-0.5">
                        <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                          Total Payable
                        </span>
                        <span className="text-sm font-bold text-slate-900 dark:text-white">
                          ₹{(parseFloat(collectAmount) || (isCustomAmount ? 0 : collectModalMonth.pendingAmount)).toLocaleString('en-IN')}
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={parseFloat(collectAmount) <= 0 || isNaN(parseFloat(collectAmount))}
                        onClick={() => {
                          const payAmt = parseFloat(collectAmount) || 0
                          if (payAmt <= 0) {
                            toast.error('Please enter a valid amount')
                            return
                          }
                          setPaymentEntries(prev => prev.map((item, idx) => idx === 0 ? { ...item, amount: String(payAmt) } : item))
                          setCollectStep('SUMMARY')
                        }}
                        className="w-full py-3 rounded-2xl bg-[#0f766e] hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-[0.99] cursor-pointer"
                      >
                        <span>Proceed To Pay</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </>
                )}

                {/* ─────────────────────────────────────────────────────────── */}
                {/* STEP 2: FEE PAYMENT SUMMARY */}
                {/* ─────────────────────────────────────────────────────────── */}
                {collectStep === 'SUMMARY' && (
                  <div className="space-y-3.5">
                    {/* Hero Card */}
                    <div className="bg-gradient-to-br from-[#0f766e] via-[#0d6b63] to-[#084d47] text-white rounded-3xl p-5 shadow-lg relative overflow-hidden">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] uppercase tracking-wider text-teal-100 font-black">
                          TOTAL PAYABLE AMOUNT
                        </span>
                        <span className="px-2.5 py-1 rounded-full bg-teal-950/50 border border-teal-500/40 text-teal-100 text-[10px] font-bold">
                          {selectedStudent.name} &bull; {selectedStudent.class.startsWith('Class') ? selectedStudent.class : `Class ${selectedStudent.class}`}
                        </span>
                      </div>

                      <div className="text-2xl font-black mt-1.5 tracking-tight">
                        ₹ {(parseFloat(collectAmount) || collectModalMonth.pendingAmount).toLocaleString('en-IN')}
                      </div>

                      <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-950/40 border border-teal-500/30 text-[11px] font-bold text-teal-100">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        <span>
                          {isCustomAmount
                            ? `Custom partial payment for ${collectModalMonth.monthName}`
                            : `Full fee dues across ${collectModalMonth.monthName} (${collectModalMonth.heads.length} items)`}
                        </span>
                      </div>
                    </div>

                    {/* Fee Particulars Breakdown Card (Collapsible, Default Hidden) */}
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
                      <button
                        type="button"
                        onClick={() => setSummaryBreakdownOpen(!summaryBreakdownOpen)}
                        className="w-full px-4 py-3 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer text-left"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-lg bg-teal-50 dark:bg-teal-950 flex items-center justify-center text-[#0f766e] shrink-0">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div>
                            <span className="text-xs font-black text-slate-800 dark:text-slate-100">
                              Fee Particulars Breakdown
                            </span>
                            <span className="ml-2 px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 text-[10px] font-bold">
                              {collectModalMonth.heads.length} items
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 text-xs font-bold text-teal-600 dark:text-teal-400">
                          <span>{summaryBreakdownOpen ? 'Hide' : 'View'}</span>
                          {summaryBreakdownOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </div>
                      </button>

                      {summaryBreakdownOpen && (
                        <div className="p-3 pt-0 space-y-2 border-t border-slate-100 dark:border-slate-800 animate-in fade-in duration-150">
                          {collectModalMonth.heads.map((h, i) => (
                            <div
                              key={i}
                              className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-2.5 flex items-center justify-between border border-slate-100 dark:border-slate-800"
                            >
                              <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-lg bg-teal-100/60 dark:bg-teal-950/60 flex items-center justify-center shrink-0">
                                  {renderHeadIcon(h.headName)}
                                </div>
                                <div>
                                  <span className="text-xs font-black text-slate-800 dark:text-slate-100 block">
                                    {h.headName}
                                  </span>
                                  <span className="text-[10px] text-slate-400 font-medium">
                                    {collectModalMonth.monthName}
                                  </span>
                                </div>
                              </div>
                              <span className="text-xs font-black text-rose-600 dark:text-rose-400">
                                ₹{h.net.toLocaleString('en-IN')}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Choose Payment Method */}
                    <div className="space-y-2">
                      <span className="text-[10px] uppercase font-black tracking-wider text-slate-400 px-1 block">
                        Select Payment Method
                      </span>

                      {/* Option 1: Online Manual Payment / QR */}
                      <button
                        type="button"
                        onClick={() => {
                          setCollectPaymentMethod('UPI')
                          setCollectStep('ONLINE_MANUAL')
                        }}
                        className="w-full p-3.5 rounded-2xl bg-white dark:bg-slate-900 border-2 border-[#0f766e] hover:bg-teal-50/40 dark:hover:bg-teal-950/30 flex items-center justify-between shadow-xs transition-all active:scale-[0.99] cursor-pointer group"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-teal-100 dark:bg-teal-900/60 text-[#0f766e] dark:text-teal-300 flex items-center justify-center shrink-0">
                            <QrCode className="w-5 h-5" />
                          </div>
                          <div className="text-left">
                            <h6 className="text-sm font-black text-slate-900 dark:text-white group-hover:text-teal-700 dark:group-hover:text-teal-300">
                              Online Payment (QR / UPI / Bank)
                            </h6>
                            <p className="text-[11px] text-slate-400 font-medium">
                              Instant scan &amp; pay via any UPI app or bank transfer
                            </p>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#0f766e] group-hover:translate-x-1 transition-transform shrink-0" />
                      </button>

                      {/* Option 2: Cash Payment (Counter Desk) */}
                      <button
                        type="button"
                        onClick={() => {
                          setCollectPaymentMethod('Cash')
                          setCollectStep('CASH_COUNTER')
                        }}
                        className="w-full p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-400 hover:bg-amber-50/30 dark:hover:bg-amber-950/20 flex items-center justify-between shadow-xs transition-all active:scale-[0.99] cursor-pointer group"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                            <Coins className="w-5 h-5" />
                          </div>
                          <div className="text-left">
                            <h6 className="text-sm font-black text-slate-900 dark:text-white group-hover:text-amber-700 dark:group-hover:text-amber-300">
                              Cash Payment (Counter Desk)
                            </h6>
                            <p className="text-[11px] text-slate-400 font-medium">
                              Collect cash at counter and generate receipt
                            </p>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-amber-600 group-hover:translate-x-1 transition-transform shrink-0" />
                      </button>
                    </div>

                    {/* Trust badge */}
                    <div className="pt-1 text-center flex items-center justify-center gap-1.5 text-[11px] font-bold text-slate-400">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <span>100% Safe &amp; Secure Payment</span>
                    </div>
                  </div>
                )}

                {/* ─────────────────────────────────────────────────────────── */}
                {/* STEP 3: ONLINE MANUAL PAY (SCREENSHOTS 4, 5, 6) */}
                {/* ─────────────────────────────────────────────────────────── */}
                {collectStep === 'ONLINE_MANUAL' && (
                  <>
                    {/* Top Wallet Card */}
                    <div className="bg-teal-50/80 dark:bg-teal-950/40 border border-teal-200/80 dark:border-teal-800/60 rounded-2xl p-4 flex items-center gap-3.5 shadow-xs">
                      <div className="w-12 h-12 rounded-xl bg-teal-100 dark:bg-teal-900/60 flex items-center justify-center text-[#0f766e] dark:text-teal-300 shrink-0">
                        <Wallet className="w-6 h-6" />
                      </div>
                      <div>
                        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                          Total Amount
                        </span>
                        <div className="text-2xl font-black text-[#0f766e] dark:text-teal-300">
                          ₹{(parseFloat(collectAmount) || collectModalMonth.pendingAmount).toLocaleString('en-IN')}
                        </div>
                      </div>
                    </div>

                    {/* Bank Name Selector */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-black text-slate-700 dark:text-slate-200 block px-1">
                        Bank Name
                      </label>
                      <div className="relative">
                        <Landmark className="w-4 h-4 text-teal-600 absolute left-3.5 top-3 pointer-events-none" />
                        <select
                          value={selectedDirectBankId || activeBank.id}
                          onChange={e => setSelectedDirectBankId(e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-bold text-slate-800 dark:text-slate-100 outline-none focus:border-teal-500 cursor-pointer shadow-xs"
                        >
                          {availableBanks.length > 0 ? (
                            availableBanks.map(b => (
                              <option key={b.id} value={b.id}>
                                {b.bankName} - A/C: {b.accountNo}
                              </option>
                            ))
                          ) : (
                            <>
                              <option value="bank-1">State Bank of India - A/C: 0341101990</option>
                              <option value="bank-2">HDFC Bank Ltd - A/C: 50100492817263</option>
                              <option value="bank-3">ICICI Bank Ltd - A/C: 104928172635</option>
                              <option value="bank-4">Punjab National Bank - A/C: 0928000100281</option>
                            </>
                          )}
                        </select>
                      </div>
                    </div>

                    {/* 3 Channel Tabs */}
                    <div className="grid grid-cols-3 gap-2 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-2xl">
                      {(['QR', 'BANK', 'UPI'] as const).map(tab => (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => setManualTab(tab)}
                          className={`py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                            manualTab === tab
                              ? 'bg-[#0f766e] text-white shadow-xs'
                              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                          }`}
                        >
                          {tab === 'QR' ? 'QR CODE' : tab === 'BANK' ? 'BANK ACCOUNT' : 'UPI'}
                        </button>
                      ))}
                    </div>

                    {/* Tab 1: QR CODE */}
                    {manualTab === 'QR' && (
                      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 text-center space-y-3.5 shadow-xs animate-in fade-in duration-150">
                        <h6 className="text-sm font-black text-slate-900 dark:text-white">
                          Scan &amp; Pay QR Code
                        </h6>
                        
                        <div className="w-56 h-56 mx-auto bg-white p-3 rounded-2xl border-2 border-slate-100 dark:border-slate-800 shadow-md flex items-center justify-center">
                          <img
                            src={qrCodeUrl}
                            alt="UPI QR Code"
                            className="w-full h-full object-contain"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none'
                            }}
                          />
                        </div>

                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                          Scan using GPay, PhonePe, Paytm or any UPI App
                        </p>

                        <div className="flex items-center justify-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleCopyFieldValue(activeBank.upiId || 'academysetu@okbic', 'UPI ID')}
                            className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                          >
                            <Copy className="w-3.5 h-3.5 text-teal-600" />
                            <span>UPI: {activeBank.upiId || 'academysetu@okbic'}</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Tab 2: BANK ACCOUNT */}
                    {manualTab === 'BANK' && (
                      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3.5 shadow-xs animate-in fade-in duration-150">
                        <h6 className="text-sm font-black text-slate-900 dark:text-white">
                          Bank Account Details
                        </h6>

                        <div className="grid grid-cols-2 gap-2.5">
                          {/* Account No */}
                          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                            <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                              Account No.
                            </span>
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-black font-mono text-slate-800 dark:text-slate-100">
                                {activeBank.accountNo}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleCopyFieldValue(activeBank.accountNo, 'Account No')}
                                className="p-1 text-teal-600 hover:text-teal-700 cursor-pointer"
                                title="Copy Account No"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* IFSC Code */}
                          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                            <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                              IFSC Code
                            </span>
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-black font-mono text-slate-800 dark:text-slate-100">
                                {activeBank.ifscCode}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleCopyFieldValue(activeBank.ifscCode, 'IFSC Code')}
                                className="p-1 text-teal-600 hover:text-teal-700 cursor-pointer"
                                title="Copy IFSC"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Account Holder Name */}
                        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                          <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                            Account Holder Name
                          </span>
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-black text-slate-800 dark:text-slate-100">
                              {activeBank.accountHolderName || 'Desklyn Education Academy'}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyFieldValue(activeBank.accountHolderName || 'Desklyn Education Academy', 'Account Holder Name')}
                              className="p-1 text-teal-600 hover:text-teal-700 cursor-pointer"
                              title="Copy Holder Name"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Bank Name */}
                        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                          <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                            Bank Name
                          </span>
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-black text-slate-800 dark:text-slate-100">
                              {activeBank.bankName}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyFieldValue(activeBank.bankName, 'Bank Name')}
                              className="p-1 text-teal-600 hover:text-teal-700 cursor-pointer"
                              title="Copy Bank Name"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Tab 3: UPI */}
                    {manualTab === 'UPI' && (
                      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3.5 shadow-xs animate-in fade-in duration-150">
                        <h6 className="text-sm font-black text-slate-900 dark:text-white">
                          UPI Payment Details
                        </h6>

                        {/* UPI ID */}
                        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                          <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                            UPI ID
                          </span>
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-black font-mono text-teal-700 dark:text-teal-300">
                              {activeBank.upiId || 'academysetu@okbic'}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyFieldValue(activeBank.upiId || 'academysetu@okbic', 'UPI ID')}
                              className="p-1 text-teal-600 hover:text-teal-700 cursor-pointer"
                              title="Copy UPI ID"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Banking Name */}
                        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                          <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                            Banking Name
                          </span>
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-black text-slate-800 dark:text-slate-100">
                              {activeBank.accountHolderName || 'Desklyn Education Academy'}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyFieldValue(activeBank.accountHolderName || 'Desklyn Education Academy', 'Banking Name')}
                              className="p-1 text-teal-600 hover:text-teal-700 cursor-pointer"
                              title="Copy Banking Name"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Verified Badge */}
                        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          <span>Verified for Instant Payment Transfer</span>
                        </div>
                      </div>
                    )}

                    {/* Bottom Button: Attach Screenshot */}
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() => setCollectStep('ATTACH_SCREENSHOT')}
                        className="w-full py-3.5 rounded-2xl bg-[#0f766e] hover:bg-teal-700 text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-[0.99] cursor-pointer"
                      >
                        <FileText className="w-4 h-4" />
                        <span>Attach Screenshot</span>
                      </button>
                    </div>
                  </>
                )}

                {/* ─────────────────────────────────────────────────────────── */}
                {/* STEP 4: ATTACH SCREENSHOT (SCREENSHOT 7) */}
                {/* ─────────────────────────────────────────────────────────── */}
                {collectStep === 'ATTACH_SCREENSHOT' && (
                  <>
                    {/* Top Wallet Card */}
                    <div className="bg-teal-50/80 dark:bg-teal-950/40 border border-teal-200/80 dark:border-teal-800/60 rounded-2xl p-4 flex items-center gap-3.5 shadow-xs">
                      <div className="w-12 h-12 rounded-xl bg-teal-100 dark:bg-teal-900/60 flex items-center justify-center text-[#0f766e] dark:text-teal-300 shrink-0">
                        <Wallet className="w-6 h-6" />
                      </div>
                      <div>
                        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                          Total Amount
                        </span>
                        <div className="text-2xl font-black text-[#0f766e] dark:text-teal-300">
                          ₹{effectiveAmount.toLocaleString('en-IN')}
                        </div>
                      </div>
                    </div>

                    {/* Multiple Payment Details / Screenshot Cards */}
                    <div className="space-y-4">
                      {paymentEntries.map((entry, idx) => (
                        <div
                          key={entry.id}
                          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3.5 shadow-xs relative"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="w-5 h-5 rounded-full bg-teal-100 dark:bg-teal-900 text-[#0f766e] dark:text-teal-300 font-black text-xs flex items-center justify-center">
                                {idx + 1}
                              </span>
                              <h6 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">
                                Payment Details {idx + 1}
                              </h6>
                            </div>

                            {paymentEntries.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleRemovePaymentEntry(entry.id)}
                                className="px-2 py-1 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                                title="Remove this payment entry"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Remove</span>
                              </button>
                            )}
                          </div>

                          {/* Amount Paid */}
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                              <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                                Amount Paid
                              </label>
                              {paymentEntries.length > 1 && (
                                <span className="text-[10px] text-teal-600 font-bold">
                                  Screenshot {idx + 1} share
                                </span>
                              )}
                            </div>
                            <div className="relative">
                              <span className="absolute left-3.5 top-2.5 text-teal-600 font-black text-sm">
                                ₹
                              </span>
                              <input
                                type="number"
                                value={entry.amount}
                                onChange={e => handleUpdatePaymentEntry(entry.id, 'amount', e.target.value)}
                                placeholder="Enter Paid Amount (e.g. 10000)"
                                className="w-full pl-8 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-teal-500"
                              />
                            </div>

                            {/* Quick Presets for entry 1 */}
                            {idx === 0 && (
                              <div className="flex items-center gap-2 pt-0.5">
                                <button
                                  type="button"
                                  onClick={() => handleUpdatePaymentEntry(entry.id, 'amount', String(collectModalMonth.pendingAmount))}
                                  className="px-2.5 py-1 rounded-lg bg-teal-50 text-[#0f766e] font-bold text-[10px] border border-teal-200 hover:bg-teal-100 cursor-pointer"
                                >
                                  Full Pending: ₹{collectModalMonth.pendingAmount.toLocaleString('en-IN')}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleUpdatePaymentEntry(entry.id, 'amount', String(Math.round(collectModalMonth.pendingAmount / 2)))}
                                  className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 font-bold text-[10px] border border-slate-200 hover:bg-slate-200 cursor-pointer"
                                >
                                  50%: ₹{Math.round(collectModalMonth.pendingAmount / 2).toLocaleString('en-IN')}
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Attach Screenshot / Receipt */}
                          <div className="space-y-1.5">
                            <label className="text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center justify-between">
                              <span>Attach Screenshot / Receipt</span>
                              <span className="text-rose-500 font-bold text-[10px]">* Required</span>
                            </label>

                            <input
                              id={`entry-file-${entry.id}`}
                              type="file"
                              accept="image/*,application/pdf"
                              onChange={e => handleEntryFileUpload(entry.id, e)}
                              className="hidden"
                            />

                            {!entry.attachment ? (
                              <label
                                htmlFor={`entry-file-${entry.id}`}
                                className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex items-center justify-between cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-750 transition-colors"
                              >
                                <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                                  <Upload className="w-4 h-4 text-teal-600" />
                                  <span className="text-xs font-bold">
                                    Choose Screenshot / Receipt
                                  </span>
                                </div>
                                <span className="px-3 py-1 rounded-lg bg-[#0f766e] text-white text-xs font-black shadow-xs">
                                  Browse
                                </span>
                              </label>
                            ) : (
                              <div className="p-3 rounded-xl bg-teal-50/70 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  {entry.previewUrl ? (
                                    <img
                                      src={entry.previewUrl}
                                      alt="Screenshot"
                                      className="w-10 h-10 object-cover rounded-lg border border-teal-300 shrink-0"
                                    />
                                  ) : (
                                    <Paperclip className="w-4 h-4 text-teal-600 shrink-0" />
                                  )}
                                  <div className="min-w-0 truncate">
                                    <span className="font-bold text-xs text-slate-800 dark:text-slate-100 block truncate">
                                      {entry.attachment.name}
                                    </span>
                                    <span className="text-[10px] text-teal-700 dark:text-teal-300 font-semibold block">
                                      {entry.attachment.size} &bull; Uploaded
                                    </span>
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => handleRemoveEntryAttachment(entry.id)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer transition-colors shrink-0"
                                  title="Remove file"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Transaction Ref & Notes */}
                          <div className="space-y-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                            <div>
                              <div className="flex items-center justify-between mb-1">
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                  TRANSACTION UTR / REFERENCE ID
                                </span>
                                <span className="text-rose-500 font-bold text-[10px]">* Required</span>
                              </div>
                              <input
                                type="text"
                                value={entry.txnId}
                                onChange={e => handleUpdatePaymentEntry(entry.id, 'txnId', e.target.value)}
                                placeholder="e.g. UTR-0192837482"
                                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100 outline-none focus:border-teal-500"
                              />
                            </div>
                            <div>
                              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                                PAYMENT REMARKS
                              </span>
                              <input
                                type="text"
                                value={entry.remarks || ''}
                                onChange={e => handleUpdatePaymentEntry(entry.id, 'remarks', e.target.value)}
                                placeholder="e.g. Tuition fee online transfer"
                                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100 outline-none focus:border-teal-500"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* + Add Another Screenshot & Transaction Detail button */}
                    <button
                      type="button"
                      onClick={handleAddPaymentEntry}
                      className="w-full py-3 rounded-2xl border-2 border-dashed border-[#0f766e] text-[#0f766e] dark:text-teal-400 bg-teal-50/50 dark:bg-teal-950/30 hover:bg-teal-100/60 font-black text-xs flex items-center justify-center gap-2 cursor-pointer transition-all shadow-xs active:scale-[0.99]"
                    >
                      <Plus className="w-4 h-4" />
                      <span>+ Add Another Screenshot &amp; Transaction Detail</span>
                    </button>

                    {/* Summary Card */}
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2 shadow-xs">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-400">
                        <span>Total Due Amount</span>
                        <span className="text-slate-900 dark:text-white font-black">
                          ₹{totalDueAmount.toLocaleString('en-IN')}
                        </span>
                      </div>

                      <div className="border-t border-slate-100 dark:border-slate-800 pt-2 space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-bold text-emerald-600">
                          <span className="flex items-center gap-1">↓ Paid Amount</span>
                          <span className="font-black">
                            ₹{totalPaidCalculated.toLocaleString('en-IN')}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-xs font-bold text-rose-600">
                          <span className="flex items-center gap-1">📋 Remaining Due</span>
                          <span className="font-black">
                            ₹{remainingDueCalculated.toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Submit Button */}
                    <button
                      type="button"
                      onClick={handleConfirmSingleCollection}
                      className="w-full py-3.5 rounded-2xl bg-[#0f766e] hover:bg-teal-700 text-white font-black text-base flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-[0.99] cursor-pointer"
                    >
                      <span>Submit</span>
                    </button>
                  </>
                )}

                {/* ─────────────────────────────────────────────────────────── */}
                {/* STEP: CASH COUNTER DESK */}
                {/* ─────────────────────────────────────────────────────────── */}
                {collectStep === 'CASH_COUNTER' && (
                  <>
                    <div className="bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 rounded-2xl p-4 flex items-center gap-3.5 shadow-xs">
                      <div className="w-12 h-12 rounded-xl bg-amber-100 dark:bg-amber-900/60 flex items-center justify-center text-amber-700 dark:text-amber-300 shrink-0">
                        <Coins className="w-6 h-6" />
                      </div>
                      <div>
                        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                          Cash In Hand / Counter Desk
                        </span>
                        <div className="text-2xl font-black text-amber-700 dark:text-amber-300">
                          ₹{(parseFloat(collectAmount) || collectModalMonth.pendingAmount).toLocaleString('en-IN')}
                        </div>
                      </div>
                    </div>

                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3.5 shadow-xs">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-black text-slate-800 dark:text-slate-200">
                          Select Counter Cash Receiver *
                        </label>
                        <span className="text-[10px] font-bold text-amber-700 bg-amber-100 dark:bg-amber-950/60 px-2 py-0.5 rounded-full border border-amber-200">
                          Routes to Verifier
                        </span>
                      </div>

                      <select
                        value={selectedReceiverName}
                        onChange={e => setSelectedReceiverName(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100 outline-none focus:border-amber-500 cursor-pointer shadow-xs"
                      >
                        {activeReceivers.length > 0 ? (
                          activeReceivers.map(r => (
                            <option key={r.id} value={r.receiverName}>
                              {r.receiverName} ({r.receiverRole})
                            </option>
                          ))
                        ) : (
                          <option value="">No Cash Receivers Configured</option>
                        )}
                      </select>

                      <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[11px] font-semibold text-amber-900 dark:text-amber-200 flex items-start gap-2">
                        <Coins className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <span>
                          Cash collection will be recorded under <strong>{selectedReceiverName || 'Counter Cashier'}</strong> at the counter desk.
                        </span>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-600 dark:text-slate-400 block">
                          Cash Amount Received (₹)
                        </label>
                        <input
                          type="number"
                          value={collectAmount}
                          onChange={e => setCollectAmount(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100 outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-600 dark:text-slate-400 block">
                          Payment Remarks
                        </label>
                        <input
                          type="text"
                          value={collectRemarks}
                          onChange={e => setCollectRemarks(e.target.value)}
                          placeholder="e.g. Counter cash paid by guardian"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100 outline-none"
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleConfirmSingleCollection}
                      className="w-full py-3.5 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-[0.99] cursor-pointer"
                    >
                      <Coins className="w-4 h-4" />
                      <span>Submit Cash Collection</span>
                    </button>
                  </>
                )}

                {/* ─────────────────────────────────────────────────────────── */}
                {/* STEP: GATEWAY SIMULATION */}
                {/* ─────────────────────────────────────────────────────────── */}
                {collectStep === 'GATEWAY' && (
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 text-center space-y-4 shadow-xs">
                    <div className="w-14 h-14 mx-auto rounded-2xl bg-teal-50 dark:bg-teal-950 border border-teal-200 dark:border-teal-800 flex items-center justify-center text-[#0f766e]">
                      <CreditCard className="w-7 h-7" />
                    </div>

                    <div>
                      <h5 className="text-base font-black text-slate-900 dark:text-white">
                        Instant Payment Gateway
                      </h5>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        Cards, NetBanking, Instant UPI &bull; 256-bit SSL Secure
                      </p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-800 text-xs space-y-1 text-left">
                      <div className="flex justify-between font-bold text-slate-600 dark:text-slate-300">
                        <span>Student:</span>
                        <span className="text-slate-900 dark:text-white">{selectedStudent.name}</span>
                      </div>
                      <div className="flex justify-between font-bold text-slate-600 dark:text-slate-300">
                        <span>Month:</span>
                        <span className="text-slate-900 dark:text-white">{collectModalMonth.monthName}</span>
                      </div>
                      <div className="flex justify-between font-black text-[#0f766e] text-sm pt-1 border-t border-slate-200 dark:border-slate-700">
                        <span>Payable Amount:</span>
                        <span>₹{(parseFloat(collectAmount) || collectModalMonth.pendingAmount).toLocaleString('en-IN')}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleConfirmSingleCollection}
                      className="w-full py-3.5 rounded-2xl bg-[#0f766e] hover:bg-teal-700 text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-[0.99] cursor-pointer"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      <span>Pay ₹{(parseFloat(collectAmount) || collectModalMonth.pendingAmount).toLocaleString('en-IN')} Instantly</span>
                    </button>
                  </div>
                )}

              </div>

            </div>
          </div>
        )
      })()}

      {/* ========================================================================= */}
      {/* ── MODAL 2: MULTI-MONTH CONSOLIDATED COLLECTION MODAL ── */}
      {/* ========================================================================= */}
      {multiCollectModalOpen && selectedStudent && (() => {
        const activeBank = availableBanks.find(b => b.id === selectedDirectBankId) || availableBanks[0] || {
          id: 'bank-default',
          bankName: onlineManualInfo?.bankName || 'State Bank of India',
          accountNo: onlineManualInfo?.accountNumber || '0341101990',
          ifscCode: onlineManualInfo?.ifscCode || 'SBIN0001234',
          accountHolderName: onlineManualInfo?.accountHolder || 'Cosmopolitan Inter College',
          upiId: onlineManualInfo?.upiId || 'academysetu@okbic',
          qrImageUrl: onlineManualInfo?.qrCodeUrl || ''
        }

        const totalMultiSum = selectedMonthIds.reduce((sum, id) => {
          const val = multiCollectAmounts[id]
          if (val !== undefined) return sum + val
          const m = monthlyRecords.find(x => x.id === id)
          return sum + (m?.pendingAmount || 0)
        }, 0)

        const totalOriginalDue = selectedMonthIds.reduce((sum, id) => {
          const m = monthlyRecords.find(x => x.id === id)
          return sum + (m?.pendingAmount || 0)
        }, 0)

        const isCustomMulti = totalMultiSum !== totalOriginalDue

        const multiUpiUri = `upi://pay?pa=${encodeURIComponent(activeBank.upiId || 'academysetu@okbic')}&pn=${encodeURIComponent(activeBank.accountHolderName || 'Desklyn Education Academy')}&am=${encodeURIComponent(String(totalMultiSum))}&cu=INR&tn=${encodeURIComponent(`Consolidated fee for ${selectedMonthIds.length} months`)}`
        const multiQrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(multiUpiUri)}`

        const handleMultiStepBack = () => {
          if (multiCollectStep === 'SELECT') setMultiCollectModalOpen(false)
          else if (multiCollectStep === 'SUMMARY') setMultiCollectStep('SELECT')
          else if (multiCollectStep === 'ONLINE_MANUAL') setMultiCollectStep('SUMMARY')
          else if (multiCollectStep === 'CASH_COUNTER') setMultiCollectStep('SUMMARY')
        }

        const multiStepTitle =
          multiCollectStep === 'SELECT' ? 'Pay Consolidated Fee' :
          multiCollectStep === 'SUMMARY' ? 'Fee Payment Summary' :
          multiCollectStep === 'ONLINE_MANUAL' ? 'Online Manual Pay' :
          'Cash Payment (Counter Desk)'

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
            <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-md shadow-2xl border border-slate-200 dark:border-slate-800 max-h-[92vh] flex flex-col overflow-hidden text-slate-800 dark:text-slate-100 font-sans">
              
              {/* TOP APP BAR (TEAL - MATCHING SINGLE MONTH MODAL) */}
              <div className="px-4 py-3.5 bg-[#0f766e] text-white flex items-center justify-between shrink-0 shadow-xs">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleMultiStepBack}
                    className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center cursor-pointer transition-colors"
                    title="Back"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <h3 className="text-base font-black tracking-wide">
                    {multiStepTitle}
                  </h3>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setMultiCollectModalOpen(false)}
                    className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer transition-colors"
                    title="Close"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* SCROLLABLE BODY */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar bg-slate-50/50 dark:bg-slate-950/40">
                {/* STEP 1: SELECT & CONSOLIDATED MONTHS */}
                {multiCollectStep === 'SELECT' && (
                  <>
                    {/* Student Profile Card */}
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-xs flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-teal-100 dark:bg-teal-900/60 text-[#0f766e] dark:text-teal-300 flex items-center justify-center font-black text-sm shrink-0">
                        <User className="w-6 h-6 text-teal-700 dark:text-teal-300" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between">
                          <h4 className="text-sm font-black text-slate-900 dark:text-white truncate">
                            {selectedStudent.name}
                          </h4>
                          <span className="px-2 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950 text-[#0f766e] dark:text-teal-300 text-[10px] font-black border border-teal-200 dark:border-teal-800 shrink-0">
                            {selectedStudent.class.startsWith('Class') ? selectedStudent.class : `Class ${selectedStudent.class}`}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 font-semibold mt-0.5">
                          Roll: {selectedStudent.rollNo || selectedStudent.roll} &bull; Reg: {selectedStudent.regNo || selectedStudent.scholarNumber || 'ADM-2026-001'}
                        </p>
                      </div>
                    </div>

                    {/* Header Summary Chips Card */}
                    <div className="bg-[#0f766e] text-white rounded-2xl p-3 shadow-xs">
                      <div className="grid grid-cols-3 divide-x divide-teal-600/50 text-center">
                        <div className="px-1">
                          <span className="text-[10px] text-teal-200/80 block font-medium">Selected</span>
                          <strong className="text-xs font-black block mt-0.5">{selectedMonthIds.length} Months</strong>
                        </div>
                        <div className="px-1">
                          <span className="text-[10px] text-teal-200/80 block font-medium">Total Dues</span>
                          <strong className="text-xs font-black block mt-0.5">
                            ₹{totalOriginalDue.toLocaleString('en-IN')}
                          </strong>
                        </div>
                        <div className="px-1">
                          <span className="text-[10px] text-teal-200/80 block font-medium">Total Heads</span>
                          <strong className="text-xs font-black block mt-0.5">
                            {selectedMonthIds.reduce((sum, id) => sum + (monthlyRecords.find(x => x.id === id)?.heads?.length || 0), 0)} Items
                          </strong>
                        </div>
                      </div>
                    </div>

                    {/* Months Fee Structure */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between px-1">
                        <h5 className="text-sm font-black text-slate-900 dark:text-white">
                          Selected Monthly Fees
                        </h5>
                        <span className="px-2 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/60 text-[#0f766e] dark:text-teal-300 text-[10px] font-black border border-teal-200 dark:border-teal-800">
                          {selectedMonthIds.length} Months
                        </span>
                      </div>

                      {/* Month Cards */}
                      <div className="space-y-2.5">
                        {selectedMonthIds.map(id => {
                          const m = monthlyRecords.find(x => x.id === id)
                          if (!m) return null
                          const currentVal = multiCollectAmounts[id] ?? m.pendingAmount
                          const isExpanded = !!expandedMonthIds[id]

                          return (
                            <div
                              key={id}
                              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 shadow-xs space-y-2.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 flex items-center justify-center text-[#0f766e] shrink-0">
                                    <Calendar className="w-5 h-5" />
                                  </div>
                                  <div className="min-w-0">
                                    <h6 className="text-sm font-black text-slate-900 dark:text-white truncate">
                                      {m.monthName}
                                    </h6>
                                    <span className="text-[11px] text-rose-500 font-bold flex items-center gap-1 mt-0.5">
                                      <Clock className="w-3 h-3" /> Due: ₹{m.pendingAmount.toLocaleString('en-IN')}
                                    </span>
                                  </div>
                                </div>

                                <div className="text-right flex flex-col items-end gap-1 shrink-0">
                                  <div className="flex items-center gap-1">
                                    <span className="text-xs font-bold text-slate-400">₹</span>
                                    <input
                                      type="number"
                                      min="0"
                                      max={m.pendingAmount}
                                      value={currentVal}
                                      onChange={e => {
                                        const val = parseFloat(e.target.value) || 0
                                        setMultiCollectAmounts(prev => ({ ...prev, [id]: val }))
                                      }}
                                      className="w-24 px-2 py-1.5 rounded-xl border border-teal-500/80 bg-slate-50 dark:bg-slate-800 text-xs font-black text-slate-900 dark:text-white text-right outline-none focus:ring-1 focus:ring-[#0f766e]"
                                    />
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => setExpandedMonthIds(prev => ({ ...prev, [id]: !prev[id] }))}
                                    className="text-[11px] font-black text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                                  >
                                    {isExpanded ? 'Hide ∧' : 'Show ∨'}
                                  </button>
                                </div>
                              </div>

                              <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800">
                                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                                  {m.monthName} Fees
                                </span>
                                <span className="px-2 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950 text-[#0f766e] dark:text-teal-300 text-[10px] font-black">
                                  {m.heads?.length || 0} items
                                </span>
                              </div>

                              {/* FEE HEADS BREAKDOWN */}
                              {isExpanded && m.heads && m.heads.length > 0 && (
                                <div className="space-y-1.5 pt-2 border-t border-dashed border-slate-200 dark:border-slate-800 animate-in fade-in duration-150">
                                  <span className="text-[10px] uppercase font-black tracking-wider text-slate-400 block">
                                    FEE BREAKDOWN
                                  </span>
                                  <div className="space-y-1.5">
                                    {m.heads.map((h, i) => (
                                      <div
                                        key={i}
                                        className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-2.5 flex items-center justify-between border border-slate-100 dark:border-slate-800"
                                      >
                                        <div className="flex items-center gap-2.5">
                                          <div className="w-8 h-8 rounded-lg bg-teal-100/60 dark:bg-teal-950/60 flex items-center justify-center shrink-0">
                                            {renderHeadIcon(h.headName)}
                                          </div>
                                          <div>
                                            <span className="text-xs font-black text-slate-800 dark:text-slate-200 block">
                                              {h.headName}
                                            </span>
                                            {h.discount > 0 && (
                                              <span className="text-[10px] text-emerald-600 font-bold">
                                                Discount: -₹{h.discount}
                                              </span>
                                            )}
                                          </div>
                                        </div>
                                        <span className="text-xs font-black text-rose-600 dark:text-rose-400">
                                          ₹{h.net.toLocaleString('en-IN')}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    </div>

                    {/* Sticky Bottom Floating Bar */}
                    <div className="sticky bottom-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md pt-3 pb-1 border-t border-slate-100 dark:border-slate-800 space-y-2">
                      {/* Quick Reset Button if custom */}
                      {isCustomMulti && (
                        <div className="flex justify-end px-1">
                          <button
                            type="button"
                            onClick={() => {
                              const amounts: Record<string, number> = {}
                              selectedMonthIds.forEach(id => {
                                const found = monthlyRecords.find(m => m.id === id)
                                if (found) amounts[id] = found.pendingAmount > 0 ? found.pendingAmount : found.netFee
                              })
                              setMultiCollectAmounts(amounts)
                            }}
                            className="text-[10px] font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
                          >
                            Reset to Full Dues (₹{totalOriginalDue.toLocaleString('en-IN')})
                          </button>
                        </div>
                      )}

                      <div className="text-center pt-0.5">
                        <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                          Total Payable ({selectedMonthIds.length} Months)
                        </span>
                        <span className="text-sm font-bold text-slate-900 dark:text-white">
                          ₹{totalMultiSum.toLocaleString('en-IN')}
                        </span>
                      </div>

                      <button
                        type="button"
                        disabled={totalMultiSum <= 0}
                        onClick={() => setMultiCollectStep('SUMMARY')}
                        className="w-full py-3 rounded-2xl bg-[#0f766e] hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-[0.99] cursor-pointer"
                      >
                        <span>Proceed To Pay</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </>
                )}

                {/* STEP 2: FEE PAYMENT SUMMARY */}
                {multiCollectStep === 'SUMMARY' && (
                  <div className="space-y-3.5">
                    {/* Hero Card */}
                    <div className="bg-gradient-to-br from-[#0f766e] via-[#0d6b63] to-[#084d47] text-white rounded-3xl p-5 shadow-lg relative overflow-hidden">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] uppercase tracking-wider text-teal-100 font-black">
                          TOTAL PAYABLE AMOUNT
                        </span>
                        <span className="px-2.5 py-1 rounded-full bg-teal-950/50 border border-teal-500/40 text-teal-100 text-[10px] font-bold">
                          {selectedStudent.name} &bull; {selectedStudent.class.startsWith('Class') ? selectedStudent.class : `Class ${selectedStudent.class}`}
                        </span>
                      </div>

                      <div className="text-2xl font-black mt-1.5 tracking-tight">
                        ₹ {totalMultiSum.toLocaleString('en-IN')}
                      </div>

                      <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-950/40 border border-teal-500/30 text-[11px] font-bold text-teal-100">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        <span>
                          Consolidated collection for {selectedMonthIds.length} months
                        </span>
                      </div>
                    </div>

                    {/* Fee Breakdown Card (Collapsible Accordion, Default Hidden) */}
                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
                      <button
                        type="button"
                        onClick={() => setMultiSummaryBreakdownOpen(!multiSummaryBreakdownOpen)}
                        className="w-full px-4 py-3 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer text-left"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-lg bg-teal-50 dark:bg-teal-950 flex items-center justify-center text-[#0f766e] shrink-0">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div>
                            <span className="text-xs font-black text-slate-800 dark:text-slate-100">
                              Month-wise Fee Breakdown
                            </span>
                            <span className="ml-2 px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 text-[10px] font-bold">
                              {selectedMonthIds.length} months
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 text-xs font-bold text-teal-600 dark:text-teal-400">
                          <span>{multiSummaryBreakdownOpen ? 'Hide' : 'View'}</span>
                          {multiSummaryBreakdownOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </div>
                      </button>

                      {multiSummaryBreakdownOpen && (
                        <div className="p-3 pt-0 space-y-2 border-t border-slate-100 dark:border-slate-800 animate-in fade-in duration-150">
                          {selectedMonthIds.map(id => {
                            const m = monthlyRecords.find(x => x.id === id)
                            if (!m) return null
                            const amt = multiCollectAmounts[id] ?? m.pendingAmount
                            return (
                              <div
                                key={id}
                                className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-2.5 border border-slate-100 dark:border-slate-800 space-y-2"
                              >
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2.5">
                                    <div className="w-8 h-8 rounded-lg bg-teal-100/60 dark:bg-teal-950/60 flex items-center justify-center shrink-0">
                                      <Calendar className="w-4 h-4 text-[#0f766e]" />
                                    </div>
                                    <div>
                                      <span className="text-xs font-black text-slate-800 dark:text-slate-100 block">
                                        {m.monthName}
                                      </span>
                                      <span className="text-[10px] text-slate-400 font-medium">
                                        Original Due: ₹{m.pendingAmount.toLocaleString('en-IN')}
                                      </span>
                                    </div>
                                  </div>
                                  <span className="text-xs font-black text-rose-600 dark:text-rose-400">
                                    ₹{amt.toLocaleString('en-IN')}
                                  </span>
                                </div>
                                {m.heads && m.heads.length > 0 && (
                                  <div className="space-y-1 pt-1.5 border-t border-slate-200/60 dark:border-slate-700/60">
                                    {m.heads.map((h, i) => (
                                      <div key={i} className="flex justify-between text-[11px] text-slate-600 dark:text-slate-400">
                                        <span>{h.headName}</span>
                                        <span className="font-bold">₹{h.net.toLocaleString('en-IN')}</span>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>

                    {/* Choose Payment Method */}
                    <div className="space-y-2">
                      <span className="text-[10px] uppercase font-black tracking-wider text-slate-400 px-1 block">
                        Select Payment Method
                      </span>

                      {/* Option 1: Online Payment (QR / UPI / Bank) */}
                      <button
                        type="button"
                        onClick={() => {
                          setMultiCollectMethod('UPI')
                          setMultiCollectStep('ONLINE_MANUAL')
                        }}
                        className="w-full p-3.5 rounded-2xl bg-white dark:bg-slate-900 border-2 border-[#0f766e] hover:bg-teal-50/40 dark:hover:bg-teal-950/30 flex items-center justify-between shadow-xs transition-all active:scale-[0.99] cursor-pointer group"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-teal-100 dark:bg-teal-900/60 text-[#0f766e] dark:text-teal-300 flex items-center justify-center shrink-0">
                            <QrCode className="w-5 h-5" />
                          </div>
                          <div className="text-left">
                            <h6 className="text-sm font-black text-slate-900 dark:text-white group-hover:text-teal-700 dark:group-hover:text-teal-300">
                              Online Payment (QR / UPI / Bank)
                            </h6>
                            <p className="text-[11px] text-slate-400 font-medium">
                              Instant scan &amp; pay via any UPI app or bank transfer
                            </p>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#0f766e] group-hover:translate-x-1 transition-transform shrink-0" />
                      </button>

                      {/* Option 2: Cash Payment (Counter Desk) */}
                      <button
                        type="button"
                        onClick={() => {
                          setMultiCollectMethod('Cash')
                          setMultiCollectStep('CASH_COUNTER')
                        }}
                        className="w-full p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-400 hover:bg-amber-50/30 dark:hover:bg-amber-950/20 flex items-center justify-between shadow-xs transition-all active:scale-[0.99] cursor-pointer group"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                            <Coins className="w-5 h-5" />
                          </div>
                          <div className="text-left">
                            <h6 className="text-sm font-black text-slate-900 dark:text-white group-hover:text-amber-700 dark:group-hover:text-amber-300">
                              Cash Payment (Counter Desk)
                            </h6>
                            <p className="text-[11px] text-slate-400 font-medium">
                              Collect cash at counter and generate receipt
                            </p>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-amber-600 group-hover:translate-x-1 transition-transform shrink-0" />
                      </button>
                    </div>

                    {/* Trust badge */}
                    <div className="pt-1 text-center flex items-center justify-center gap-1.5 text-[11px] font-bold text-slate-400">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <span>100% Safe &amp; Secure Payment</span>
                    </div>
                  </div>
                )}

                {/* STEP 3: ONLINE MANUAL PAY */}
                {multiCollectStep === 'ONLINE_MANUAL' && (
                  <>
                    {/* Top Wallet Card */}
                    <div className="bg-teal-50/80 dark:bg-teal-950/40 border border-teal-200/80 dark:border-teal-800/60 rounded-2xl p-4 flex items-center gap-3.5 shadow-xs">
                      <div className="w-12 h-12 rounded-xl bg-teal-100 dark:bg-teal-900/60 flex items-center justify-center text-[#0f766e] dark:text-teal-300 shrink-0">
                        <Wallet className="w-6 h-6" />
                      </div>
                      <div>
                        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                          Total Consolidated Amount
                        </span>
                        <div className="text-2xl font-black text-[#0f766e] dark:text-teal-300">
                          ₹{totalMultiSum.toLocaleString('en-IN')}
                        </div>
                      </div>
                    </div>

                    {/* Bank Name Selector */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-black text-slate-700 dark:text-slate-200 block px-1">
                        Bank Name
                      </label>
                      <div className="relative">
                        <Landmark className="w-4 h-4 text-teal-600 absolute left-3.5 top-3 pointer-events-none" />
                        <select
                          value={selectedDirectBankId || activeBank.id}
                          onChange={e => setSelectedDirectBankId(e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-bold text-slate-800 dark:text-slate-100 outline-none focus:border-teal-500 cursor-pointer shadow-xs"
                        >
                          {availableBanks.length > 0 ? (
                            availableBanks.map(b => (
                              <option key={b.id} value={b.id}>
                                {b.bankName} - A/C: {b.accountNo}
                              </option>
                            ))
                          ) : (
                            <>
                              <option value="bank-1">State Bank of India - A/C: 0341101990</option>
                              <option value="bank-2">HDFC Bank Ltd - A/C: 50100492817263</option>
                              <option value="bank-3">ICICI Bank Ltd - A/C: 104928172635</option>
                              <option value="bank-4">Punjab National Bank - A/C: 0928000100281</option>
                            </>
                          )}
                        </select>
                      </div>
                    </div>

                    {/* 3 Channel Tabs */}
                    <div className="grid grid-cols-3 gap-2 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-2xl">
                      {(['QR', 'BANK', 'UPI'] as const).map(tab => (
                        <button
                          key={tab}
                          type="button"
                          onClick={() => setMultiManualTab(tab)}
                          className={`py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                            multiManualTab === tab
                              ? 'bg-[#0f766e] text-white shadow-xs'
                              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                          }`}
                        >
                          {tab === 'QR' ? 'QR CODE' : tab === 'BANK' ? 'BANK ACCOUNT' : 'UPI'}
                        </button>
                      ))}
                    </div>

                    {/* Tab 1: QR CODE */}
                    {multiManualTab === 'QR' && (
                      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 text-center space-y-3.5 shadow-xs animate-in fade-in duration-150">
                        <h6 className="text-sm font-black text-slate-900 dark:text-white">
                          Scan &amp; Pay QR Code
                        </h6>
                        <div className="w-56 h-56 mx-auto bg-white p-3 rounded-2xl border-2 border-slate-100 dark:border-slate-800 shadow-md flex items-center justify-center">
                          <img
                            src={multiQrCodeUrl}
                            alt="UPI QR Code"
                            className="w-full h-full object-contain"
                            onError={e => { e.currentTarget.style.display = 'none' }}
                          />
                        </div>
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                          Scan using GPay, PhonePe, Paytm or any UPI App
                        </p>
                        <div className="flex items-center justify-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleCopyFieldValue(activeBank.upiId || 'academysetu@okbic', 'UPI ID')}
                            className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                          >
                            <Copy className="w-3.5 h-3.5 text-teal-600" />
                            <span>UPI: {activeBank.upiId || 'academysetu@okbic'}</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Tab 2: BANK ACCOUNT */}
                    {multiManualTab === 'BANK' && (
                      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3.5 shadow-xs animate-in fade-in duration-150">
                        <h6 className="text-sm font-black text-slate-900 dark:text-white">
                          Bank Account Details
                        </h6>
                        <div className="grid grid-cols-2 gap-2.5">
                          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                            <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                              Account No.
                            </span>
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-black font-mono text-slate-800 dark:text-slate-100">
                                {activeBank.accountNo || '0341101990'}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleCopyFieldValue(activeBank.accountNo || '0341101990', 'Account No')}
                                className="text-teal-600 hover:text-teal-700 p-1 cursor-pointer"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                            <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                              IFSC Code
                            </span>
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-black font-mono text-slate-800 dark:text-slate-100">
                                {activeBank.ifscCode || 'SBIN0001234'}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleCopyFieldValue(activeBank.ifscCode || 'SBIN0001234', 'IFSC')}
                                className="text-teal-600 hover:text-teal-700 p-1 cursor-pointer"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-2">
                          <div className="flex justify-between text-xs">
                            <span className="text-slate-400 font-bold">Bank Name</span>
                            <span className="font-black text-slate-800 dark:text-slate-100">{activeBank.bankName}</span>
                          </div>
                          <div className="flex justify-between text-xs">
                            <span className="text-slate-400 font-bold">A/C Holder</span>
                            <span className="font-black text-slate-800 dark:text-slate-100">{activeBank.accountHolderName}</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Tab 3: UPI */}
                    {multiManualTab === 'UPI' && (
                      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3.5 shadow-xs animate-in fade-in duration-150 text-center">
                        <h6 className="text-sm font-black text-slate-900 dark:text-white">
                          Direct UPI Transfer
                        </h6>
                        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                          <span className="text-xs font-mono font-bold text-slate-800 dark:text-slate-100">
                            {activeBank.upiId || 'academysetu@okbic'}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyFieldValue(activeBank.upiId || 'academysetu@okbic', 'UPI ID')}
                            className="px-3 py-1 rounded-lg bg-[#0f766e] text-white text-xs font-bold cursor-pointer hover:bg-teal-700"
                          >
                            Copy
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Transaction Ref & Remarks */}
                    <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 shadow-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] uppercase font-black tracking-wider text-slate-400">
                          Transaction Reference &amp; Remarks
                        </span>
                        <span className="text-rose-500 font-bold text-[10px]">* UTR Required</span>
                      </div>
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={multiCollectTxnId}
                          onChange={e => setMultiCollectTxnId(e.target.value)}
                          placeholder="Transaction ID / UTR / Ref No."
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100 outline-none focus:border-teal-500"
                        />
                        <input
                          type="text"
                          value={multiCollectRemarks}
                          onChange={e => setMultiCollectRemarks(e.target.value)}
                          placeholder="Remarks (e.g. Paid online by guardian)"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100 outline-none focus:border-teal-500"
                        />
                      </div>
                    </div>

                    {/* Multiple Attachments */}
                    <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 shadow-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] uppercase font-black tracking-wider text-slate-400 flex items-center gap-1.5">
                          Payment Screenshot / Receipt
                          <span className="text-rose-500 font-bold text-[10px]">* Required</span>
                        </span>
                        <span className="text-[10px] text-teal-700 dark:text-teal-300 font-bold bg-teal-50 dark:bg-teal-950/40 px-2 py-0.5 rounded-md border border-teal-200">
                          Multiple files
                        </span>
                      </div>
                      <div>
                        <input
                          ref={multiFileInputRef}
                          type="file"
                          multiple
                          onChange={handleMultiFileUpload}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => multiFileInputRef.current?.click()}
                          className="w-full py-2.5 px-3 rounded-xl border border-dashed border-teal-300 dark:border-teal-700 bg-teal-50/50 dark:bg-teal-950/30 hover:bg-teal-100/60 text-[#0f766e] dark:text-teal-300 font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                        >
                          <Upload className="w-4 h-4" />
                          <span>Choose Payment Slip / Screenshot</span>
                        </button>
                      </div>
                      {multiCollectAttachments.length > 0 && (
                        <div className="space-y-1.5 pt-1">
                          {multiCollectAttachments.map(att => (
                            <div
                              key={att.id}
                              className="flex items-center justify-between p-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <Paperclip className="w-3.5 h-3.5 text-[#0f766e] shrink-0" />
                                <span className="font-bold text-slate-800 dark:text-slate-100 truncate">
                                  {att.name}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleRemoveMultiAttachment(att.id)}
                                className="text-slate-400 hover:text-rose-500 cursor-pointer p-1 shrink-0"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Submit Online Payment */}
                    <button
                      type="button"
                      onClick={handleConfirmMultiCollection}
                      className="w-full py-3.5 rounded-2xl bg-[#0f766e] hover:bg-teal-700 text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-[0.99] cursor-pointer"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      <span>Submit Consolidated Payment Request</span>
                    </button>
                  </>
                )}

                {/* STEP 4: CASH COUNTER DESK */}
                {multiCollectStep === 'CASH_COUNTER' && (
                  <>
                    <div className="bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 rounded-2xl p-4 flex items-center gap-3.5 shadow-xs">
                      <div className="w-12 h-12 rounded-xl bg-amber-100 dark:bg-amber-900/60 flex items-center justify-center text-amber-700 dark:text-amber-300 shrink-0">
                        <Coins className="w-6 h-6" />
                      </div>
                      <div>
                        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
                          Cash In Hand / Counter Desk
                        </span>
                        <div className="text-2xl font-black text-amber-700 dark:text-amber-300">
                          ₹{totalMultiSum.toLocaleString('en-IN')}
                        </div>
                      </div>
                    </div>

                    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3.5 shadow-xs">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-black text-slate-800 dark:text-slate-200">
                          Select Counter Cash Receiver *
                        </label>
                        <span className="text-[10px] font-bold text-amber-700 bg-amber-100 dark:bg-amber-950/60 px-2 py-0.5 rounded-full border border-amber-200">
                          Routes to Verifier
                        </span>
                      </div>

                      <select
                        value={selectedReceiverName}
                        onChange={e => setSelectedReceiverName(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100 outline-none focus:border-amber-500 cursor-pointer shadow-xs"
                      >
                        {activeReceivers.length > 0 ? (
                          activeReceivers.map(r => (
                            <option key={r.id} value={r.receiverName}>
                              {r.receiverName} ({r.receiverRole})
                            </option>
                          ))
                        ) : (
                          <option value="">No Cash Receivers Configured</option>
                        )}
                      </select>

                      <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[11px] font-semibold text-amber-900 dark:text-amber-200 flex items-start gap-2">
                        <Coins className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <span>
                          Cash collection will be recorded under <strong>{selectedReceiverName || 'Counter Cashier'}</strong> at the counter desk.
                        </span>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-600 dark:text-slate-400 block">
                          Cash Amount Received (₹)
                        </label>
                        <input
                          type="number"
                          value={totalMultiSum}
                          disabled
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100 outline-none cursor-not-allowed"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-600 dark:text-slate-400 block">
                          Payment Remarks
                        </label>
                        <input
                          type="text"
                          value={multiCollectRemarks}
                          onChange={e => setMultiCollectRemarks(e.target.value)}
                          placeholder="e.g. Consolidated counter cash paid by guardian"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100 outline-none"
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleConfirmMultiCollection}
                      className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-[0.99] cursor-pointer"
                    >
                      <Coins className="w-4 h-4" />
                      <span>Submit Cash Collection</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )
      })()}

      {/* ========================================================================= */}
      {/* ── MODAL: VIEW ATTACHMENTS & TRANSACTION PROOF DETAILS ── */}
      {/* ========================================================================= */}
      {viewingAttachmentRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-800 rounded-3xl w-full max-w-lg shadow-2xl border border-slate-200 dark:border-slate-700 max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-slate-50/70 dark:bg-slate-900/60 shrink-0">
              <div className="space-y-0.5">
                <span className="text-[11px] font-bold text-slate-400">
                  {selectedStudent?.name} &bull; {viewingAttachmentRecord.monthName}
                </span>
                <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Paperclip className="w-4 h-4 text-[#0f766e]" />
                  <span>Payment Slips &amp; Attachments ({viewingAttachmentRecord.attachments?.length || 0})</span>
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setViewingAttachmentRecord(null)}
                className="w-8 h-8 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 text-xs space-y-1.5">
                <div className="flex justify-between text-slate-500 font-semibold">
                  <span>Transaction ID:</span>
                  <span className="font-black text-slate-800 dark:text-slate-100">{viewingAttachmentRecord.transactionId || 'N/A'}</span>
                </div>
                <div className="flex justify-between text-slate-500 font-semibold">
                  <span>Payment Method:</span>
                  <span className="font-bold text-teal-700 dark:text-teal-300">{viewingAttachmentRecord.paymentMethod || 'Manual'}</span>
                </div>
                <div className="flex justify-between text-slate-500 font-semibold">
                  <span>Status:</span>
                  <span className="font-black uppercase text-amber-600">{viewingAttachmentRecord.status}</span>
                </div>
                {viewingAttachmentRecord.remarks && (
                  <div className="flex justify-between text-slate-500 font-semibold pt-1 border-t border-slate-200 dark:border-slate-700">
                    <span>Remark:</span>
                    <span className="font-medium text-slate-700 dark:text-slate-300 text-right">{viewingAttachmentRecord.remarks}</span>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <span className="text-xs font-black text-slate-700 dark:text-slate-200 block">
                  Uploaded Payment Proofs:
                </span>
                {(!viewingAttachmentRecord.attachments || viewingAttachmentRecord.attachments.length === 0) ? (
                  <div className="py-8 text-center text-slate-400 text-xs font-bold border border-dashed rounded-xl">
                    No files attached for this record.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {viewingAttachmentRecord.attachments.map(att => (
                      <div
                        key={att.id}
                        className="flex items-center justify-between p-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:shadow-xs transition-shadow"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/40 text-[#0f766e] flex items-center justify-center shrink-0">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div className="truncate">
                            <span className="font-black text-xs text-slate-800 dark:text-slate-100 truncate block">
                              {att.name}
                            </span>
                            <span className="text-[10px] text-slate-400 font-medium">
                              {att.size} &bull; Uploaded {att.uploadedAt}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => toast.info(`Viewing ${att.name}`)}
                          className="px-3 py-1.5 rounded-xl bg-teal-50 text-[#0f766e] hover:bg-teal-100 font-black text-xs cursor-pointer shrink-0 transition-colors"
                        >
                          View File
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="px-6 py-3 border-t border-slate-100 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 flex justify-end">
              <button
                type="button"
                onClick={() => setViewingAttachmentRecord(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 text-slate-700 dark:text-slate-200 font-bold text-xs cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ── MODAL 3: TRANSACTION HISTORY MODAL ── */}
      {/* ========================================================================= */}
      {historyStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-800 rounded-3xl w-full max-w-3xl shadow-2xl border border-slate-200 dark:border-slate-700 max-h-[86vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-slate-50/70 dark:bg-slate-900/60 shrink-0">
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-[#0f766e]" />
                  <span>Fee Transaction History &mdash; {historyStudent.name}</span>
                </h3>
                <span className="text-[11px] text-slate-400 font-semibold">
                  Class: {historyStudent.class} &bull; Section: {historyStudent.section} &bull; ADM: {historyStudent.admissionNo || 'N/A'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setHistoryStudent(null)}
                className="w-8 h-8 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto">
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 dark:bg-slate-900 font-black text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="px-3 py-3">Receipt No</th>
                      <th className="px-3 py-3">Month / Period</th>
                      <th className="px-3 py-3">Payment Date</th>
                      <th className="px-3 py-3">Method</th>
                      <th className="px-3 py-3 text-right">Amount Paid</th>
                      <th className="px-3 py-3 text-center">Receipt</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthlyRecords.filter(m => m.paidAmount > 0).length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-400 font-bold">
                          No transactions recorded yet for this student.
                        </td>
                      </tr>
                    ) : (
                      monthlyRecords.filter(m => m.paidAmount > 0).map(m => (
                        <tr key={m.id} className="border-b border-slate-100 dark:border-slate-700/60">
                          <td className="px-3 py-3 font-mono font-bold text-teal-700 dark:text-teal-300">
                            {m.receiptNo || 'REC-SETTLED'}
                          </td>
                          <td className="px-3 py-3 font-bold text-slate-800 dark:text-slate-100">
                            {m.monthName}
                          </td>
                          <td className="px-3 py-3 text-slate-500">
                            {m.paymentDate || '2026-11-15'}
                          </td>
                          <td className="px-3 py-3">
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                              {m.paymentMethod || 'Cash'}
                            </span>
                          </td>
                          <td className="px-3 py-3 text-right font-black text-emerald-600">
                            ₹{m.paidAmount.toLocaleString('en-IN')}/-
                          </td>
                          <td className="px-3 py-3 text-center">
                            <button
                              type="button"
                              onClick={() => {
                                setReceiptRecord({
                                  ...historyStudent,
                                  total: fmtAmt(m.grossFee),
                                  paid: fmtAmt(m.paidAmount),
                                  pending: fmtAmt(m.pendingAmount),
                                  status: m.status,
                                  receiptNo: m.receiptNo,
                                  paymentDate: m.paymentDate,
                                  paymentMode: m.paymentMethod,
                                  remarks: m.remarks
                                })
                              }}
                              className="px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/40 text-[#0f766e] dark:text-teal-300 border border-teal-200 font-bold text-[10px] hover:bg-teal-100 cursor-pointer"
                            >
                              Print
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="px-6 py-3.5 border-t border-slate-100 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 flex justify-end">
              <button
                type="button"
                onClick={() => setHistoryStudent(null)}
                className="px-4 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ── MODAL 4: ITEM HEAD BREAKDOWN POPUP ── */}
      {/* ========================================================================= */}
      {breakdownRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-800 rounded-3xl w-full max-w-md shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-slate-50/70 dark:bg-slate-900/60">
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Coins className="w-4 h-4 text-[#0f766e]" />
                  <span>Itemized Fee Heads &mdash; {breakdownRecord.monthName}</span>
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setBreakdownRecord(null)}
                className="w-7 h-7 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="p-5 space-y-3">
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden text-xs">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 dark:bg-slate-900 font-black text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="px-3 py-2">Head Name</th>
                      <th className="px-3 py-2 text-right">Gross</th>
                      <th className="px-3 py-2 text-right">Discount</th>
                      <th className="px-3 py-2 text-right">Net</th>
                    </tr>
                  </thead>
                  <tbody>
                    {breakdownRecord.heads.map((h, i) => (
                      <tr key={i} className="border-b border-slate-100 dark:border-slate-700/60">
                        <td className="px-3 py-2 font-bold text-slate-700 dark:text-slate-200">
                          {h.headName}
                        </td>
                        <td className="px-3 py-2 text-right text-slate-500">
                          ₹{h.gross.toLocaleString('en-IN')}
                        </td>
                        <td className="px-3 py-2 text-right text-emerald-600">
                          {h.discount > 0 ? `-₹${h.discount.toLocaleString('en-IN')}` : '₹0'}
                        </td>
                        <td className="px-3 py-2 text-right font-black text-slate-900 dark:text-white">
                          ₹{h.net.toLocaleString('en-IN')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-slate-50 dark:bg-slate-900/60 font-black border-t border-slate-200 dark:border-slate-700">
                    <tr>
                      <td className="px-3 py-2">Month Total</td>
                      <td className="px-3 py-2 text-right">₹{breakdownRecord.grossFee.toLocaleString('en-IN')}</td>
                      <td className="px-3 py-2 text-right text-emerald-600">-₹{breakdownRecord.discount.toLocaleString('en-IN')}</td>
                      <td className="px-3 py-2 text-right text-[#0f766e]">₹{breakdownRecord.netFee.toLocaleString('en-IN')}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Attachments Section in Breakdown */}
              {breakdownRecord.attachments && breakdownRecord.attachments.length > 0 && (
                <div className="pt-2 border-t border-slate-100 dark:border-slate-700 space-y-2">
                  <span className="text-[11px] font-black uppercase text-slate-400 block">
                    Attached Payment Slips &amp; Proofs ({breakdownRecord.attachments.length})
                  </span>
                  <div className="space-y-1.5">
                    {breakdownRecord.attachments.map(att => (
                      <div key={att.id} className="flex items-center justify-between p-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs">
                        <span className="font-bold text-slate-700 dark:text-slate-200 truncate flex items-center gap-1.5">
                          <Paperclip className="w-3.5 h-3.5 text-[#0f766e]" />
                          {att.name}
                        </span>
                        <span className="text-[10px] text-slate-400">{att.size} &bull; {att.uploadedAt}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60 flex justify-end">
              <button
                type="button"
                onClick={() => setBreakdownRecord(null)}
                className="px-4 py-1.5 rounded-xl bg-[#0f766e] text-white font-bold text-xs cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ── MODAL 5: OFFICIAL PRINTABLE RECEIPT MODAL ── */}
      {/* ========================================================================= */}
      {receiptRecord && (
        <FeeReceiptModal
          record={receiptRecord}
          onClose={() => setReceiptRecord(null)}
        />
      )}

      {/* BACKWARD COMPATIBLE WIZARD MODAL */}
      {wizardStudent && (
        <FeeCollectionWizardModal
          student={wizardStudent}
          onClose={() => setWizardStudent(null)}
          onPaymentSuccess={() => {
            setWizardStudent(null)
            loadFeeDirectory()
          }}
        />
      )}

    </div>
  )
}

// Suspense-wrapped default export
export default function FeeCollectionPage() {
  return (
    <Suspense fallback={
      <div className="p-8 text-center text-slate-400 font-bold">
        <RefreshCw className="w-6 h-6 animate-spin mx-auto text-[#0f766e] mb-2" />
        <span>Loading fee collection portal...</span>
      </div>
    }>
      <FeeCollectionContent />
    </Suspense>
  )
}

// =========================================================================
// ── ITEMIZED FEE BREAKDOWN & OFFICIAL PRINTABLE RECEIPT MODAL ──
// Uses the active template and branding from Fee Receipt Design
// =========================================================================

function numberToWords(num: number): string {
  if (!num || num <= 0) return 'Zero Rupees Only'
  const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen']
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']
  
  const inWords = (n: number): string => {
    if (n < 20) return a[n]
    if (n < 100) return b[Math.floor(n / 10)] + (n % 10 !== 0 ? ' ' + a[n % 10] : '')
    if (n < 1000) return a[Math.floor(n / 100)] + ' Hundred' + (n % 100 !== 0 ? ' and ' + inWords(n % 100) : '')
    if (n < 100000) return inWords(Math.floor(n / 1000)) + ' Thousand' + (n % 1000 !== 0 ? ' ' + inWords(n % 1000) : '')
    if (n < 10000000) return inWords(Math.floor(n / 100000)) + ' Lakh' + (n % 100000 !== 0 ? ' ' + inWords(n % 100000) : '')
    return inWords(Math.floor(n / 10000000)) + ' Crore' + (n % 10000000 !== 0 ? ' ' + inWords(n % 10000000) : '')
  }
  return inWords(Math.round(num)).trim() + ' Rupees Only'
}

export function FeeReceiptModal({ record, onClose }: { record: StudentFeeItem; onClose: () => void }) {
  const [selectedTemplateId, setSelectedTemplateId] = useState<number>(1)
  const [invoiceConfig, setInvoiceConfig] = useState<any>(null)

  useEffect(() => {
    try {
      const savedConfig = localStorage.getItem('school_fee_invoice_design_config')
      if (savedConfig) {
        const parsed = JSON.parse(savedConfig)
        setInvoiceConfig(parsed)
        if (parsed.templateId) setSelectedTemplateId(parsed.templateId)
      }
      const savedTid = localStorage.getItem('school_fee_invoice_template_id')
      if (savedTid) {
        const tid = parseInt(savedTid, 10)
        if (!isNaN(tid)) setSelectedTemplateId(tid)
      }
    } catch (e) {}
  }, [])

  const cfg = {
    templateId: selectedTemplateId,
    schoolName: invoiceConfig?.schoolName || 'Cosmopolitan International Academy',
    tagline: invoiceConfig?.tagline || 'Excellence in Education & Character Building',
    address: invoiceConfig?.address || 'Knowledge Park, Institutional Enclave, Sector 62, New Delhi - 110001',
    affiliation: invoiceConfig?.affiliation || 'Affiliated to CBSE Board • Affiliation No: 2130892 • School Code: 84920',
    phone: invoiceConfig?.phone || '+91 11 2894 5821 / +91 98765 43210',
    email: invoiceConfig?.email || 'accounts@cosmopolitan.edu.in',
    website: invoiceConfig?.website || 'www.cosmopolitan.edu.in',
    logoUrl: invoiceConfig?.logoUrl || '',
    receiptTitle: invoiceConfig?.receiptTitle || 'STUDENT FEE RECEIPT',
    receiptPrefix: invoiceConfig?.receiptPrefix || 'REC-2026-',
    session: invoiceConfig?.session || '2026-27',
    currency: invoiceConfig?.currency || '₹',
    accentColor: invoiceConfig?.accentColor || '#0f766e',
    watermarkEnabled: invoiceConfig?.watermarkEnabled !== false,
    watermarkText: invoiceConfig?.watermarkText || 'PAID',
    showQrCode: invoiceConfig?.showQrCode !== false,
    showBarcode: invoiceConfig?.showBarcode !== false,
    signatory1: invoiceConfig?.signatory1 || 'Authorized Cashier / Accountant',
    signature1Url: invoiceConfig?.signature1Url || '',
    signatory2: invoiceConfig?.signatory2 || 'Principal / Bursar',
    signature2Url: invoiceConfig?.signature2Url || '',
    stampUrl: invoiceConfig?.stampUrl || '',
    showStamp: invoiceConfig?.showStamp !== false,
    termsAndConditions: invoiceConfig?.termsAndConditions || '1. Fees once paid are non-refundable.\n2. Please preserve this receipt for future administrative reference.\n3. Dishonored cheques/reversals are subject to a ₹500 penalty.',
    footerNote: invoiceConfig?.footerNote || 'This is a computer-generated fee receipt and does not require a physical signature if verified digitally.'
  }

  const parseNum = (val: any): number => {
    if (!val) return 0
    const str = String(val).replace(/[^0-9.]/g, '')
    return parseFloat(str) || 0
  }

  let fullStudent: any = record
  if (typeof window !== 'undefined') {
    const raw = localStorage.getItem('school_students')
    if (raw) {
      try {
        const list = JSON.parse(raw)
        if (Array.isArray(list)) {
          const match = list.find((s: any) =>
            (record.id && String(s.id) === String(record.id)) ||
            (record.admissionNo && String(s.admission_no || s.admissionNo) === String(record.admissionNo)) ||
            (record.name && s.name && s.name.trim().toLowerCase() === record.name.trim().toLowerCase())
          )
          if (match) {
            fullStudent = { ...match, ...record }
          }
        }
      } catch (e) {}
    }
  }

  let resolvedClassFee = parseNum(record.classFee || fullStudent.classFee || fullStudent.class_fee)
  if (resolvedClassFee === 0 && fullStudent.isRteStudent !== 'Yes') {
    try {
      const rawMaster = typeof window !== 'undefined' ? localStorage.getItem('school_class_fees') : null
      if (rawMaster) {
        const list = JSON.parse(rawMaster)
        if (Array.isArray(list) && list.length > 0) {
          const target = (record.class || fullStudent.class || 'Class 1').trim().toLowerCase()
          const found = list.find((c: any) => 
            (c.className && c.className.toLowerCase() === target) ||
            (c.name && c.name.toLowerCase() === target) ||
            (c.className && c.className.toLowerCase() === 'all')
          )
          if (found) {
            resolvedClassFee = parseFloat(found.monthly || found.oneTime || found.amount || '1000') || 1000
          } else if (list[0].monthly || list[0].oneTime) {
            resolvedClassFee = parseFloat(list[0].monthly || list[0].oneTime) || 1000
          }
        }
      }
    } catch (e) {}
    if (resolvedClassFee === 0) resolvedClassFee = 1000
  }

  const calcPromoDiscount = (baseAmount: number, promoCode?: string) => {
    if (!promoCode || baseAmount <= 0) {
      return { discount: 0, tag: '', promoCode: '' }
    }
    const cleanPromo = promoCode.trim().toUpperCase()
    let discount = 0
    let tag = ''

    try {
      const rawDiscounts = typeof window !== 'undefined' ? localStorage.getItem('school_masters_discounts') : null
      if (rawDiscounts) {
        const list = JSON.parse(rawDiscounts)
        if (Array.isArray(list)) {
          const found = list.find((d: any) =>
            (d.promoCode && d.promoCode.trim().toUpperCase() === cleanPromo) ||
            (d.name && d.name.trim().toUpperCase() === cleanPromo) ||
            (d.headName && d.headName.trim().toUpperCase() === cleanPromo)
          )
          if (found) {
            if (found.valueType === 'Percentage' || (!found.valueType && found.percentage && found.percentage !== '0')) {
              const p = parseFloat(found.percentage) || 0
              discount = Math.round((baseAmount * p) / 100)
              tag = `${found.promoCode || promoCode} (${p}% Off - ₹${discount})`
            } else {
              const amt = parseFloat(found.amount) || 0
              discount = Math.min(baseAmount, amt)
              tag = `${found.promoCode || promoCode} (₹${amt} Flat Off)`
            }
            return { discount, tag, promoCode: found.promoCode || promoCode }
          }
        }
      }
    } catch (e) {}

    const numMatch = cleanPromo.match(/\d+/)
    if (numMatch) {
      const val = parseFloat(numMatch[0])
      if (cleanPromo.includes('%') || val <= 100) {
        discount = Math.round((baseAmount * val) / 100)
        tag = `${promoCode} (${val}% Off - ₹${discount})`
      } else {
        discount = Math.min(baseAmount, val)
        tag = `${promoCode} (-₹${discount} Off)`
      }
    }
    return { discount, tag, promoCode }
  }

  interface ReceiptItem {
    name: string
    details: string
    grossAmt: number
    discountAmt: number
    netAmt: number
    promoCode?: string
    promoTag?: string
  }

  let items: ReceiptItem[] = []
  const appliedPromos: string[] = []

  // If specific month heads exist on record, use them
  if (Array.isArray((record as any).heads) && (record as any).heads.length > 0) {
    items = (record as any).heads.map((h: any) => ({
      name: h.headName || h.name || 'Fee Item',
      details: h.details || 'Applicable month fee head',
      grossAmt: parseNum(h.gross || h.amount || 0),
      discountAmt: parseNum(h.discount || 0),
      netAmt: parseNum(h.net || (parseNum(h.gross || h.amount || 0) - parseNum(h.discount || 0))),
      promoCode: h.promoCode,
      promoTag: h.promoCode ? `${h.promoCode} applied` : undefined
    }))
  } else {
    // Class Fee
    if (resolvedClassFee > 0) {
      const promo = fullStudent.classFeePromo || fullStudent.classPromo
      const { discount, tag, promoCode } = calcPromoDiscount(resolvedClassFee, promo)
      if (promoCode) appliedPromos.push(promoCode)
      const net = Math.max(0, resolvedClassFee - discount)
      items.push({
        name: 'Class / Tuition Fee',
        details: fullStudent.isRteStudent === 'Yes' ? 'RTE 25% quota - waived' : `Monthly academic class tuition (${record.class})`,
        grossAmt: resolvedClassFee,
        discountAmt: discount,
        netAmt: net,
        promoCode,
        promoTag: tag
      })
    }

    // Registration Fee
    const regNum = parseNum(record.reg || fullStudent.regFee || fullStudent.reg)
    if (regNum > 0) {
      const promo = fullStudent.regFeePromo || fullStudent.regPromo
      const { discount, tag, promoCode } = calcPromoDiscount(regNum, promo)
      if (promoCode) appliedPromos.push(promoCode)
      const net = Math.max(0, regNum - discount)
      items.push({
        name: 'Registration Fee',
        details: 'One-time registration & enrolment charges',
        grossAmt: regNum,
        discountAmt: discount,
        netAmt: net,
        promoCode,
        promoTag: tag
      })
    }

    // Admission Fee
    const admNum = parseNum(record.adm || fullStudent.admFee || fullStudent.adm)
    if (admNum > 0) {
      const promo = fullStudent.admFeePromo || fullStudent.admPromo
      const { discount, tag, promoCode } = calcPromoDiscount(admNum, promo)
      if (promoCode) appliedPromos.push(promoCode)
      const net = Math.max(0, admNum - discount)
      items.push({
        name: 'Admission Fee',
        details: 'Standard admission fee',
        grossAmt: admNum,
        discountAmt: discount,
        netAmt: net,
        promoCode,
        promoTag: tag
      })
    }

    // Transportation Fee
    const transNum = parseNum(record.trans || fullStudent.transFee || fullStudent.trans)
    if (transNum > 0) {
      const promo = fullStudent.transFeePromo || fullStudent.transPromo
      const { discount, tag, promoCode } = calcPromoDiscount(transNum, promo)
      if (promoCode) appliedPromos.push(promoCode)
      const net = Math.max(0, transNum - discount)
      items.push({
        name: 'Transportation Fee',
        details: 'School bus transport',
        grossAmt: transNum,
        discountAmt: discount,
        netAmt: net,
        promoCode,
        promoTag: tag
      })
    }

    // Library Fee
    const libNum = parseNum(record.lib || fullStudent.libFee || fullStudent.lib)
    if (libNum > 0) {
      items.push({
        name: 'Library Fee',
        details: 'Annual library & books access',
        grossAmt: libNum,
        discountAmt: 0,
        netAmt: libNum
      })
    }

    // Exam Fee
    const examNum = parseNum(record.exam || fullStudent.examFee || fullStudent.exam)
    if (examNum > 0) {
      items.push({
        name: 'Exam Fee',
        details: 'Examinations, test papers & marksheets',
        grossAmt: examNum,
        discountAmt: 0,
        netAmt: examNum
      })
    }

    // Hostel Fee
    const hostelNum = parseNum(record.hostel || fullStudent.hostelFee || fullStudent.hostel)
    if (hostelNum > 0) {
      items.push({
        name: 'Hostel Fee',
        details: 'Hostel room & mess charges',
        grossAmt: hostelNum,
        discountAmt: 0,
        netAmt: hostelNum
      })
    }

    // Extra Fee
    const extraNum = parseNum(record.extra || fullStudent.extraFee || fullStudent.extra)
    if (extraNum > 0) {
      items.push({
        name: 'Extra Curricular Fee',
        details: 'Sports, activities & club fees',
        grossAmt: extraNum,
        discountAmt: 0,
        netAmt: extraNum
      })
    }
  }

  // Fallback if empty
  if (items.length === 0) {
    const fallbackGross = parseNum(record.total) || 2000
    const fallbackPaid = parseNum(record.paid) || fallbackGross
    items.push({
      name: 'Monthly Educational Fee',
      details: 'Curricular tuition and facility fee',
      grossAmt: fallbackGross,
      discountAmt: 0,
      netAmt: fallbackGross
    })
  }

  const totalGross = items.reduce((sum, item) => sum + item.grossAmt, 0)
  const totalDiscount = items.reduce((sum, item) => sum + item.discountAmt, 0)
  const totalNet = Math.max(0, totalGross - totalDiscount)
  const paidNum = parseNum(record.paid) || (record.status === 'Paid' ? totalNet : 0)
  const dueNum = Math.max(0, totalNet - paidNum)

  const studentName = record.name || fullStudent.name || 'Student'
  const studentClass = record.class || fullStudent.class || 'Class 1'
  const studentSection = record.section || fullStudent.section || 'A'
  const studentRoll = record.rollNo || fullStudent.rollNo || fullStudent.roll_no || '01'
  const studentAdmNo = record.admissionNo || fullStudent.admissionNo || fullStudent.admission_no || 'ADM-2026-001'
  const fatherName = record.fatherName || fullStudent.fatherName || fullStudent.father_name || fullStudent.guardianName || 'Guardian'
  const receiptNo = record.receiptNo || `${cfg.receiptPrefix}${Math.floor(10000 + (parseNum(record.id) % 90000 || 84920))}`
  const paymentDate = record.paymentDate || new Date().toLocaleDateString('en-GB')
  const paymentMode = record.paymentMode || 'Cash'
  const txnRef = (record as any).txnId || (record as any).utr || record.receiptNo || 'DEP-VERIFIED'
  const amountWords = numberToWords(paidNum > 0 ? paidNum : totalNet)
  const qrData = `upi://pay?pa=school@upi&pn=${encodeURIComponent(cfg.schoolName)}&am=${paidNum || totalNet}&tn=${encodeURIComponent(receiptNo)}`
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(qrData)}`

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-200">
      
      {/* Print Stylesheet */}
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          body * {
            visibility: hidden !important;
          }
          #printable-fee-receipt, #printable-fee-receipt * {
            visibility: visible !important;
          }
          #printable-fee-receipt {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 24px !important;
            border: none !important;
            box-shadow: none !important;
            background: white !important;
            color: black !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}} />

      <div className="bg-white dark:bg-slate-800 rounded-3xl w-full max-w-4xl overflow-hidden shadow-2xl flex flex-col max-h-[94vh] border border-slate-200 dark:border-slate-700">
        
        {/* Top Control Bar with Template Switcher */}
        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3 bg-slate-50 dark:bg-slate-900/60">
          
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-teal-600/10 text-[#0f766e] flex items-center justify-center font-bold">
              <Receipt className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-black text-slate-800 dark:text-slate-100">
                  {studentName}
                </span>
                <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                  record.status === 'Paid'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : record.status === 'Partial'
                    ? 'bg-amber-50 text-amber-700 border border-amber-200'
                    : 'bg-rose-50 text-rose-700 border border-rose-200'
                }`}>
                  ● {record.status || 'Paid'}
                </span>
              </div>
              <span className="text-[11px] text-slate-400">
                {studentClass} ({studentSection}) &bull; Adm: {studentAdmNo} &bull; Rec: {receiptNo}
              </span>
            </div>
          </div>

          {/* Template Switcher Buttons */}
          <div className="flex items-center gap-1.5 bg-white dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700 shadow-2xs">
            <span className="text-[10px] uppercase font-bold text-slate-400 px-2">Template:</span>
            {[
              { id: 1, label: 'Modern' },
              { id: 2, label: 'Minimalist' },
              { id: 3, label: 'Royal' },
              { id: 4, label: 'QR / Barcode' },
            ].map(t => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedTemplateId(t.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  selectedTemplateId === t.id
                    ? 'bg-[#0f766e] text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Actions: Design Link, Print, Close */}
          <div className="flex items-center gap-2">
            <Link
              href="/institute/fees-collection/invoice-design"
              target="_blank"
              className="text-xs font-bold text-[#0f766e] hover:text-teal-800 flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50/60 dark:bg-teal-950/40 cursor-pointer"
              title="Edit design in Fee Receipt Design editor"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Fee Receipt Design</span>
            </Link>

            <button
              type="button"
              onClick={() => {
                if (typeof window !== 'undefined') window.print()
              }}
              className="px-3.5 py-1.5 bg-[#0f766e] hover:bg-teal-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Receipt</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 text-slate-500 dark:text-slate-300 rounded-xl transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

        </div>

        {/* Modal Body: Scrollable Styled Printable Receipt Document */}
        <div className="p-4 sm:p-6 overflow-y-auto bg-slate-100/60 dark:bg-slate-900/50 flex justify-center">
          
          <div
            id="printable-fee-receipt"
            className="w-full max-w-3xl bg-white text-slate-900 rounded-2xl shadow-md border border-slate-200 p-6 sm:p-9 relative overflow-hidden font-sans"
          >
            {/* Watermark overlay */}
            {cfg.watermarkEnabled && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0 opacity-[0.04] select-none rotate-[-30deg]">
                <span className="text-[110px] font-black uppercase tracking-widest text-slate-900">
                  {cfg.watermarkText}
                </span>
              </div>
            )}

            <div className="relative z-10 space-y-5">

              {/* ───────────────────────────────────────────────────────────── */}
              {/* TEMPLATE 1: EXECUTIVE MODERN */}
              {/* ───────────────────────────────────────────────────────────── */}
              {selectedTemplateId === 1 && (
                <>
                  <div className="relative rounded-2xl overflow-hidden bg-slate-900 text-white p-5 sm:p-6 shadow-md">
                    <div
                      className="absolute top-0 right-0 w-2/3 h-full opacity-90"
                      style={{
                        backgroundColor: cfg.accentColor,
                        clipPath: 'polygon(25% 0, 100% 0, 100% 100%, 0% 100%)'
                      }}
                    />
                    <div className="relative z-10 flex justify-between items-start">
                      <div className="flex items-center gap-3 max-w-md">
                        {cfg.logoUrl ? (
                          <div className="w-12 h-12 rounded-xl bg-white p-1 shrink-0 shadow-xs flex items-center justify-center">
                            <img src={cfg.logoUrl} alt="Logo" className="w-full h-full object-contain" />
                          </div>
                        ) : (
                          <div className="w-10 h-10 rounded-xl bg-white/10 text-white flex items-center justify-center font-black shrink-0">
                            <School className="w-6 h-6" />
                          </div>
                        )}
                        <div className="space-y-0.5">
                          <span className="text-[10px] uppercase font-black tracking-widest text-orange-200 block">
                            OFFICIAL RECEIPT &bull; {cfg.session}
                          </span>
                          <h2 className="text-xl sm:text-2xl font-black tracking-tight">{cfg.schoolName}</h2>
                          <p className="text-xs text-slate-300 leading-relaxed">{cfg.address}</p>
                          <p className="text-[11px] text-orange-200 font-semibold">{cfg.affiliation}</p>
                        </div>
                      </div>

                      <div className="text-right space-y-1">
                        <span className="inline-block px-3 py-1 rounded-full bg-white text-slate-900 font-black text-xs uppercase shadow-sm">
                          {cfg.receiptTitle}
                        </span>
                        <div className="text-xs font-mono font-bold text-white pt-1">
                          No: {receiptNo}
                        </div>
                        <div className="text-xs text-white/90">
                          Date: {paymentDate}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Student Name</span>
                      <strong className="text-slate-900 text-sm font-black">{studentName}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Class &amp; Section</span>
                      <strong className="text-slate-900 text-sm font-bold">{studentClass} - {studentSection} (Roll: {studentRoll})</strong>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Admission / Scholar No</span>
                      <strong className="text-slate-900 text-sm font-mono font-bold">{studentAdmNo}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Father / Guardian</span>
                      <strong className="text-slate-900 text-sm font-bold">{fatherName}</strong>
                    </div>
                  </div>
                </>
              )}

              {/* ───────────────────────────────────────────────────────────── */}
              {/* TEMPLATE 2: CORPORATE MINIMALIST */}
              {/* ───────────────────────────────────────────────────────────── */}
              {selectedTemplateId === 2 && (
                <>
                  <div className="border-b-2 border-slate-900 pb-4 flex flex-col sm:flex-row justify-between items-start gap-4">
                    <div className="flex items-center gap-3">
                      {cfg.logoUrl ? (
                        <div className="w-14 h-14 rounded-xl border border-slate-200 bg-white p-1 shrink-0 shadow-xs flex items-center justify-center">
                          <img src={cfg.logoUrl} alt="Logo" className="w-full h-full object-contain" />
                        </div>
                      ) : (
                        <div className="w-10 h-10 rounded-lg text-white flex items-center justify-center font-black shrink-0" style={{ backgroundColor: cfg.accentColor }}>
                          <School className="w-6 h-6" />
                        </div>
                      )}
                      <div className="space-y-0.5">
                        <h2 className="text-xl sm:text-2xl font-black tracking-tight" style={{ color: cfg.accentColor }}>
                          {cfg.schoolName}
                        </h2>
                        <p className="text-xs text-slate-500 font-medium">{cfg.address}</p>
                        <p className="text-[11px] font-semibold" style={{ color: cfg.accentColor }}>{cfg.affiliation}</p>
                      </div>
                    </div>

                    <div className="sm:text-right space-y-1">
                      <span className="inline-block px-3 py-1 rounded-lg text-white font-black text-xs uppercase" style={{ backgroundColor: cfg.accentColor }}>
                        {cfg.receiptTitle}
                      </span>
                      <div className="text-xs font-mono font-bold text-slate-800">
                        Invoice No: {receiptNo}
                      </div>
                      <div className="text-xs text-slate-500">
                        Issued: {paymentDate} &bull; Session: {cfg.session}
                      </div>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-teal-50/50 border border-teal-100 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-teal-700 block">Student</span>
                      <strong className="text-slate-900 text-sm font-black">{studentName}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-teal-700 block">Class &bull; Roll</span>
                      <strong className="text-slate-900 font-bold">{studentClass} ({studentRoll})</strong>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-teal-700 block">Adm No.</span>
                      <strong className="text-slate-900 font-mono font-bold">{studentAdmNo}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-teal-700 block">Guardian</span>
                      <strong className="text-slate-900 font-bold">{fatherName}</strong>
                    </div>
                  </div>
                </>
              )}

              {/* ───────────────────────────────────────────────────────────── */}
              {/* TEMPLATE 3: ROYAL ACADEMY */}
              {/* ───────────────────────────────────────────────────────────── */}
              {selectedTemplateId === 3 && (
                <>
                  <div className="rounded-2xl border-2 border-indigo-950 p-5 bg-gradient-to-br from-indigo-950 to-slate-900 text-white text-center space-y-2 shadow-md">
                    {cfg.logoUrl ? (
                      <div className="w-12 h-12 rounded-full bg-white p-1 mx-auto shadow-md flex items-center justify-center">
                        <img src={cfg.logoUrl} alt="Logo" className="w-full h-full object-contain rounded-full" />
                      </div>
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-amber-400 mx-auto flex items-center justify-center text-indigo-950 shadow-md">
                        <School className="w-5 h-5" />
                      </div>
                    )}
                    <h2 className="text-xl sm:text-2xl font-serif font-black tracking-wide text-amber-300">
                      {cfg.schoolName}
                    </h2>
                    <p className="text-xs text-indigo-200 max-w-xl mx-auto">{cfg.address}</p>
                    <div className="flex items-center justify-center gap-4 text-[11px] text-amber-200/90 font-medium pt-1">
                      <span>{cfg.affiliation}</span>
                      <span>&bull;</span>
                      <span>Session: {cfg.session}</span>
                    </div>
                  </div>

                  <div className="border border-indigo-900 rounded-xl p-3 bg-indigo-50/50 flex justify-between items-center text-xs">
                    <div className="flex items-center gap-3">
                      <span className="px-2.5 py-1 rounded bg-indigo-900 text-amber-300 font-black text-xs uppercase tracking-wider">
                        {cfg.receiptTitle}
                      </span>
                      <span className="font-bold text-indigo-950">
                        Scholar: <strong>{studentName}</strong> ({studentClass} - {studentSection})
                      </span>
                    </div>
                    <div className="text-right text-indigo-900 font-bold">
                      <span>Receipt: {receiptNo} &bull; Date: {paymentDate}</span>
                    </div>
                  </div>
                </>
              )}

              {/* ───────────────────────────────────────────────────────────── */}
              {/* TEMPLATE 4: SMART DIGITAL QR & BARCODE */}
              {/* ───────────────────────────────────────────────────────────── */}
              {selectedTemplateId === 4 && (
                <>
                  <div className="border-b-2 pb-4 flex flex-col sm:flex-row justify-between items-center gap-4" style={{ borderColor: cfg.accentColor }}>
                    <div className="flex items-center gap-3">
                      {cfg.logoUrl ? (
                        <div className="w-14 h-14 rounded-xl border border-slate-200 bg-white p-1 shrink-0 shadow-xs flex items-center justify-center">
                          <img src={cfg.logoUrl} alt="Logo" className="w-full h-full object-contain" />
                        </div>
                      ) : (
                        <div className="w-10 h-10 rounded-lg text-white flex items-center justify-center font-black shrink-0" style={{ backgroundColor: cfg.accentColor }}>
                          <School className="w-6 h-6" />
                        </div>
                      )}
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded text-white text-[9px] font-black uppercase" style={{ backgroundColor: cfg.accentColor }}>
                            E-INVOICE &bull; GSTIN VALIDATED
                          </span>
                          <span className="text-xs text-slate-400 font-mono">CODE: 84920</span>
                        </div>
                        <h2 className="text-xl sm:text-2xl font-black tracking-tight" style={{ color: cfg.accentColor }}>
                          {cfg.schoolName}
                        </h2>
                        <p className="text-xs text-slate-500">{cfg.address}</p>
                        <p className="text-[11px] font-semibold" style={{ color: cfg.accentColor }}>{cfg.affiliation}</p>
                      </div>
                    </div>

                    {cfg.showQrCode && (
                      <div className="flex items-center gap-2.5 p-2 rounded-xl border border-emerald-200 bg-emerald-50 shrink-0">
                        <img
                          src={qrUrl}
                          alt="Verification QR"
                          className="w-14 h-14 object-contain rounded-lg border border-emerald-300 bg-white"
                        />
                        <div className="text-[10px] text-emerald-900 space-y-0.5">
                          <strong className="block font-black">SCAN TO VERIFY</strong>
                          <span>UPI Verified Payment</span>
                          <span className="block font-mono text-[9px] text-slate-400">REC-OK</span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Student</span>
                      <strong className="text-slate-900 font-black">{studentName}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Class &bull; Roll</span>
                      <strong className="text-slate-900 font-bold">{studentClass} - {studentSection} (R: {studentRoll})</strong>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Receipt ID</span>
                      <strong className="text-slate-900 font-mono font-bold">{receiptNo}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Payment Mode</span>
                      <strong className="text-emerald-700 font-bold">{paymentMode}</strong>
                    </div>
                  </div>
                </>
              )}

              {/* ───────────────────────────────────────────────────────────── */}
              {/* ITEMIZED FEE HEADS TABLE */}
              {/* ───────────────────────────────────────────────────────────── */}
              <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
                <table className="w-full text-xs text-left border-collapse">
                  <thead
                    className="text-white text-[11px] font-black uppercase tracking-wider"
                    style={{ backgroundColor: cfg.accentColor }}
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
                    {items.map((item, idx) => (
                      <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/60'}>
                        <td className="py-2 px-3.5 text-center font-bold text-slate-400 text-[11px]">
                          {idx + 1}
                        </td>
                        <td className="py-2 px-3.5">
                          <strong className="text-slate-800 block">{item.name}</strong>
                          <span className="text-[10px] text-slate-400">{item.details}</span>
                        </td>
                        <td className="py-2 px-3.5 text-right font-mono">
                          {cfg.currency}{item.grossAmt.toLocaleString('en-IN')}/-
                        </td>
                        <td className="py-2 px-3.5 text-right font-mono text-emerald-600 font-bold">
                          {item.discountAmt > 0 ? `-${cfg.currency}${item.discountAmt.toLocaleString('en-IN')}/-` : '—'}
                        </td>
                        <td className="py-2 px-3.5 text-right font-mono font-black text-slate-900">
                          {cfg.currency}{item.netAmt.toLocaleString('en-IN')}/-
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
                        {cfg.currency}{totalGross.toLocaleString('en-IN')}/-
                      </td>
                      <td className="py-2.5 px-3.5 text-right font-mono text-xs text-emerald-600">
                        {totalDiscount > 0 ? `-${cfg.currency}${totalDiscount.toLocaleString('en-IN')}/-` : '₹0/-'}
                      </td>
                      <td
                        className="py-2.5 px-3.5 text-right font-mono text-sm font-black text-white"
                        style={{ backgroundColor: cfg.accentColor }}
                      >
                        {cfg.currency}{totalNet.toLocaleString('en-IN')}/-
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
                    {amountWords}
                  </span>
                </div>
                <div className="sm:text-right">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Payment Mode &bull; Ref:</span>
                  <span className="font-bold text-emerald-700 font-mono">
                    {paymentMode} ({txnRef})
                  </span>
                </div>
              </div>

              {/* Barcode Ref */}
              {cfg.showBarcode && (
                <div className="flex items-center justify-between p-2 rounded-xl bg-slate-100/70 border border-slate-200 text-[10px] text-slate-500">
                  <span className="font-mono tracking-widest text-sm font-bold text-slate-800">
                    * {receiptNo} *
                  </span>
                  <span className="text-slate-400">
                    Official Fee Reconciliation Token &bull; Academy Setu Engine
                  </span>
                </div>
              )}

              {/* Terms and Conditions */}
              {cfg.termsAndConditions && (
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-[10px] text-slate-500 leading-relaxed whitespace-pre-line">
                  <strong className="text-slate-700 block mb-0.5">Terms &amp; Instructions:</strong>
                  {cfg.termsAndConditions}
                </div>
              )}

              {/* Signatures & Seal Box */}
              <div className="pt-7 flex justify-between items-end text-xs relative">
                {/* Signatory 1: Cashier Signature */}
                <div className="text-center space-y-1 z-10">
                  <div className="h-10 flex items-end justify-center">
                    {cfg.signature1Url ? (
                      <img src={cfg.signature1Url} alt="Cashier Sign" className="h-9 max-w-[120px] object-contain -mb-1" />
                    ) : (
                      <span className="font-serif italic text-xs text-slate-400 block select-none">Cashier Sign</span>
                    )}
                  </div>
                  <div className="w-36 border-b border-slate-400 pb-1 font-bold text-slate-800">
                    {cfg.signatory1}
                  </div>
                  <span className="text-[10px] text-slate-400 block">Desk Cashier / Accounts</span>
                </div>

                {/* Center: Official School Rubber Stamp Seal */}
                {cfg.showStamp && (
                  <div className="absolute left-1/2 -translate-x-1/2 bottom-0 flex items-center justify-center pointer-events-none z-10">
                    {cfg.stampUrl ? (
                      <img
                        src={cfg.stampUrl}
                        alt="Official Seal"
                        className="w-22 h-22 object-contain rotate-[-6deg] opacity-90 mix-blend-multiply"
                      />
                    ) : (
                      <OfficialStampSeal schoolName={cfg.schoolName} color={cfg.accentColor || '#dc2626'} />
                    )}
                  </div>
                )}

                {/* Signatory 2: Principal Signature */}
                <div className="text-center space-y-1 z-10">
                  <div className="h-10 flex items-end justify-center">
                    {cfg.signature2Url ? (
                      <img src={cfg.signature2Url} alt="Principal Sign" className="h-9 max-w-[120px] object-contain -mb-1" />
                    ) : (
                      <span className="font-serif italic text-xs text-slate-400 block select-none">Principal Sign</span>
                    )}
                  </div>
                  <div className="w-36 border-b border-slate-400 pb-1 font-bold text-slate-800">
                    {cfg.signatory2}
                  </div>
                  <span className="text-[10px] text-slate-400 block">Institution Seal &bull; Registrar</span>
                </div>
              </div>

              {/* Computer Generated Footer Note */}
              <div className="pt-2 border-t border-slate-100 text-center text-[10px] text-slate-400">
                {cfg.footerNote}
              </div>

            </div>
          </div>

        </div>

      </div>
    </div>
  )
}

// =========================================================================
// ── BACKWARD COMPATIBLE EXPORTS (FOR EXTERNAL IMPORTS) ──
// =========================================================================

export interface FeeItem {
  id: string
  headKey: string
  headName: string
  month: string
  dueDate: string
  amount: number
  baseAmount?: number
  discount?: number
  promoCode?: string
  iconType: 'class' | 'lib' | 'exam' | 'hostel' | 'trans' | 'extra' | 'reg' | 'adm' | 'fine'
  isPaid?: boolean
}

export interface MonthGroup {
  month: string
  dueDate: string
  isOverdue?: boolean
  items: FeeItem[]
  monthTotal: number
}

export function buildStudentMonthlySchedule(student: StudentFeeItem): MonthGroup[] {
  const records = generateStudentMonthlyRecords(student)
  return records.map(r => ({
    month: r.monthName,
    dueDate: r.dueDate,
    isOverdue: r.isOverdue,
    items: r.heads.map((h, i) => ({
      id: `${r.id}-${i}`,
      headKey: h.headKey,
      headName: h.headName,
      month: r.monthName,
      dueDate: r.dueDate,
      amount: h.net,
      baseAmount: h.gross,
      discount: h.discount,
      promoCode: h.promoCode,
      iconType: (h.headKey === 'classFee' ? 'class' : h.headKey as any) || 'class',
      isPaid: r.status === 'Paid'
    })),
    monthTotal: r.netFee
  }))
}

export function FeeCollectionWizardModal({
  student,
  onClose,
  onPaymentSuccess
}: {
  student: StudentFeeItem
  onClose: () => void
  onPaymentSuccess: (updatedStudent: StudentFeeItem) => void
}) {
  return null
}
