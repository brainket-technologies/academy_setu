'use client'

import React, { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Award, BookOpen, Clock, Calendar, CheckCircle2, AlertCircle, ArrowRight,
  LogOut, User, ShieldCheck, Check, Sparkles, Lock, FileText, ChevronRight,
  HelpCircle, RefreshCw, Eye, Copy, Share2
} from 'lucide-react'
import { toast } from 'sonner'
import { ALL_CLASSES, StudentProfile, isClassMatch } from '@/lib/curriculum'
import { QuizRecord } from '@/app/institute/online-quiz/quiz-test/page'

const DEFAULT_QUIZZES: QuizRecord[] = [
  {
    id: 1,
    className: 'Class X',
    section: 'Section A',
    title: 'Mid-Term Science & Mathematics Olympiad',
    totalQus: 4,
    maxMarks: 20,
    passMarks: 10,
    markPerAns: 5,
    negMark: '0.25',
    maxTestTime: '45',
    createdAt: '25/11/2026\n10:00 AM',
    status: 'Active',
    testType: 'Online Test',
    subjects: ['Mathematics', 'Science'],
    questionIds: [101, 102, 107, 108],
    randomizePerUser: true,
    examDate: '2026-11-28',
    examTime: '10:00',
    resultDate: '2026-11-28',
    resultTime: '17:00',
    resultMode: 'custom',
    instructions: 'Strictly 1 attempt allowed. Read each question carefully before submitting. 0.25 negative marks apply for incorrect options.'
  },
  {
    id: 2,
    className: 'Class X',
    section: 'Section B',
    title: 'Periodic Assessment 2 - English & Social Science',
    totalQus: 2,
    maxMarks: 10,
    passMarks: 4,
    markPerAns: 5,
    negMark: 'No Negative Mark',
    maxTestTime: '30',
    createdAt: '26/11/2026\n11:30 AM',
    status: 'Active',
    testType: 'Online Test',
    subjects: ['English', 'Social Science'],
    questionIds: [104, 105],
    randomizePerUser: true,
    examDate: '2026-11-29',
    examTime: '09:30',
    resultDate: '2026-11-30',
    resultTime: '10:00',
    resultMode: 'custom',
    instructions: 'Single attempt examination. Ensure a stable internet connection. Results will be published on 30 Nov 2026 at 10:00 AM.'
  },
  {
    id: 5,
    className: 'Class 1',
    section: 'Section A',
    title: 'Mid-Term Assessment Examination',
    totalQus: 15,
    maxMarks: 75,
    passMarks: 10,
    markPerAns: 5,
    negMark: '0.25',
    maxTestTime: '45',
    createdAt: '28/11/2026\n10:00 AM',
    status: 'Active',
    testType: 'Online Test',
    subjects: ['English'],
    questionIds: [201, 202, 203, 204, 205, 206, 207, 208, 209, 210, 211, 212, 213, 214, 215],
    randomizePerUser: true,
    examDate: '2026-11-28',
    examTime: '10:00',
    resultDate: '2026-11-28',
    resultTime: '17:00',
    resultMode: 'custom',
    instructions: 'Class 1 English Comprehensive Examination. Answer all 15 questions.'
  }
]

export interface StudentExamPortalClientProps {
  instituteSlug: string
  schoolName?: string
  logoUrl?: string
}

