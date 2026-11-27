'use client'

import React, { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Award, BookOpen, Clock, Calendar, CheckCircle2, AlertCircle, ArrowRight,
  LogOut, User, ShieldCheck, Check, Sparkles, Lock, FileText, ChevronRight,
  HelpCircle, RefreshCw, Eye
} from 'lucide-react'
import { toast } from 'sonner'
import { MOCK_STUDENTS, ALL_CLASSES, StudentProfile } from '@/lib/curriculum'
import { QuizRecord } from '../institute/online-quiz/quiz-test/page'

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
    id: 3,
    className: 'Class VIII',
    section: 'Section A',
    title: 'Class VIII Diagnostic Assessment - Mathematics & Science',
    totalQus: 3,
    maxMarks: 12,
    passMarks: 5,
    markPerAns: 4,
    negMark: 'No Negative Mark',
    maxTestTime: '30',
    createdAt: '27/11/2026\n09:15 AM',
    status: 'Active',
    testType: 'Online Test',
    subjects: ['Mathematics', 'Science'],
    questionIds: [201, 202, 203],
    randomizePerUser: true,
    examDate: '2026-11-27',
    examTime: '14:00',
    resultDate: '2026-11-27',
    resultTime: '17:00',
    resultMode: 'custom',
    instructions: 'Grade 8 assessment test. Negative marking does not apply.'
  },
  {
    id: 4,
    className: 'Class V',
    section: 'Section A',
    title: 'Primary Assessment - Mathematics & General Science',
    totalQus: 2,
    maxMarks: 8,
    passMarks: 4,
    markPerAns: 4,
    negMark: 'No Negative Mark',
    maxTestTime: '20',
    createdAt: '27/11/2026\n10:00 AM',
    status: 'Active',
    testType: 'Practice',
    subjects: ['Mathematics', 'General Science'],
    questionIds: [301, 302],
    randomizePerUser: false,
    examDate: '2026-11-27',
    examTime: '11:00',
    resultDate: '2026-11-27',
    resultTime: 'Immediate',
    resultMode: 'immediate',
    instructions: 'Primary wing practice quiz with immediate result generation.'
  },
  {
    id: 5,
    className: 'Class I',
    section: 'Section A',
    title: 'Foundational Stage Diagnostic - Math & EVS',
    totalQus: 2,
    maxMarks: 8,
    passMarks: 4,
    markPerAns: 4,
    negMark: 'No Negative Mark',
    maxTestTime: '15',
    createdAt: '27/11/2026\n08:00 AM',
    status: 'Active',
    testType: 'Practice',
    subjects: ['Mathematics', 'Environmental Studies (EVS)'],
    questionIds: [401, 402],
    randomizePerUser: false,
    examDate: '2026-11-27',
    examTime: '09:00',
    resultDate: '2026-11-27',
    resultTime: 'Immediate',
    resultMode: 'immediate',
    instructions: 'Elementary evaluation quiz. Results are declared immediately upon submission.'
  }
]

