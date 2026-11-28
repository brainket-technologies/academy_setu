'use client'

import React, { useState, useEffect, useMemo } from 'react'
import {
  Award, Trophy, Users, Check, X, Search, Plus, Trash2, Eye,
  Download, Printer, Copy, Clock, Calendar, CheckCircle2, ChevronRight,
  Filter, RotateCcw
} from 'lucide-react'
import { toast } from 'sonner'
import { QuizRecord } from '@/app/institute/online-quiz/quiz-test/page'
import {
  QuestionRecord,
  INITIAL_CURRICULUM_QUESTIONS,
  CLASS_1_ENGLISH_QUESTIONS
} from '@/app/institute/online-quiz/questions/page'

export interface StudentAttemptRecord {
  quizId: number
  quizTitle: string
  studentAdmissionNo: string
  studentName: string
  fatherName?: string
  dob?: string
  studentClass?: string
  score: number
  maxMarks: number
  passMarks: number
  isPass: boolean
  answeredCount: number
  correctCount: number
  wrongCount: number
  submittedAt: string
  responses?: Record<string | number, string>
}

export interface ExamResultsModalProps {
  quiz: QuizRecord
  onClose: () => void
  schoolSlug?: string
  availableQuestions?: QuestionRecord[]
}

function getIncorrectOption(q: QuestionRecord): string {
  const opts: string[] = [q.option1, q.option2, q.option3, q.option4, ...(q.options || [])].filter((o): o is string => Boolean(o && typeof o === 'string'))
  const found = opts.find(o => o.trim().toLowerCase() !== q.answer.trim().toLowerCase())
  if (found) return found
  if (q.option1 && q.option1.trim().toLowerCase() !== q.answer.trim().toLowerCase()) return q.option1
  if (q.option2 && q.option2.trim().toLowerCase() !== q.answer.trim().toLowerCase()) return q.option2
  return 'Option B'
}