export default function StudentExamPortalClient({
  instituteSlug,
  schoolName = 'Cosmopolitan Inter College',
  logoUrl
}: StudentExamPortalClientProps) {
  const router = useRouter()
  const [currentStudent, setCurrentStudent] = useState<StudentProfile | null>(null)
  const [quizzes, setQuizzes] = useState<QuizRecord[]>(DEFAULT_QUIZZES)
  const [attempts, setAttempts] = useState<Record<string, any>>({})
  const [activeTab, setActiveTab] = useState<'available' | 'completed'>('available')

  // Login Form State (Candidate Name, Father's Name, DOB only)
  const [candidateName, setCandidateName] = useState('')
  const [fatherName, setFatherName] = useState('')
  const [dob, setDob] = useState('')

  // Relative and absolute exam URLs
  const portalRoot = `/${instituteSlug}/exam`
  const [originUrl, setOriginUrl] = useState('')

  // Load state on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setOriginUrl(window.location.origin)
      if (instituteSlug) {
        localStorage.setItem('school_current_slug', instituteSlug)
      }
    }

    // 1. Load active student session
    try {
      const savedStudent = localStorage.getItem('school_logged_student')
      if (savedStudent) {
        setCurrentStudent(JSON.parse(savedStudent))
      }
    } catch (e) {
      console.error(e)
    }

    // 2. Load quizzes from teacher portal
    try {
      const savedQuizzes = localStorage.getItem('school_quizzes')
      if (savedQuizzes) {
        const parsed = JSON.parse(savedQuizzes)
        if (Array.isArray(parsed) && parsed.length > 0) {
          setQuizzes(parsed)
        }
      } else {
        localStorage.setItem('school_quizzes', JSON.stringify(DEFAULT_QUIZZES))
      }
    } catch (e) {
      console.error(e)
    }

    // 3. Load completed student attempts
    try {
      const savedAttempts = localStorage.getItem('school_student_attempts')
      if (savedAttempts) {
        setAttempts(JSON.parse(savedAttempts))
      }
    } catch (e) {
      console.error(e)
    }
  }, [instituteSlug])

  // Custom Form Login (Name, Father's Name, DOB only)
  const handleCustomLogin = (e: React.FormEvent) => {
    e.preventDefault()
    if (!candidateName.trim()) {
      toast.error('Please enter candidate full name.')
      return
    }
    if (!fatherName.trim()) {
      toast.error("Please enter father's name.")
      return
    }
    if (!dob.trim()) {
      toast.error('Please select date of birth (DOB).')
      return
    }

    const cleanName = candidateName.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)
    const cleanDob = dob.replace(/[^0-9]/g, '')
    const candidateId = `CAND-${cleanDob.slice(-4) || '2026'}-${cleanName || 'STU'}`

    const student: StudentProfile = {
      name: candidateName.trim(),
      fatherName: fatherName.trim(),
      dob: dob.trim(),
      admissionNo: candidateId,
      className: 'All Classes',
      section: 'Section A',
      rollNo: cleanDob.slice(-2) || '01',
      gender: 'Candidate',
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(candidateName.trim())}`
    }

    setCurrentStudent(student)
    localStorage.setItem('school_logged_student', JSON.stringify(student))
    toast.success(`Welcome ${student.name}! Accessing Examination Hall.`)
  }

  // Logout
  const handleLogout = () => {
    setCurrentStudent(null)
    localStorage.removeItem('school_logged_student')
    toast.info('Logged out from Candidate Exam Portal.')
  }

  // Filter quizzes strictly according to candidate's class or show all active
  const classQuizzes = useMemo(() => {
    if (!currentStudent) return []
    if (currentStudent.className && currentStudent.className !== 'All Classes' && currentStudent.className !== 'General') {
      const studentClassNorm = currentStudent.className.trim().toLowerCase()
      const matched = quizzes.filter(q => {
        if (!q.className) return false
        const quizClassNorm = q.className.trim().toLowerCase()
        return isClassMatch(q.className, currentStudent.className) || quizClassNorm === studentClassNorm || quizClassNorm.includes(studentClassNorm)
      })
      if (matched.length > 0) return matched
    }
    return quizzes.filter(q => q.status === 'Active')
  }, [quizzes, currentStudent])

  // Split into available and completed
  const { availableList, completedList } = useMemo(() => {
    if (!currentStudent) return { availableList: [], completedList: [] }
    const avail: QuizRecord[] = []
    const comp: QuizRecord[] = []

    classQuizzes.forEach(q => {
      const attemptKey = `${currentStudent.admissionNo}_${q.id}`
      if (attempts[attemptKey]) {
        comp.push(q)
      } else {
        avail.push(q)
      }
    })

    return { availableList: avail, completedList: comp }
  }, [classQuizzes, currentStudent, attempts])

  const copyPortalUrl = () => {
    const fullUrl = originUrl ? `${originUrl}${portalRoot}` : portalRoot
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(fullUrl)
      toast.success(`School Exam URL copied: ${fullUrl}`)
    }
  }

  return (
    <div className="flex-1 flex flex-col min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-800 dark:text-slate-100">
      {/* ── TOP CANDIDATE NAV BAR ── */}
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-8 py-3.5 flex items-center justify-between sticky top-0 z-30 shadow-xs">
        <div className="flex items-center gap-3">
          {logoUrl ? (
            <img src={logoUrl} alt={schoolName} className="w-10 h-10 rounded-xl object-contain border border-slate-200 shrink-0" />
          ) : (
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-black shadow-sm shrink-0">
              <Award className="w-6 h-6" />
            </div>
          )}
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-black text-slate-900 dark:text-white leading-tight">
                {schoolName}
              </h1>
              <span className="hidden md:inline-flex bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider font-mono">
                /{instituteSlug}
              </span>
            </div>
            <p className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
              Candidate Computer-Based Test (CBT) Portal
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={copyPortalUrl}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold text-xs transition cursor-pointer"
            title="Copy this School Exam Portal URL"
          >
            <Share2 className="w-3.5 h-3.5 text-indigo-600" />
            <span>Share Portal</span>
          </button>

          {currentStudent ? (
            <div className="flex items-center gap-3">
              <div className="hidden sm:flex flex-col text-right">
                <span className="text-xs font-black text-slate-900 dark:text-white">
                  {currentStudent.name}
                </span>
                <span className="text-[10px] text-slate-500 font-bold">
                  {currentStudent.fatherName ? `Father: ${currentStudent.fatherName}` : ''} {currentStudent.dob ? `• DOB: ${currentStudent.dob}` : ''}
                </span>
              </div>
              <img
                src={currentStudent.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(currentStudent.name)}`}
                alt="Candidate"
                className="w-9 h-9 rounded-full border-2 border-indigo-400 bg-slate-100"
              />
              <button
                type="button"
                onClick={handleLogout}
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-rose-600 cursor-pointer transition-colors"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <span className="hidden sm:inline">Secure Candidate Session</span>
            </div>
          )}
        </div>
      </header>

      {/* ── BODY VIEW ── */}
      {!currentStudent ? (
        /* ═══════════════════════════════════════════════════
           OFFICIAL CANDIDATE EXAMINATION LOGIN SCREEN
           ═══════════════════════════════════════════════════ */
        <main className="flex-1 flex items-center justify-center p-4 sm:p-8 animate-in fade-in duration-300">
          <div className="w-full max-w-lg space-y-6">
            
            {/* School CBT Portal Login Card */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6 relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-indigo-500 via-sky-500 to-teal-500" />

              <div className="text-center space-y-2 pt-2">
                {logoUrl ? (
                  <img src={logoUrl} alt={schoolName} className="w-16 h-16 rounded-2xl mx-auto object-contain border border-slate-200 shadow-xs" />
                ) : (
                  <div className="w-14 h-14 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-black mx-auto shadow-md">
                    <Award className="w-7 h-7" />
                  </div>
                )}
                <div>
                  <h2 className="text-xl font-black text-slate-900 dark:text-white leading-tight">
                    {schoolName}
                  </h2>
                  <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400 mt-1 uppercase tracking-wider">
                    Candidate Examination Portal
                  </p>
                </div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Secure CBT Assessment Hall</span>
                </div>
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
                <form onSubmit={handleCustomLogin} className="space-y-4 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {/* Candidate Full Name */}
                  <div className="space-y-1.5">
                    <label className="text-slate-700 dark:text-slate-300 font-bold flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-indigo-500" />
                      <span>Candidate Full Name *</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Enter candidate full name as per admit card"
                      value={candidateName}
                      onChange={e => setCandidateName(e.target.value)}
                      className="w-full px-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl font-bold bg-white dark:bg-slate-800 outline-none focus:border-indigo-500 text-slate-900 dark:text-white transition"
                      required
                    />
                  </div>

                  {/* Father's Name */}
                  <div className="space-y-1.5">
                    <label className="text-slate-700 dark:text-slate-300 font-bold flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-indigo-500" />
                      <span>Father&apos;s Name *</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Enter father's name"
                      value={fatherName}
                      onChange={e => setFatherName(e.target.value)}
                      className="w-full px-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl font-bold bg-white dark:bg-slate-800 outline-none focus:border-indigo-500 text-slate-900 dark:text-white transition"
                      required
                    />
                  </div>

                  {/* Date of Birth (DOB) */}
                  <div className="space-y-1.5">
                    <label className="text-slate-700 dark:text-slate-300 font-bold flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                      <span>Date of Birth (DOB) *</span>
                    </label>
                    <input
                      type="date"
                      value={dob}
                      onChange={e => setDob(e.target.value)}
                      className="w-full px-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl font-bold bg-white dark:bg-slate-800 outline-none focus:border-indigo-500 text-slate-900 dark:text-white transition cursor-pointer"
                      required
                    />
                  </div>

                  {/* Anti-Cheating & Exam Instructions */}
                  <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 text-[11px] text-slate-500 dark:text-slate-400 space-y-1.5">
                    <div className="flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-300">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-500" />
                      <span>Single Attempt Examination Rules</span>
                    </div>
                    <ul className="list-disc pl-4 space-y-0.5">
                      <li>Each candidate is permitted strictly 1 attempt per scheduled exam.</li>
                      <li>Authentication verified via Name, Father&apos;s Name &amp; DOB.</li>
                      <li>Responses are saved in real-time as you advance.</li>
                    </ul>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-black text-sm shadow-md transition-all active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>Enter Examination Hall</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </form>
              </div>
            </div>

            {/* Portal Footer Note */}
            <p className="text-center text-xs text-slate-400 font-medium">
              Powered by Academy Setu Computer-Based Examination Engine &bull; {schoolName}
            </p>
          </div>
        </main>
      ) : (
        /* ═══════════════════════════════════════════════════
           CANDIDATE DASHBOARD (CLASS FILTERED)
           ═══════════════════════════════════════════════════ */
        <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-8 space-y-6 animate-in fade-in duration-300">
          
          {/* Candidate Profile Highlight Card */}
          <div className="bg-gradient-to-r from-indigo-700 to-indigo-900 text-white rounded-3xl p-6 sm:p-8 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <img
                src={currentStudent.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(currentStudent.name)}`}
                alt={currentStudent.name}
                className="w-16 h-16 rounded-2xl border-2 border-white/30 bg-white/10 shrink-0"
              />
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl sm:text-2xl font-black">
                    {currentStudent.name}
                  </h2>
                  <span className="bg-white/20 text-white text-[11px] font-black px-2.5 py-0.5 rounded-full">
                    Candidate
                  </span>
                </div>
                <p className="text-indigo-200 text-xs font-semibold mt-1">
                  Father&apos;s Name: <span className="font-bold text-white">{currentStudent.fatherName || 'N/A'}</span> &bull; DOB: <span className="font-bold text-white">{currentStudent.dob || 'N/A'}</span> &bull; Candidate ID: <span className="font-bold text-white">{currentStudent.admissionNo}</span>
                </p>
                <div className="flex items-center gap-2 mt-2 text-[11px] text-emerald-300 font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Verified Candidate &bull; Showing Active Examinations</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="bg-white/10 backdrop-blur-xs border border-white/20 rounded-2xl p-4 text-center">
                <span className="text-[10px] uppercase font-bold text-indigo-200 block">Available Tests</span>
                <span className="text-2xl font-black text-white">{availableList.length}</span>
              </div>
              <div className="bg-white/10 backdrop-blur-xs border border-white/20 rounded-2xl p-4 text-center">
                <span className="text-[10px] uppercase font-bold text-indigo-200 block">Completed</span>
                <span className="text-2xl font-black text-emerald-300">{completedList.length}</span>
              </div>
            </div>
          </div>

          {/* Tab Selector */}
          <div className="flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('available')}
                className={`px-5 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-2 ${
                  activeTab === 'available'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100'
                }`}
              >
                <BookOpen className="w-4 h-4" />
                <span>Available Exams ({availableList.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('completed')}
                className={`px-5 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-2 ${
                  activeTab === 'completed'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Completed / Submitted ({completedList.length})</span>
              </button>
            </div>

            <span className="text-xs font-bold text-slate-500 hidden sm:block">
              Single-Attempt Rule: 1 test per student
            </span>
          </div>

          {/* Test Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {activeTab === 'available' ? (
              availableList.length > 0 ? (
                availableList.map(quiz => (
                  <div
                    key={quiz.id}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm hover:shadow-md transition-all space-y-4 flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded text-[10px] font-black bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
                              {quiz.className}
                            </span>
                            <span className="px-2.5 py-0.5 rounded text-[10px] font-black bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                              {quiz.testType}
                            </span>
                            <span className="px-2.5 py-0.5 rounded text-[10px] font-black bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                              Ready to Attempt
                            </span>
                          </div>
                          <h3 className="text-base font-black text-slate-900 dark:text-white mt-1.5 leading-snug">
                            {quiz.title}
                          </h3>
                        </div>
                      </div>

                      {/* Subjects */}
                      <div className="flex flex-wrap gap-1.5">
                        {quiz.subjects?.map(sub => (
                          <span key={sub} className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-[10px] font-bold">
                            {sub}
                          </span>
                        ))}
                      </div>

                      {/* Key Test Specs */}
                      <div className="grid grid-cols-3 gap-2 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl text-center text-xs">
                        <div>
                          <span className="text-[10px] text-slate-400 font-bold block">Questions</span>
                          <span className="font-black text-slate-800 dark:text-slate-100">{quiz.totalQus} Q</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 font-bold block">Duration</span>
                          <span className="font-black text-indigo-600 dark:text-indigo-400">{quiz.maxTestTime} min</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 font-bold block">Max Marks</span>
                          <span className="font-black text-emerald-600 dark:text-emerald-400">{quiz.maxMarks} M</span>
                        </div>
                      </div>

                      {/* Result Declaration Notice */}
                      <div className="bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl p-3 text-xs space-y-0.5">
                        <span className="text-[10px] font-black uppercase text-amber-800 dark:text-amber-300 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          <span>Result Declaration Schedule</span>
                        </span>
                        <p className="text-slate-700 dark:text-slate-300 font-bold">
                          {quiz.resultDate} at {quiz.resultTime === 'Immediate' ? 'Immediately after submission' : quiz.resultTime}
                        </p>
                      </div>
                    </div>

                    <div className="pt-2">
                      <Link
                        href={`/${instituteSlug}/exam/attempt?id=${quiz.id}`}
                        className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-black text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99]"
                      >
                        <span>Start Online Examination &raquo;</span>
                      </Link>
                    </div>
                  </div>
                ))
              ) : (
                <div className="col-span-2 py-16 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 space-y-3">
                  <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
                  <h3 className="text-base font-black text-slate-800 dark:text-white">
                    No Pending Exams for {currentStudent.className}!
                  </h3>
                  <p className="text-xs text-slate-400 max-w-md mx-auto">
                    You have either attempted all scheduled tests or no exams have been deployed for your class yet.
                  </p>
                </div>
              )
            ) : (
              completedList.length > 0 ? (
                completedList.map(quiz => {
                  const attemptKey = `${currentStudent.admissionNo}_${quiz.id}`
                  const attemptData = attempts[attemptKey]
                  return (
                    <div
                      key={quiz.id}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded text-[10px] font-black bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                              {quiz.testType}
                            </span>
                            <span className="px-2.5 py-0.5 rounded text-[10px] font-black bg-emerald-100 text-emerald-800 flex items-center gap-1">
                              <Lock className="w-2.5 h-2.5" />
                              <span>Attempt 1/1 Finalized</span>
                            </span>
                          </div>
                          <h3 className="text-base font-black text-slate-900 dark:text-white mt-1.5">
                            {quiz.title}
                          </h3>
                        </div>
                      </div>

                      {/* Attempt Summary */}
                      <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-500 font-bold">Submission Status:</span>
                          <span className="font-black text-emerald-600">Successfully Recorded</span>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-500 font-bold">Submitted At:</span>
                          <span className="font-bold text-slate-800 dark:text-slate-200">{attemptData?.submittedAt || 'Today'}</span>
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-500 font-bold">Questions Attempted:</span>
                          <span className="font-black text-slate-800 dark:text-slate-200">{attemptData?.answeredCount || 0} / {quiz.totalQus}</span>
                        </div>
                      </div>

                      {/* Score or Scheduled Release */}
                      {quiz.resultMode === 'immediate' || quiz.resultTime === 'Immediate' ? (
                        <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl p-3 text-xs flex items-center justify-between">
                          <span className="text-emerald-900 dark:text-emerald-200 font-black">Score Obtained:</span>
                          <span className="text-lg font-black text-emerald-700 dark:text-emerald-400">
                            {attemptData?.score || 0} / {quiz.maxMarks} M ({Math.round(((attemptData?.score || 0) / quiz.maxMarks) * 100)}%)
                          </span>
                        </div>
                      ) : (
                        <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl p-3 text-xs space-y-1">
                          <span className="text-[10px] uppercase font-black text-amber-800 dark:text-amber-300 block">
                            Official Scorecard Release
                          </span>
                          <p className="text-slate-700 dark:text-slate-300 font-bold">
                            Under Institute Evaluation Policy, answers &amp; marks will be revealed on <strong>{quiz.resultDate} at {quiz.resultTime}</strong>.
                          </p>
                        </div>
                      )}
                    </div>
                  )
                })
              ) : (
                <div className="col-span-2 py-16 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 space-y-3">
                  <BookOpen className="w-12 h-12 text-slate-300 mx-auto" />
                  <h3 className="text-base font-black text-slate-800 dark:text-white">
                    No Completed Exams Yet
                  </h3>
                  <p className="text-xs text-slate-400">
                    Your submitted exams and official scorecards will be archived here.
                  </p>
                </div>
              )
            )}
          </div>
        </main>
      )}
    </div>
  )
}