export default function StudentExamPortalPage() {
  const router = useRouter()
  const [currentStudent, setCurrentStudent] = useState<StudentProfile | null>(null)
  const [quizzes, setQuizzes] = useState<QuizRecord[]>(DEFAULT_QUIZZES)
  const [attempts, setAttempts] = useState<Record<string, any>>({})
  const [activeTab, setActiveTab] = useState<'available' | 'completed'>('available')

  // Login Form State
  const [admissionNo, setAdmissionNo] = useState('')
  const [candidateName, setCandidateName] = useState('')
  const [selectedClass, setSelectedClass] = useState('Class X')
  const [selectedSection, setSelectedSection] = useState('Section A')
  const [rollNo, setRollNo] = useState('')

  // Load state on mount
  useEffect(() => {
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
  }, [])

  // Fast Demo Login
  const handleQuickLogin = (student: StudentProfile) => {
    setCurrentStudent(student)
    localStorage.setItem('school_logged_student', JSON.stringify(student))
    toast.success(`Logged in as ${student.name} (${student.className})`)
  }

  // Custom Form Login
  const handleCustomLogin = (e: React.FormEvent) => {
    e.preventDefault()
    if (!candidateName.trim() || !admissionNo.trim()) {
      toast.error('Please enter candidate name and admission number.')
      return
    }

    const student: StudentProfile = {
      name: candidateName.trim(),
      admissionNo: admissionNo.trim(),
      className: selectedClass,
      section: selectedSection,
      rollNo: rollNo.trim() || '01',
      gender: 'Candidate',
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${candidateName}`
    }

    setCurrentStudent(student)
    localStorage.setItem('school_logged_student', JSON.stringify(student))
    toast.success(`Welcome ${student.name}! Displaying exams for ${student.className}`)
  }

  // Logout
  const handleLogout = () => {
    setCurrentStudent(null)
    localStorage.removeItem('school_logged_student')
    toast.info('Logged out from Candidate Exam Portal.')
  }

  // Filter quizzes strictly according to candidate's class
  const classQuizzes = useMemo(() => {
    if (!currentStudent) return []
    const studentClassNorm = currentStudent.className.trim().toLowerCase()

    return quizzes.filter(q => {
      if (!q.className) return false
      const quizClassNorm = q.className.trim().toLowerCase()
      return quizClassNorm === studentClassNorm || quizClassNorm.includes(studentClassNorm)
    })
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

  return (
    <div className="flex-1 flex flex-col">
      {/* ── TOP CANDIDATE NAV BAR ── */}
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-8 py-3.5 flex items-center justify-between sticky top-0 z-30 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#4338ca] text-white flex items-center justify-center font-black shadow-sm">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-base font-black text-slate-900 dark:text-white leading-tight">
              Cosmopolitan International Academy
            </h1>
            <p className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
              Candidate Computer-Based Test (CBT) Portal
            </p>
          </div>
        </div>

        {currentStudent ? (
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex flex-col text-right">
              <span className="text-xs font-black text-slate-900 dark:text-white">
                {currentStudent.name}
              </span>
              <span className="text-[10px] text-slate-500 font-bold">
                {currentStudent.className} &bull; {currentStudent.section} &bull; Roll: {currentStudent.rollNo}
              </span>
            </div>
            <img
              src={currentStudent.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentStudent.name}`}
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
            <span>Secure Candidate Session</span>
          </div>
        )}
      </header>

      {/* ── BODY VIEW ── */}
      {!currentStudent ? (
        /* ═══════════════════════════════════════════════════
           CANDIDATE LOGIN SCREEN
           ═══════════════════════════════════════════════════ */
        <main className="flex-1 flex items-center justify-center p-4 sm:p-8 animate-in fade-in duration-300">
          <div className="w-full max-w-xl space-y-6">
            
            {/* Quick Demo Student Picker */}
            <div className="bg-gradient-to-r from-indigo-50/80 via-white to-purple-50/80 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800 border border-indigo-200 dark:border-slate-700 rounded-3xl p-6 shadow-md space-y-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  Fast 1-Click Candidate Login (Select Student by Class)
                </h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Click any registered student below to immediately view the exams assigned specifically to their class:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {MOCK_STUDENTS.map(student => (
                  <button
                    key={student.admissionNo}
                    type="button"
                    onClick={() => handleQuickLogin(student)}
                    className="flex items-center gap-3 p-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-indigo-500 hover:shadow-md transition-all text-left cursor-pointer group"
                  >
                    <img
                      src={student.avatar}
                      alt={student.name}
                      className="w-10 h-10 rounded-full border border-slate-200 group-hover:scale-105 transition-transform shrink-0"
                    />
                    <div className="min-w-0">
                      <span className="font-extrabold text-xs text-slate-900 dark:text-white block truncate group-hover:text-indigo-600">
                        {student.name}
                      </span>
                      <span className="text-[10px] text-slate-500 font-bold block">
                        {student.className} &bull; {student.section} (Roll: {student.rollNo})
                      </span>
                      <span className="text-[9px] font-black text-indigo-600 dark:text-indigo-400 block">
                        {student.admissionNo}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Student Entry Form */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-md space-y-5">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
                <h2 className="text-base font-black text-slate-900 dark:text-white">
                  Or Sign In with Candidate Credentials
                </h2>
                <p className="text-xs text-slate-400">
                  Enter student admission details to access assigned online tests.
                </p>
              </div>

              <form onSubmit={handleCustomLogin} className="space-y-4 text-xs font-semibold text-slate-700 dark:text-slate-200">
                <div className="space-y-1">
                  <label className="text-slate-600 dark:text-slate-400 font-bold">Candidate Full Name *</label>
                  <input
                    type="text"
                    placeholder="e.g. Rohan Gupta"
                    value={candidateName}
                    onChange={e => setCandidateName(e.target.value)}
                    className="w-full px-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl font-bold bg-white dark:bg-slate-800 outline-none focus:border-indigo-500 text-slate-900 dark:text-white"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-slate-600 dark:text-slate-400 font-bold">Admission / Scholar No. *</label>
                    <input
                      type="text"
                      placeholder="e.g. ADM-2026-101"
                      value={admissionNo}
                      onChange={e => setAdmissionNo(e.target.value)}
                      className="w-full px-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl font-bold bg-white dark:bg-slate-800 outline-none focus:border-indigo-500 text-slate-900 dark:text-white"
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-slate-600 dark:text-slate-400 font-bold">Roll Number</label>
                    <input
                      type="text"
                      placeholder="e.g. 12"
                      value={rollNo}
                      onChange={e => setRollNo(e.target.value)}
                      className="w-full px-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl font-bold bg-white dark:bg-slate-800 outline-none focus:border-indigo-500 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-slate-600 dark:text-slate-400 font-bold">Candidate Class *</label>
                    <select
                      value={selectedClass}
                      onChange={e => setSelectedClass(e.target.value)}
                      className="w-full px-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl font-bold bg-white dark:bg-slate-800 outline-none text-slate-900 dark:text-white focus:border-indigo-500"
                    >
                      {ALL_CLASSES.map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-slate-600 dark:text-slate-400 font-bold">Section *</label>
                    <select
                      value={selectedSection}
                      onChange={e => setSelectedSection(e.target.value)}
                      className="w-full px-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl font-bold bg-white dark:bg-slate-800 outline-none text-slate-900 dark:text-white focus:border-indigo-500"
                    >
                      {['Section A', 'Section B', 'Section C', 'Section D'].map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full py-3 bg-[#4338ca] hover:bg-indigo-700 text-white rounded-xl font-black text-sm shadow-md transition-all active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>Proceed to Examination Dashboard</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            </div>
          </div>
        </main>
      ) : (
        /* ═══════════════════════════════════════════════════
           CANDIDATE DASHBOARD (CLASS FILTERED)
           ═══════════════════════════════════════════════════ */
        <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-8 space-y-6 animate-in fade-in duration-300">
          
          {/* Candidate Profile Highlight Card */}
          <div className="bg-gradient-to-r from-[#4338ca] to-[#3730a3] text-white rounded-3xl p-6 sm:p-8 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <img
                src={currentStudent.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentStudent.name}`}
                alt={currentStudent.name}
                className="w-16 h-16 rounded-2xl border-2 border-white/30 bg-white/10 shrink-0"
              />
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl sm:text-2xl font-black">
                    {currentStudent.name}
                  </h2>
                  <span className="bg-white/20 text-white text-[11px] font-black px-2.5 py-0.5 rounded-full">
                    {currentStudent.className}
                  </span>
                </div>
                <p className="text-indigo-200 text-xs font-semibold mt-1">
                  Admission No: <span className="font-bold text-white">{currentStudent.admissionNo}</span> &bull; Section: <span className="font-bold text-white">{currentStudent.section}</span> &bull; Roll: <span className="font-bold text-white">{currentStudent.rollNo}</span>
                </p>
                <div className="flex items-center gap-2 mt-2 text-[11px] text-emerald-300 font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Enrolled &bull; Showing Assessments strictly for {currentStudent.className}</span>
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
                    ? 'bg-[#4338ca] text-white shadow-sm'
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
                    ? 'bg-[#4338ca] text-white shadow-sm'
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
                            <span className="px-2.5 py-0.5 rounded text-[10px] font-black bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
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
                        href={`/exam/attempt?id=${quiz.id}`}
                        className="w-full py-3 bg-[#4338ca] hover:bg-indigo-700 text-white rounded-xl font-black text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99]"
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