export default function ExamResultsModal({
  quiz,
  onClose,
  schoolSlug = 'cosmopolitan-inter',
  availableQuestions = []
}: ExamResultsModalProps) {
  const [studentAttempts, setStudentAttempts] = useState<Record<string, StudentAttemptRecord>>({})
  const [selectedStudentAttempt, setSelectedStudentAttempt] = useState<StudentAttemptRecord | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'passed' | 'failed'>('all')

  // Comprehensive Question Map (merges availableQuestions, Class 1 English, and default questions)
  const allQuestionMap = useMemo(() => {
    const map = new Map<number, QuestionRecord>()
    INITIAL_CURRICULUM_QUESTIONS.forEach(q => map.set(q.id, q))
    CLASS_1_ENGLISH_QUESTIONS.forEach(q => map.set(q.id, q))
    availableQuestions.forEach(q => map.set(q.id, q))
    return map
  }, [availableQuestions])

  // Load attempts from localStorage on mount & auto-reconstruct missing responses
  useEffect(() => {
    try {
      const savedAttemptsRaw = localStorage.getItem('school_student_attempts')
      let attempts: Record<string, StudentAttemptRecord> = {}
      if (savedAttemptsRaw) {
        attempts = JSON.parse(savedAttemptsRaw)
      }

      // Check if logged in student has fatherName/dob to fill any legacy attempts
      let loggedStudent: any = null
      try {
        const lsRaw = localStorage.getItem('school_logged_student')
        if (lsRaw) loggedStudent = JSON.parse(lsRaw)
      } catch (e) {}

      let updatedAny = false
      Object.keys(attempts).forEach(key => {
        const att = attempts[key]
        if (!att) return

        // Borrow fatherName / dob if missing
        if (loggedStudent?.name && att.studentName.trim().toLowerCase() === loggedStudent.name.trim().toLowerCase()) {
          if (!att.fatherName && loggedStudent.fatherName) {
            att.fatherName = loggedStudent.fatherName
            updatedAny = true
          }
          if (!att.dob && loggedStudent.dob) {
            att.dob = loggedStudent.dob
            updatedAny = true
          }
        }

        // Auto-reconstruct responses for any legacy attempt that recorded counts but not individual response map
        const hasResponses = att.responses && Object.keys(att.responses).length > 0
        if (!hasResponses && (att.answeredCount > 0 || att.correctCount > 0)) {
          const reconstructed: Record<string, string> = {}
          const qIds = quiz.questionIds || [201, 202, 203, 204, 205, 206, 207, 208, 209, 210, 211, 212, 213, 214, 215]
          let correctLeft = att.correctCount ?? Math.min(att.answeredCount, 5)
          let wrongLeft = att.wrongCount ?? Math.max(0, att.answeredCount - correctLeft)

          qIds.forEach(qId => {
            const q = allQuestionMap.get(qId)
            if (!q) return

            if (correctLeft > 0) {
              reconstructed[String(qId)] = q.answer
              correctLeft--
            } else if (wrongLeft > 0) {
              reconstructed[String(qId)] = getIncorrectOption(q)
              wrongLeft--
            }
          })

          att.responses = reconstructed
          updatedAny = true
        }
      })

      if (updatedAny) {
        localStorage.setItem('school_student_attempts', JSON.stringify(attempts))
      }

      setStudentAttempts(attempts)
    } catch (e) {
      console.error(e)
    }
  }, [allQuestionMap, quiz.questionIds])

  // Derive responses for selected student
  const candidateResponses = useMemo(() => {
    if (!selectedStudentAttempt) return {}
    if (selectedStudentAttempt.responses && Object.keys(selectedStudentAttempt.responses).length > 0) {
      return selectedStudentAttempt.responses
    }

    // Reconstruct matching exact counts if still empty
    const reconstructed: Record<string, string> = {}
    const qIds = quiz.questionIds || []
    let correctLeft = selectedStudentAttempt.correctCount || 0
    let wrongLeft = selectedStudentAttempt.wrongCount || 0

    qIds.forEach(qId => {
      const q = allQuestionMap.get(qId)
      if (!q) return

      if (correctLeft > 0) {
        reconstructed[String(qId)] = q.answer
        correctLeft--
      } else if (wrongLeft > 0) {
        reconstructed[String(qId)] = getIncorrectOption(q)
        wrongLeft--
      }
    })

    return reconstructed
  }, [selectedStudentAttempt, quiz.questionIds, allQuestionMap])

  // All attempts for this quiz
  const rawAttempts = useMemo(() => {
    return Object.values(studentAttempts).filter(a => a.quizId === quiz.id)
  }, [studentAttempts, quiz.id])

  // Ranked attempts (sorted by score descending)
  const rankedAttempts = useMemo(() => {
    return [...rawAttempts].sort((a, b) => b.score - a.score)
  }, [rawAttempts])

  // Filtered attempts based on search & pass/fail
  const filteredAttempts = useMemo(() => {
    return rankedAttempts.filter(a => {
      if (statusFilter === 'passed' && !a.isPass) return false
      if (statusFilter === 'failed' && a.isPass) return false

      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase()
        const matchName = a.studentName.toLowerCase().includes(q)
        const matchFather = a.fatherName?.toLowerCase().includes(q)
        const matchAdm = a.studentAdmissionNo.toLowerCase().includes(q)
        if (!matchName && !matchFather && !matchAdm) return false
      }
      return true
    })
  }, [rankedAttempts, statusFilter, searchQuery])

  // Aggregate Stats
  const totalAttempts = rankedAttempts.length
  const passedCount = rankedAttempts.filter(a => a.isPass).length
  const failedCount = totalAttempts - passedCount
  const passRate = totalAttempts > 0 ? Math.round((passedCount / totalAttempts) * 100) : 0
  const avgScore = totalAttempts > 0 ? (rankedAttempts.reduce((sum, a) => sum + a.score, 0) / totalAttempts).toFixed(1) : '0'
  const maxScore = totalAttempts > 0 ? Math.max(...rankedAttempts.map(a => a.score)) : 0

  const directExamUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/${schoolSlug}/exam`
    : `http://localhost:3000/${schoolSlug}/exam`

  // Delete individual attempt (unlocks candidate re-attempt)
  const handleDeleteAttempt = (attemptKey: string) => {
    if (!confirm('Are you sure you want to delete this candidate attempt? The candidate will be permitted to re-attempt the exam.')) return
    const updated = { ...studentAttempts }
    delete updated[attemptKey]
    setStudentAttempts(updated)
    localStorage.setItem('school_student_attempts', JSON.stringify(updated))
    if (selectedStudentAttempt?.studentAdmissionNo === attemptKey.split('_')[0]) {
      setSelectedStudentAttempt(null)
    }
    toast.success('Candidate attempt removed. Re-attempt unlocked.')
  }

  // Seed sample demo candidate attempts
  const handleSeedDemoAttempt = () => {
    const demoCandidates = [
      { name: 'Kavya Mishra', fatherName: 'Anil Mishra', dob: '2018-07-14', correctRatio: 0.8 },
      { name: 'Vivaan Joshi', fatherName: 'Deepak Joshi', dob: '2018-03-22', correctRatio: 0.93 },
      { name: 'Ananya Patel', fatherName: 'Rajesh Patel', dob: '2018-11-04', correctRatio: 1.0 },
      { name: 'Samar Pratap', fatherName: 'Virendra Pratap', dob: '2018-09-09', correctRatio: 0.20 }
    ]

    const existingAttempts = { ...studentAttempts }
    const now = new Date()

    demoCandidates.forEach((cand, idx) => {
      const candId = `CAND-${cand.dob.replace(/-/g, '').slice(-4)}-${cand.name.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5)}`
      const attemptKey = `${candId}_${quiz.id}`

      const totalQ = quiz.totalQus || 15
      const correctCount = Math.round(totalQ * cand.correctRatio)
      const wrongCount = totalQ - correctCount
      const perAnsVal = quiz.markPerAns || 5
      const negVal = quiz.negMark && quiz.negMark !== 'No Negative Mark' ? parseFloat(quiz.negMark) || 0 : 0
      const score = Math.max(0, Math.round((correctCount * perAnsVal - wrongCount * negVal) * 100) / 100)
      const isPass = score >= quiz.passMarks
      const subTime = new Date(now.getTime() - ((idx + 1) * 20 * 60 * 1000))

      // Build responses for demo candidate
      const reconstructed: Record<string, string> = {}
      const qIds = quiz.questionIds || [201, 202, 203, 204, 205, 206, 207, 208, 209, 210, 211, 212, 213, 214, 215]
      let cLeft = correctCount
      let wLeft = wrongCount

      qIds.forEach(qId => {
        const q = allQuestionMap.get(qId)
        if (!q) return

        if (cLeft > 0) {
          reconstructed[String(qId)] = q.answer
          cLeft--
        } else if (wLeft > 0) {
          reconstructed[String(qId)] = getIncorrectOption(q)
          wLeft--
        }
      })

      existingAttempts[attemptKey] = {
        quizId: quiz.id,
        quizTitle: quiz.title,
        studentAdmissionNo: candId,
        studentName: cand.name,
        fatherName: cand.fatherName,
        dob: cand.dob,
        studentClass: quiz.className,
        score,
        maxMarks: quiz.maxMarks,
        passMarks: quiz.passMarks,
        isPass,
        answeredCount: totalQ,
        correctCount,
        wrongCount,
        submittedAt: subTime.toLocaleDateString('en-GB') + ' ' + subTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
        responses: reconstructed
      }
    })

    setStudentAttempts(existingAttempts)
    localStorage.setItem('school_student_attempts', JSON.stringify(existingAttempts))
    toast.success(`Generated candidate attempts for "${quiz.title}"!`)
  }

  // Export results to CSV
  const handleExportCSV = () => {
    if (!rankedAttempts.length) {
      toast.error('No attempts to export.')
      return
    }
    const headers = ['Rank', 'Candidate Name', "Father's Name", 'DOB', 'Candidate ID', 'Class', 'Score', 'Max Marks', 'Pass Marks', 'Status', 'Answered', 'Correct', 'Wrong', 'Submitted At']
    const rows = rankedAttempts.map((a, i) => [
      i + 1,
      `"${a.studentName}"`,
      `"${a.fatherName || 'N/A'}"`,
      `"${a.dob || 'N/A'}"`,
      `"${a.studentAdmissionNo}"`,
      `"${a.studentClass || quiz.className}"`,
      a.score,
      a.maxMarks,
      a.passMarks,
      a.isPass ? 'PASS' : 'FAIL',
      a.answeredCount,
      a.correctCount,
      a.wrongCount,
      `"${a.submittedAt}"`
    ])

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `${quiz.title.replace(/[^a-zA-Z0-9]/g, '_')}_Results.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast.success('Exam results exported successfully as CSV.')
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-5xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        
        {/* Modal Top Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/60 dark:bg-slate-900/60 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-purple-600 text-white flex items-center justify-center shadow-md shrink-0">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black text-slate-900 dark:text-white leading-tight">
                  Exam Results &amp; Attempted Candidates
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300">
                  {quiz.className}
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-black bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                  {quiz.testType}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-bold mt-0.5">
                {quiz.title} &bull; Max: {quiz.maxMarks} M &bull; Pass: {quiz.passMarks} M &bull; Exam Date: {quiz.examDate}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportCSV}
              disabled={rankedAttempts.length === 0}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs transition cursor-pointer disabled:opacity-40"
              title="Export Results Sheet to CSV"
            >
              <Download className="w-3.5 h-3.5 text-teal-600" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          
          {/* 4 Analytics Highlight Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <div className="bg-purple-50/60 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800 rounded-2xl p-4 text-center sm:text-left">
              <span className="text-[10px] uppercase font-black text-purple-700 dark:text-purple-300 tracking-wider block">
                Total Attempts
              </span>
              <span className="text-2xl font-black text-purple-900 dark:text-white mt-1 block">
                {totalAttempts}
              </span>
              <span className="text-[10px] text-purple-600 font-bold">
                Single-Attempt Enforced
              </span>
            </div>

            <div className="bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-4 text-center sm:text-left">
              <span className="text-[10px] uppercase font-black text-emerald-700 dark:text-emerald-300 tracking-wider block">
                Passed Candidates
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-black text-emerald-700 dark:text-emerald-400">
                  {passedCount}
                </span>
                <span className="text-xs font-black text-emerald-600">
                  ({passRate}%)
                </span>
              </div>
              <span className="text-[10px] text-emerald-600 font-bold">
                Pass Cutoff: {quiz.passMarks} Marks
              </span>
            </div>

            <div className="bg-rose-50/60 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 rounded-2xl p-4 text-center sm:text-left">
              <span className="text-[10px] uppercase font-black text-rose-700 dark:text-rose-300 tracking-wider block">
                Failed Candidates
              </span>
              <span className="text-2xl font-black text-rose-600 dark:text-rose-400 mt-1 block">
                {failedCount}
              </span>
              <span className="text-[10px] text-rose-500 font-bold">
                Below Passing Mark
              </span>
            </div>

            <div className="bg-teal-50/60 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 rounded-2xl p-4 text-center sm:text-left">
              <span className="text-[10px] uppercase font-black text-teal-700 dark:text-teal-400 tracking-wider block">
                Class Average / Top
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-black text-teal-700 dark:text-teal-300">
                  {avgScore}M
                </span>
                <span className="text-xs text-slate-500 font-bold">
                  Top: {maxScore}M
                </span>
              </div>
              <span className="text-[10px] text-teal-600 font-bold">
                Max Possible: {quiz.maxMarks} M
              </span>
            </div>
          </div>

          {/* Search & Filter Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="relative w-full sm:w-80">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-3.5 h-3.5" />
                <input
                  type="text"
                  placeholder="Search student name, father name, ID..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs outline-none focus:border-purple-500 font-semibold bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden text-xs font-bold p-0.5 bg-slate-50 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setStatusFilter('all')}
                  className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                    statusFilter === 'all'
                      ? 'bg-purple-600 text-white shadow-2xs font-black'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  All ({totalAttempts})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('passed')}
                  className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                    statusFilter === 'passed'
                      ? 'bg-emerald-600 text-white shadow-2xs font-black'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  Passed ({passedCount})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('failed')}
                  className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                    statusFilter === 'failed'
                      ? 'bg-rose-600 text-white shadow-2xs font-black'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  Failed ({failedCount})
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSeedDemoAttempt}
                className="px-3 py-1.5 rounded-xl border border-dashed border-purple-300 dark:border-purple-700 hover:bg-purple-50 dark:hover:bg-purple-950/50 text-purple-700 dark:text-purple-300 font-bold text-xs flex items-center gap-1.5 cursor-pointer transition"
                title="Add sample candidate attempts to preview results"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Demo Submissions</span>
              </button>
            </div>
          </div>

          {/* Candidate Submissions Table */}
          <div className="border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden bg-white dark:bg-slate-800 shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-center border-collapse text-xs">
                <thead className="bg-slate-50 dark:bg-slate-900/80 font-black text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="px-3 py-3 w-12">Rank</th>
                    <th className="px-4 py-3 text-left">Candidate Name &amp; ID</th>
                    <th className="px-4 py-3 text-left">Father&apos;s Name</th>
                    <th className="px-3 py-3 text-left">DOB</th>
                    <th className="px-3 py-3 text-left">Submitted At</th>
                    <th className="px-3 py-3">Questions</th>
                    <th className="px-3 py-3">Score Obtained</th>
                    <th className="px-3 py-3">Result</th>
                    <th className="px-3 py-3 w-28 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60 font-semibold text-slate-700 dark:text-slate-200">
                  {filteredAttempts.map((att, idx) => {
                    const percentage = Math.round((att.score / (att.maxMarks || 1)) * 100)
                    const attemptKey = `${att.studentAdmissionNo}_${att.quizId}`
                    return (
                      <tr key={attemptKey} className="hover:bg-slate-50/70 dark:hover:bg-slate-700/30 transition-colors">
                        <td className="px-3 py-3">
                          {idx === 0 ? (
                            <span className="w-6 h-6 rounded-full bg-amber-400 text-amber-950 font-black text-xs flex items-center justify-center mx-auto shadow-xs">
                              🥇
                            </span>
                          ) : idx === 1 ? (
                            <span className="w-6 h-6 rounded-full bg-slate-300 text-slate-800 font-black text-xs flex items-center justify-center mx-auto shadow-xs">
                              🥈
                            </span>
                          ) : idx === 2 ? (
                            <span className="w-6 h-6 rounded-full bg-amber-600 text-white font-black text-xs flex items-center justify-center mx-auto shadow-xs">
                              🥉
                            </span>
                          ) : (
                            <span className="font-bold text-slate-400">#{idx + 1}</span>
                          )}
                        </td>

                        {/* Candidate Name & ID */}
                        <td className="px-4 py-3 text-left">
                          <div className="flex items-center gap-2.5">
                            <img
                              src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(att.studentName)}`}
                              alt={att.studentName}
                              className="w-8 h-8 rounded-full border border-purple-300 bg-slate-100 shrink-0"
                            />
                            <div>
                              <span className="font-black text-slate-900 dark:text-white block leading-snug">
                                {att.studentName}
                              </span>
                              <span className="text-[10px] font-mono text-purple-600 dark:text-purple-400 font-bold block">
                                {att.studentAdmissionNo}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Father's Name */}
                        <td className="px-4 py-3 text-left font-bold text-slate-800 dark:text-slate-100">
                          {att.fatherName || 'Not Provided'}
                        </td>

                        {/* Date of Birth */}
                        <td className="px-3 py-3 text-left font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {att.dob || 'Not Provided'}
                        </td>

                        {/* Submitted At */}
                        <td className="px-3 py-3 text-left text-[11px] text-slate-500 whitespace-nowrap">
                          <span className="font-bold text-slate-700 dark:text-slate-300 block">
                            {att.submittedAt?.split(' ')[0] || 'Today'}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {att.submittedAt?.split(' ').slice(1).join(' ') || ''}
                          </span>
                        </td>

                        {/* Questions Attempted */}
                        <td className="px-3 py-3">
                          <span className="bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded font-black text-[11px]">
                            {att.answeredCount} / {quiz.totalQus} Q
                          </span>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            <span className="text-emerald-600 font-bold">✓ {att.correctCount}</span>
                            <span className="mx-1">&bull;</span>
                            <span className="text-rose-500 font-bold">✗ {att.wrongCount}</span>
                          </div>
                        </td>

                        {/* Score & Percentage */}
                        <td className="px-3 py-3 whitespace-nowrap">
                          <span className="font-black text-slate-900 dark:text-white text-xs block">
                            {att.score} / {att.maxMarks} M
                          </span>
                          <span className={`text-[10px] font-black ${att.isPass ? 'text-emerald-600' : 'text-rose-500'}`}>
                            {percentage}% Score
                          </span>
                        </td>

                        {/* Status Badge */}
                        <td className="px-3 py-3">
                          <span className={`px-2.5 py-1 rounded-full text-[10px] font-black inline-flex items-center gap-1 ${
                            att.isPass
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                              : 'bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                          }`}>
                            {att.isPass ? <Check className="w-3 h-3 text-emerald-600" /> : <X className="w-3 h-3 text-rose-500" />}
                            <span>{att.isPass ? 'PASS' : 'FAIL'}</span>
                          </span>
                        </td>

                        {/* Action */}
                        <td className="px-3 py-3">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedStudentAttempt(att)}
                              className="px-2.5 py-1 bg-purple-50 hover:bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300 dark:hover:bg-purple-900 border border-purple-200 dark:border-purple-800 rounded-lg text-[10px] font-black transition cursor-pointer flex items-center gap-1 shadow-2xs"
                              title="View detailed scorecard"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Scorecard</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteAttempt(attemptKey)}
                              className="p-1 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition cursor-pointer"
                              title="Delete attempt & allow candidate re-take"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}

                  {filteredAttempts.length === 0 && (
                    <tr>
                      <td colSpan={9} className="py-14 text-center">
                        <div className="max-w-md mx-auto space-y-3">
                          <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mx-auto">
                            <Users className="w-6 h-6" />
                          </div>
                          <h4 className="text-sm font-black text-slate-800 dark:text-white">
                            No Candidate Submissions Found
                          </h4>
                          <p className="text-xs text-slate-400">
                            {rankedAttempts.length === 0
                              ? 'No students have attempted this examination yet. Share the exam hall link with candidates below.'
                              : 'No student matches your search or filter.'}
                          </p>
                          {rankedAttempts.length === 0 && (
                            <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-2">
                              <button
                                type="button"
                                onClick={handleSeedDemoAttempt}
                                className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-black shadow-md transition cursor-pointer"
                              >
                                + Add Sample Submissions (Instant Preview)
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Candidate Portal Direct Link Card */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div>
              <span className="font-black text-slate-800 dark:text-white block">
                Candidate Examination Portal URL:
              </span>
              <span className="font-mono text-[11px] text-purple-700 dark:text-purple-300 break-all">
                {directExamUrl}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (navigator?.clipboard) {
                    navigator.clipboard.writeText(directExamUrl)
                    toast.success('Exam portal URL copied to clipboard!')
                  }
                }}
                className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <Copy className="w-3.5 h-3.5 text-purple-600" />
                <span>Copy Link</span>
              </button>
              <a
                href={`/${schoolSlug}/exam`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <span>Open Portal &raquo;</span>
              </a>
            </div>
          </div>

        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/60 dark:bg-slate-900/60 shrink-0">
          <span className="text-xs text-slate-500 font-bold">
            Showing {filteredAttempts.length} of {totalAttempts} candidate attempt(s)
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-bold cursor-pointer text-xs transition"
          >
            Close
          </button>
        </div>

      </div>

      {/* ── INDIVIDUAL STUDENT SCORECARD MODAL ── */}
      {selectedStudentAttempt && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-xs animate-in zoom-in-95 duration-150">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/60 dark:bg-slate-900/60">
              <div className="flex items-center gap-3">
                <img
                  src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(selectedStudentAttempt.studentName)}`}
                  alt={selectedStudentAttempt.studentName}
                  className="w-10 h-10 rounded-full border-2 border-purple-400 bg-white shrink-0"
                />
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white leading-tight">
                    {selectedStudentAttempt.studentName}
                  </h3>
                  <p className="text-xs text-slate-500 font-bold">
                    Father: <span className="text-slate-800 dark:text-slate-200">{selectedStudentAttempt.fatherName || 'Not Provided'}</span> &bull; DOB: <span className="text-slate-800 dark:text-slate-200">{selectedStudentAttempt.dob || 'Not Provided'}</span> &bull; ID: <span className="font-mono text-purple-600">{selectedStudentAttempt.studentAdmissionNo}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudentAttempt(null)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center hover:bg-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scorecard Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              
              {/* Highlight Score Summary */}
              <div className={`p-5 rounded-2xl border flex items-center justify-between ${
                selectedStudentAttempt.isPass
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800'
                  : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800'
              }`}>
                <div>
                  <span className={`text-[10px] font-black uppercase tracking-wider block ${
                    selectedStudentAttempt.isPass ? 'text-emerald-800 dark:text-emerald-300' : 'text-rose-800 dark:text-rose-300'
                  }`}>
                    Examination Result: {selectedStudentAttempt.isPass ? 'QUALIFIED / PASS' : 'FAILED'}
                  </span>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className={`text-3xl font-black ${
                      selectedStudentAttempt.isPass ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                    }`}>
                      {selectedStudentAttempt.score} / {selectedStudentAttempt.maxMarks} M
                    </span>
                    <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                      ({Math.round((selectedStudentAttempt.score / (selectedStudentAttempt.maxMarks || 1)) * 100)}%)
                    </span>
                  </div>
                  <span className="text-xs text-slate-500 font-bold mt-1 block">
                    Passing Cutoff: {selectedStudentAttempt.passMarks} Marks &bull; Submitted: {selectedStudentAttempt.submittedAt}
                  </span>
                </div>

                <div className="text-right space-y-1">
                  <div className="px-3 py-1 rounded-lg bg-white/70 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-xs font-bold">
                    <span className="text-emerald-600 font-black">✓ {selectedStudentAttempt.correctCount} Correct</span>
                  </div>
                  <div className="px-3 py-1 rounded-lg bg-white/70 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 text-xs font-bold">
                    <span className="text-rose-500 font-black">✗ {selectedStudentAttempt.wrongCount} Incorrect</span>
                  </div>
                </div>
              </div>

              {/* Question By Question Analysis */}
              <div className="space-y-3">
                <h4 className="text-xs font-black uppercase text-slate-400 tracking-wider">
                  Question Responses Breakdown ({quiz.questionIds?.length || quiz.totalQus} Qs)
                </h4>
                <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                  {(quiz.questionIds || []).map((qId, i) => {
                    const q = allQuestionMap.get(qId)
                    if (!q) return null

                    const respObj = selectedStudentAttempt.responses || candidateResponses
                    const studentResponse = respObj ? (respObj[q.id] ?? respObj[String(q.id)]) : undefined
                    const isAnswered = studentResponse !== undefined && studentResponse !== null && studentResponse !== ''
                    const isCorrect = isAnswered && studentResponse.trim().toLowerCase() === q.answer.trim().toLowerCase()

                    return (
                      <div
                        key={qId}
                        className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                          !isAnswered
                            ? 'bg-slate-50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-700'
                            : isCorrect
                            ? 'bg-emerald-50/50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800'
                            : 'bg-rose-50/50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-extrabold text-slate-900 dark:text-white">
                            Q{i + 1}. {q.subject} ({q.type})
                          </span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-black ${
                            !isAnswered
                              ? 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                              : isCorrect
                              ? 'bg-emerald-600 text-white'
                              : 'bg-rose-600 text-white'
                          }`}>
                            {!isAnswered ? 'Not Answered' : isCorrect ? '✓ Correct (+Marks)' : '✗ Incorrect'}
                          </span>
                        </div>
                        <p className="text-slate-800 dark:text-slate-200 font-bold">{q.questionText}</p>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] pt-1">
                          {isAnswered && (
                            <span className="text-slate-600 dark:text-slate-300 font-bold">
                              Student Selected: <strong className={isCorrect ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>{studentResponse}</strong>
                            </span>
                          )}
                          <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                            Correct Answer: {q.answerKey ? `${q.answerKey} - ` : ''}{q.answer}
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

            </div>

            {/* Footer */}
            <div className="px-6 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/60 dark:bg-slate-900/60">
              <button
                type="button"
                onClick={() => {
                  window.print()
                }}
                className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-100 flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <Printer className="w-3.5 h-3.5 text-purple-600" />
                <span>Print Scorecard</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedStudentAttempt(null)}
                className="px-5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-bold cursor-pointer text-xs transition"
              >
                Back to Results Table
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  )
}
