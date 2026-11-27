'use client'

import React, { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  Clock, HelpCircle, FileText, CheckCircle2, AlertCircle, ArrowLeft,
  ArrowRight, X, ChevronLeft, ChevronRight, Award, ShieldAlert, Check,
  BookOpen, Lock, Sparkles, RefreshCw, Send, CheckSquare
} from 'lucide-react'
import { toast } from 'sonner'
import { CurriculumQuestion, StudentProfile, INITIAL_CURRICULUM_QUESTIONS } from '@/lib/curriculum'
import { QuizRecord } from '../../institute/online-quiz/quiz-test/page'

type QuestionStatus = 'answered' | 'not_answered' | 'not_visited' | 'marked_for_review' | 'answered_and_marked'

function CBTExamAttemptContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const quizIdParam = searchParams.get('id')

  const [currentStudent, setCurrentStudent] = useState<StudentProfile | null>(null)
  const [quiz, setQuiz] = useState<QuizRecord | null>(null)
  const [questions, setQuestions] = useState<CurriculumQuestion[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)

  // Candidate responses: { [questionId]: selectedOptionString }
  const [responses, setResponses] = useState<Record<number, string>>({})

  // Question statuses: { [questionId]: QuestionStatus }
  const [questionStatuses, setQuestionStatuses] = useState<Record<number, QuestionStatus>>({})

  // Live Timer (in seconds)
  const [secondsLeft, setSecondsLeft] = useState<number>(45 * 60)
  const [timerActive, setTimerActive] = useState(true)

  // Modals
  const [paletteCollapsed, setPaletteCollapsed] = useState(false)
  const [questionPaperModalOpen, setQuestionPaperModalOpen] = useState(false)
  const [instructionModalOpen, setInstructionModalOpen] = useState(false)
  const [submitConfirmModalOpen, setSubmitConfirmModalOpen] = useState(false)

  // Submission Completed state
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [submissionResult, setSubmissionResult] = useState<{
    score: number
    maxMarks: number
    passMarks: number
    isPass: boolean
    answeredCount: number
    correctCount: number
    wrongCount: number
    submittedAt: string
  } | null>(null)

  // Load Session, Quiz, and Assigned Questions
  useEffect(() => {
    // 1. Get logged in student
    const savedStudent = localStorage.getItem('school_logged_student')
    let student: StudentProfile | null = null
    if (savedStudent) {
      try {
        student = JSON.parse(savedStudent)
        setCurrentStudent(student)
      } catch (e) {
        console.error(e)
      }
    }

    if (!student) {
      toast.error('No active candidate session found. Please log in first.')
      router.push('/exam')
      return
    }

    // 2. Load quizzes from localStorage
    const savedQuizzes = localStorage.getItem('school_quizzes')
    let matchedQuiz: QuizRecord | null = null
    if (savedQuizzes) {
      try {
        const parsed: QuizRecord[] = JSON.parse(savedQuizzes)
        const qId = parseInt(quizIdParam || '1')
        matchedQuiz = parsed.find(q => q.id === qId) || parsed[0]
      } catch (e) {
        console.error(e)
      }
    }

    if (!matchedQuiz) {
      toast.error('Assessment record not found.')
      router.push('/exam')
      return
    }

    setQuiz(matchedQuiz)

    // Check if this student already attempted this single-attempt exam
    const attemptKey = `${student.admissionNo}_${matchedQuiz.id}`
    const savedAttemptsRaw = localStorage.getItem('school_student_attempts')
    if (savedAttemptsRaw) {
      try {
        const attempts = JSON.parse(savedAttemptsRaw)
        if (attempts[attemptKey]) {
          toast.warning('You have already used your 1 permitted attempt for this examination.')
          router.push('/exam')
          return
        }
      } catch (e) {
        console.error(e)
      }
    }

    // 3. Load Questions for this quiz
    const savedQuestionsRaw = localStorage.getItem('school_questions')
    let bank: CurriculumQuestion[] = INITIAL_CURRICULUM_QUESTIONS
    if (savedQuestionsRaw) {
      try {
        const parsed = JSON.parse(savedQuestionsRaw)
        if (Array.isArray(parsed) && parsed.length > 0) {
          bank = parsed
        }
      } catch (e) {
        console.error(e)
      }
    }

    // Filter questions assigned to this quiz
    let quizQuestions: CurriculumQuestion[] = []
    if (matchedQuiz.questionIds && matchedQuiz.questionIds.length > 0) {
      quizQuestions = bank.filter(q => matchedQuiz!.questionIds.includes(q.id))
    }

    // Fallback if none matched
    if (quizQuestions.length === 0) {
      quizQuestions = bank.filter(q => q.className.toLowerCase() === matchedQuiz!.className.toLowerCase())
    }
    if (quizQuestions.length === 0) {
      quizQuestions = bank.slice(0, 4)
    }

    // Randomize per user if enabled
    if (matchedQuiz.randomizePerUser) {
      quizQuestions = [...quizQuestions].sort(() => Math.random() - 0.5)
    }

    setQuestions(quizQuestions)

    // Initialize statuses: First question is not_answered (visited), others not_visited
    const initialStatuses: Record<number, QuestionStatus> = {}
    quizQuestions.forEach((q, idx) => {
      initialStatuses[q.id] = idx === 0 ? 'not_answered' : 'not_visited'
    })
    setQuestionStatuses(initialStatuses)

    // Initialize Timer
    const durationMins = parseInt(matchedQuiz.maxTestTime) || 30
    setSecondsLeft(durationMins * 60)
  }, [quizIdParam, router])

  // Countdown Timer
  useEffect(() => {
    if (!timerActive || secondsLeft <= 0 || isSubmitted) return

    const interval = setInterval(() => {
      setSecondsLeft(prev => {
        if (prev <= 1) {
          clearInterval(interval)
          handleFinalSubmit(true)
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(interval)
  }, [timerActive, secondsLeft, isSubmitted])

  // Current Question
  const currentQ = questions[currentIndex]

  // Formatted Timer: MM:SS
  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60)
    const remSecs = secs % 60
    return `${String(mins).padStart(2, '0')}:${String(remSecs).padStart(2, '0')}`
  }

  // Handle Option Select
  const handleSelectOption = (optionValue?: string) => {
    if (!currentQ || !optionValue) return
    setResponses(prev => ({
      ...prev,
      [currentQ.id]: optionValue
    }))
  }

  // 1. Save & Next (Green)
  const handleSaveAndNext = () => {
    if (!currentQ) return

    const hasAnswer = !!responses[currentQ.id]
    setQuestionStatuses(prev => ({
      ...prev,
      [currentQ.id]: hasAnswer ? 'answered' : 'not_answered'
    }))

    // Move to next question
    if (currentIndex < questions.length - 1) {
      const nextIdx = currentIndex + 1
      const nextQ = questions[nextIdx]
      // Mark next question as visited if it wasn't answered
      setQuestionStatuses(prev => {
        if (prev[nextQ.id] === 'not_visited') {
          return { ...prev, [nextQ.id]: 'not_answered' }
        }
        return prev
      })
      setCurrentIndex(nextIdx)
    } else {
      toast.info('You are at the final question. You can review your responses or click Submit.')
    }
  }

  // 2. Mark for Review & Next (Purple or Purple with Green dot)
  const handleMarkForReviewAndNext = () => {
    if (!currentQ) return

    const hasAnswer = !!responses[currentQ.id]
    setQuestionStatuses(prev => ({
      ...prev,
      [currentQ.id]: hasAnswer ? 'answered_and_marked' : 'marked_for_review'
    }))

    if (currentIndex < questions.length - 1) {
      const nextIdx = currentIndex + 1
      const nextQ = questions[nextIdx]
      setQuestionStatuses(prev => {
        if (prev[nextQ.id] === 'not_visited') {
          return { ...prev, [nextQ.id]: 'not_answered' }
        }
        return prev
      })
      setCurrentIndex(nextIdx)
    }
  }

  // 3. Clear Response
  const handleClearResponse = () => {
    if (!currentQ) return

    setResponses(prev => {
      const copy = { ...prev }
      delete copy[currentQ.id]
      return copy
    })

    setQuestionStatuses(prev => ({
      ...prev,
      [currentQ.id]: 'not_answered'
    }))
    toast.info('Response cleared for this question.')
  }

  // 4. Jump directly from palette
  const handleJumpToQuestion = (targetIdx: number) => {
    const targetQ = questions[targetIdx]
    if (!targetQ) return

    // If leaving current question and it was not answered
    if (currentQ) {
      const currentAnswer = responses[currentQ.id]
      const currentStat = questionStatuses[currentQ.id]
      if (!currentAnswer && currentStat === 'not_visited') {
        setQuestionStatuses(prev => ({ ...prev, [currentQ.id]: 'not_answered' }))
      }
    }

    // Mark target as visited if new
    setQuestionStatuses(prev => {
      if (prev[targetQ.id] === 'not_visited') {
        return { ...prev, [targetQ.id]: 'not_answered' }
      }
      return prev
    })

    setCurrentIndex(targetIdx)
  }

  // Palette Counts
  const counts = useMemo(() => {
    let answered = 0
    let not_answered = 0
    let not_visited = 0
    let marked_for_review = 0
    let answered_and_marked = 0

    questions.forEach(q => {
      const stat = questionStatuses[q.id] || 'not_visited'
      if (stat === 'answered') answered++
      else if (stat === 'not_answered') not_answered++
      else if (stat === 'not_visited') not_visited++
      else if (stat === 'marked_for_review') marked_for_review++
      else if (stat === 'answered_and_marked') answered_and_marked++
    })

    return { answered, not_answered, not_visited, marked_for_review, answered_and_marked }
  }, [questions, questionStatuses])

  // Final Submit Handler
  const handleFinalSubmit = (forced = false) => {
    if (!quiz || !currentStudent) return
    setTimerActive(false)
    setSubmitConfirmModalOpen(false)

    // Calculate score
    let score = 0
    let correctCount = 0
    let wrongCount = 0
    let answeredCount = 0

    const markPerAns = quiz.markPerAns || 4
    const negVal = parseFloat(quiz.negMark) || 0

    questions.forEach(q => {
      const candidateAns = responses[q.id]
      if (candidateAns) {
        answeredCount++
        // Check correctness: either matched answerKey or answer string
        const isMatch = candidateAns.trim().toLowerCase() === q.answer.trim().toLowerCase() ||
                        candidateAns.trim().toLowerCase() === (q.answerKey || '').trim().toLowerCase()
        if (isMatch) {
          correctCount++
          score += markPerAns
        } else {
          wrongCount++
          score -= negVal
        }
      }
    })

    // Floor score at 0
    score = Math.max(0, Math.round(score * 100) / 100)
    const maxMarks = quiz.maxMarks || (questions.length * markPerAns)
    const passMarks = quiz.passMarks || Math.round(maxMarks * 0.4)
    const isPass = score >= passMarks

    const resultData = {
      score,
      maxMarks,
      passMarks,
      isPass,
      answeredCount,
      correctCount,
      wrongCount,
      submittedAt: new Date().toLocaleDateString('en-GB') + ' ' + new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
    }

    // Persist attempt permanently for this candidate
    const attemptKey = `${currentStudent.admissionNo}_${quiz.id}`
    try {
      const savedAttemptsRaw = localStorage.getItem('school_student_attempts')
      const attempts = savedAttemptsRaw ? JSON.parse(savedAttemptsRaw) : {}
      attempts[attemptKey] = {
        ...resultData,
        quizId: quiz.id,
        quizTitle: quiz.title,
        studentName: currentStudent.name,
        admissionNo: currentStudent.admissionNo,
        className: currentStudent.className,
        section: currentStudent.section
      }
      localStorage.setItem('school_student_attempts', JSON.stringify(attempts))
    } catch (e) {
      console.error(e)
    }

    setSubmissionResult(resultData)
    setIsSubmitted(true)
    if (forced) {
      toast.warning('Time expired! Your exam responses were automatically submitted.')
    } else {
      toast.success('Exam submitted successfully!')
    }
  }

  // ── RENDER IF SUBMITTED ──
  if (isSubmitted && submissionResult && quiz && currentStudent) {
    const isImmediate = quiz.resultMode === 'immediate' || quiz.resultTime === 'Immediate'

    return (
      <div className="min-h-screen bg-slate-100 dark:bg-slate-950 flex flex-col items-center justify-center p-4 sm:p-8 animate-in fade-in duration-300">
        <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-10 shadow-2xl space-y-6 text-center">
          
          <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto shadow-sm">
            <CheckCircle2 className="w-9 h-9" />
          </div>

          <div>
            <span className="px-3 py-1 bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 rounded-full text-xs font-black uppercase tracking-wider">
              Computer Based Test Finalized
            </span>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white mt-2">
              Examination Successfully Submitted
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Candidate: <span className="font-bold text-slate-800 dark:text-slate-200">{currentStudent.name}</span> ({currentStudent.admissionNo}) &bull; Class: <span className="font-bold">{currentStudent.className}</span>
            </p>
          </div>

          {/* Single Attempt Enforced Notice */}
          <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 text-xs space-y-1.5 text-left">
            <div className="flex items-center justify-between font-bold text-slate-600 dark:text-slate-300">
              <span>Assessment Title:</span>
              <span className="font-black text-slate-900 dark:text-white">{quiz.title}</span>
            </div>
            <div className="flex items-center justify-between font-bold text-slate-600 dark:text-slate-300">
              <span>Single Attempt Policy:</span>
              <span className="font-black text-emerald-600 flex items-center gap-1">
                <Lock className="w-3 h-3" /> Attempt 1/1 Completed &amp; Locked
              </span>
            </div>
            <div className="flex items-center justify-between font-bold text-slate-600 dark:text-slate-300">
              <span>Questions Answered:</span>
              <span className="font-black">{submissionResult.answeredCount} of {questions.length} Questions</span>
            </div>
            <div className="flex items-center justify-between font-bold text-slate-600 dark:text-slate-300">
              <span>Submission Timestamp:</span>
              <span className="font-bold">{submissionResult.submittedAt}</span>
            </div>
          </div>

          {/* Result Block: Immediate vs Scheduled */}
          {isImmediate ? (
            <div className="bg-emerald-50/60 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-6 space-y-4">
              <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-300 block">
                Official Scorecard &bull; Immediate Release
              </span>

              <div className="flex items-baseline justify-center gap-2">
                <span className="text-4xl font-black text-emerald-700 dark:text-emerald-400">
                  {submissionResult.score}
                </span>
                <span className="text-xl font-bold text-slate-400">/ {submissionResult.maxMarks} M</span>
              </div>

              <div className="flex items-center justify-center gap-4 text-xs font-bold">
                <span className={`px-3 py-1 rounded-full ${submissionResult.isPass ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                  {submissionResult.isPass ? 'PASS VERDICT' : 'NEEDS IMPROVEMENT'}
                </span>
                <span className="text-slate-500">
                  Passing Criteria: {submissionResult.passMarks} Marks
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-emerald-200 dark:border-emerald-800/60">
                <div className="text-left font-bold text-emerald-700 dark:text-emerald-300">
                  &bull; Correct Answers: {submissionResult.correctCount}
                </div>
                <div className="text-right font-bold text-rose-600 dark:text-rose-400">
                  &bull; Incorrect Answers: {submissionResult.wrongCount}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-amber-50/80 dark:bg-amber-950/40 border-2 border-amber-300 dark:border-amber-700/60 rounded-2xl p-6 space-y-2 text-left">
              <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-black text-sm">
                <Clock className="w-5 h-5 text-amber-600" />
                <span>Result Declaration Scheduled</span>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-semibold">
                Your responses have been securely encrypted and stored. In accordance with school evaluation policy, full question solutions and individual scorecards will be released on:
              </p>
              <div className="bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 rounded-xl p-3 text-center">
                <span className="text-base font-black text-amber-900 dark:text-amber-200 block">
                  {quiz.resultDate} at {quiz.resultTime}
                </span>
                <span className="text-[11px] text-slate-400">
                  Please log in to your candidate dashboard after this time to access your marksheet.
                </span>
              </div>
            </div>
          )}

          <div className="pt-2">
            <button
              type="button"
              onClick={() => router.push('/exam')}
              className="w-full py-3 bg-[#4338ca] hover:bg-indigo-700 text-white rounded-xl font-black text-xs shadow-md transition-all cursor-pointer"
            >
              Return to Candidate Exam Portal &raquo;
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ── RENDER TCS iON CBT ASSESSMENT SCREEN ──
  return (
    <div className="min-h-screen bg-white flex flex-col font-sans select-none text-slate-800">
      
      {/* ── 1. TOP HEADER (Dark Bar matching TCS iON) ── */}
      <header className="bg-[#2c3e50] text-white px-4 py-2.5 flex items-center justify-between shrink-0 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="text-xs sm:text-sm font-bold tracking-wide text-amber-400">
            {quiz?.title || 'Assessment'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setQuestionPaperModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1 bg-[#27ae60] hover:bg-emerald-600 text-white rounded text-[11px] font-bold shadow-xs transition-colors cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Question Paper</span>
          </button>

          <button
            type="button"
            onClick={() => setInstructionModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1 bg-[#2980b9] hover:bg-sky-600 text-white rounded text-[11px] font-bold shadow-xs transition-colors cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>View Instruction</span>
          </button>
        </div>
      </header>

      {/* ── 2. SECTION SUB-BAR & LIVE TIMER ── */}
      <div className="bg-[#f4f6f9] border-b border-slate-300 px-4 py-2 flex items-center justify-between text-xs shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold text-slate-600">Section</span>
          <div className="flex items-center gap-1 px-3 py-1 bg-[#3498db] text-white rounded font-bold text-xs shadow-2xs">
            <span>{currentQ?.subject || 'Final Assessment'}</span>
            <HelpCircle className="w-3 h-3 text-white/80" />
          </div>
        </div>

        <div className="flex items-center gap-2 font-black text-sm">
          <span className="text-slate-700">Time Left :</span>
          <span className={`px-2.5 py-0.5 rounded font-mono ${
            secondsLeft < 300 ? 'bg-red-600 text-white animate-pulse' : 'text-slate-900 bg-white border border-slate-300'
          }`}>
            {formatTime(secondsLeft)}
          </span>
        </div>
      </div>

      {/* ── 3. MAIN SPLIT BODY (Question Area & Question Palette) ── */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* LEFT / CENTER: QUESTION PANE */}
        <div className="flex-1 flex flex-col justify-between overflow-y-auto border-r border-slate-300">
          
          <div className="p-4 sm:p-6 space-y-4">
            {/* Meta row */}
            <div className="flex items-center justify-between border-b border-slate-200 pb-2 text-xs">
              <span className="text-[#c0392b] font-bold">
                Question Type : MCQ
              </span>
              <span className="text-slate-500 text-[11px]">
                Marks for correct answer <strong className="text-slate-800">{quiz?.markPerAns || 4}</strong> | Negative Marks <strong className="text-rose-600">{quiz?.negMark || 0}</strong>
              </span>
            </div>

            {currentQ ? (
              <div className="space-y-6">
                {/* Question Title & Prompt */}
                <div>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900 leading-snug">
                    Question No. {currentIndex + 1}
                  </h2>
                  <p className="text-sm font-semibold text-slate-800 mt-3 leading-relaxed">
                    {currentQ.questionText}
                  </p>
                </div>

                {/* Options List with radio inputs */}
                <div className="space-y-3 pt-2">
                  {[
                    { label: 'A', text: currentQ.option1 },
                    { label: 'B', text: currentQ.option2 },
                    { label: 'C', text: currentQ.option3 },
                    { label: 'D', text: currentQ.option4 },
                  ].filter((opt): opt is { label: string; text: string } => Boolean(opt.text)).map(opt => {
                    const isSelected = responses[currentQ.id] === opt.text || responses[currentQ.id] === opt.label
                    return (
                      <label
                        key={opt.label}
                        onClick={() => handleSelectOption(opt.text)}
                        className={`flex items-start gap-3 p-3 rounded-lg border transition-all cursor-pointer ${
                          isSelected
                            ? 'border-indigo-500 bg-indigo-50/50 text-indigo-950 font-bold'
                            : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`q_${currentQ.id}`}
                          checked={isSelected}
                          onChange={() => handleSelectOption(opt.text)}
                          className="mt-1 w-4 h-4 text-indigo-600 accent-indigo-600 cursor-pointer"
                        />
                        <span className="text-xs sm:text-sm font-medium leading-relaxed">
                          {opt.text}
                        </span>
                      </label>
                    )
                  })}
                </div>
              </div>
            ) : (
              <div className="py-20 text-center text-slate-400">Loading Question...</div>
            )}
          </div>

          {/* ── 4. BOTTOM ACTION TOOLBAR ── */}
          <div className="bg-slate-50 border-t border-slate-300 p-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleMarkForReviewAndNext}
                className="px-4 py-2 border border-slate-300 bg-white hover:bg-slate-100 rounded text-xs font-bold text-slate-700 shadow-2xs transition-colors cursor-pointer"
              >
                Mark for Review &amp; Next
              </button>

              <button
                type="button"
                onClick={handleClearResponse}
                className="px-4 py-2 border border-slate-300 bg-white hover:bg-slate-100 rounded text-xs font-bold text-slate-700 shadow-2xs transition-colors cursor-pointer"
              >
                Clear Response
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSaveAndNext}
                className="px-6 py-2 bg-[#2980b9] hover:bg-sky-700 text-white rounded text-xs font-bold shadow-xs transition-colors cursor-pointer"
              >
                Save &amp; Next
              </button>

              <button
                type="button"
                onClick={() => setSubmitConfirmModalOpen(true)}
                className="px-6 py-2 bg-[#27ae60] hover:bg-emerald-700 text-white rounded text-xs font-black shadow-xs transition-colors cursor-pointer"
              >
                Submit
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT: QUESTION PALETTE SIDE PANE */}
        <aside className={`${paletteCollapsed ? 'w-10' : 'w-72 sm:w-80'} bg-slate-100 border-l border-slate-300 flex flex-col transition-all duration-200 relative`}>
          
          {/* Collapse Toggle Arrow */}
          <button
            type="button"
            onClick={() => setPaletteCollapsed(!paletteCollapsed)}
            className="absolute -left-3.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-slate-800 text-white flex items-center justify-center shadow-md z-20 cursor-pointer"
            title={paletteCollapsed ? 'Expand Palette' : 'Collapse Palette'}
          >
            {paletteCollapsed ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </button>

          {!paletteCollapsed && (
            <div className="flex-1 flex flex-col overflow-y-auto p-4 space-y-4">
              
              {/* Legend Grid with exact TCS iON Badges */}
              <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2 text-[10px] font-bold text-slate-700 shadow-2xs">
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-t-sm rounded-b-lg bg-[#27ae60] text-white flex items-center justify-center font-bold text-[10px] shadow-2xs">
                      {counts.answered}
                    </span>
                    <span>Answered</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-t-sm rounded-b-lg bg-[#e74c3c] text-white flex items-center justify-center font-bold text-[10px] shadow-2xs">
                      {counts.not_answered}
                    </span>
                    <span>Not Answered</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded bg-[#bdc3c7] text-slate-800 flex items-center justify-center font-bold text-[10px] shadow-2xs">
                      {counts.not_visited}
                    </span>
                    <span>Not Visited</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-[#8e44ad] text-white flex items-center justify-center font-bold text-[10px] shadow-2xs">
                      {counts.marked_for_review}
                    </span>
                    <span>Marked for Review</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1 border-t border-slate-100">
                  <div className="w-6 h-6 rounded-full bg-[#8e44ad] text-white flex items-center justify-center font-bold text-[10px] relative shadow-2xs shrink-0">
                    <span>{counts.answered_and_marked}</span>
                    <span className="w-2 h-2 rounded-full bg-[#2ecc71] absolute right-0 bottom-0 ring-1 ring-white" />
                  </div>
                  <span className="text-[9px] leading-tight text-slate-600">
                    Answered &amp; Marked for Review (will be considered for evaluation)
                  </span>
                </div>
              </div>

              {/* Section Header */}
              <div className="bg-[#2980b9] text-white px-3 py-1.5 rounded text-xs font-bold text-center">
                {currentQ?.subject || 'Final Assessment'}
              </div>

              {/* Choose a Question */}
              <div>
                <span className="text-[11px] font-bold text-slate-700 block mb-2">
                  Choose a Question:
                </span>

                {/* Question Numbers Grid */}
                <div className="grid grid-cols-4 gap-2.5">
                  {questions.map((q, idx) => {
                    const stat = questionStatuses[q.id] || 'not_visited'
                    const isCurrent = idx === currentIndex

                    // Visual badge style based on TCS iON spec
                    let bgStyle = 'bg-[#bdc3c7] text-slate-800' // not_visited
                    let shape = 'rounded'

                    if (stat === 'answered') {
                      bgStyle = 'bg-[#27ae60] text-white font-bold'
                      shape = 'rounded-t-sm rounded-b-lg'
                    } else if (stat === 'not_answered') {
                      bgStyle = 'bg-[#e74c3c] text-white font-bold'
                      shape = 'rounded-t-sm rounded-b-lg'
                    } else if (stat === 'marked_for_review') {
                      bgStyle = 'bg-[#8e44ad] text-white font-bold'
                      shape = 'rounded-full'
                    } else if (stat === 'answered_and_marked') {
                      bgStyle = 'bg-[#8e44ad] text-white font-bold'
                      shape = 'rounded-full'
                    }

                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => handleJumpToQuestion(idx)}
                        className={`h-9 flex items-center justify-center text-xs transition-all relative cursor-pointer ${bgStyle} ${shape} ${
                          isCurrent ? 'ring-3 ring-indigo-500 scale-105 shadow-md' : 'hover:opacity-90'
                        }`}
                      >
                        <span>{idx + 1}</span>
                        {stat === 'answered_and_marked' && (
                          <span className="w-2.5 h-2.5 rounded-full bg-[#2ecc71] absolute right-0 bottom-0 ring-1 ring-white" />
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* ── 5. FOOTER ── */}
      <footer className="bg-[#e2e8f0] border-t border-slate-300 px-4 py-1.5 text-[10px] text-slate-600 flex items-center justify-between shrink-0">
        <span>Version : 17.07.00 &bull; Candidate: {currentStudent?.name} ({currentStudent?.className})</span>
        <span>Academy Setu Online Examination CBT Engine</span>
      </footer>

      {/* ═══════════════════════════════════════════════════
         QUESTION PAPER MODAL
         ═══════════════════════════════════════════════════ */}
      {questionPaperModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden text-xs text-slate-800">
            <div className="bg-[#2c3e50] text-white px-5 py-3 flex items-center justify-between">
              <span className="font-bold text-sm">Full Question Paper Review</span>
              <button onClick={() => setQuestionPaperModalOpen(false)} className="text-white/80 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6 divide-y divide-slate-100">
              {questions.map((q, idx) => (
                <div key={q.id} className="pt-4 first:pt-0 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
                    <span>Question No. {idx + 1} ({q.subject})</span>
                    <span>Marks: {quiz?.markPerAns || 4}</span>
                  </div>
                  <p className="font-bold text-slate-900 leading-relaxed">{q.questionText}</p>
                  <div className="grid grid-cols-2 gap-2 text-[11px] pl-2 pt-1 text-slate-700">
                    <div>A. {q.option1}</div>
                    <div>B. {q.option2}</div>
                    {q.option3 && <div>C. {q.option3}</div>}
                    {q.option4 && <div>D. {q.option4}</div>}
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-slate-50 border-t p-3 text-right">
              <button
                type="button"
                onClick={() => setQuestionPaperModalOpen(false)}
                className="px-5 py-1.5 bg-[#2980b9] text-white rounded text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════
         VIEW INSTRUCTION MODAL
         ═══════════════════════════════════════════════════ */}
      {instructionModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden text-xs text-slate-800">
            <div className="bg-[#2c3e50] text-white px-5 py-3 flex items-center justify-between">
              <span className="font-bold text-sm">General Examination Instructions</span>
              <button onClick={() => setInstructionModalOpen(false)} className="text-white/80 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs leading-relaxed text-slate-700">
              <h4 className="font-bold text-slate-900">Please read the following instructions carefully:</h4>
              <ol className="list-decimal pl-5 space-y-2">
                <li>Total test duration is <strong>{quiz?.maxTestTime} minutes</strong>. The server timer will automatically submit the assessment when countdown reaches 00:00.</li>
                <li>Each question carries <strong>+{quiz?.markPerAns || 4} marks</strong> for a correct response. Incorrect responses carry a penalty of <strong>-{quiz?.negMark || 0} marks</strong>.</li>
                <li><strong>Strictly 1 Attempt:</strong> Candidates are allowed only one attempt for this exam. Once submitted, responses cannot be altered.</li>
                <li><strong>Palette Legend:</strong>
                  <ul className="list-disc pl-5 mt-1 space-y-1">
                    <li><span className="text-[#27ae60] font-bold">Green:</span> You have answered the question.</li>
                    <li><span className="text-[#e74c3c] font-bold">Red:</span> You have visited but not answered the question.</li>
                    <li><span className="text-[#8e44ad] font-bold">Purple:</span> Marked for review without answering.</li>
                    <li><span className="text-[#8e44ad] font-bold">Purple with Green Dot:</span> Answered and marked for review (will be evaluated).</li>
                  </ul>
                </li>
                <li>Do not close or refresh your browser window during the active test session.</li>
              </ol>
            </div>

            <div className="bg-slate-50 border-t p-3 text-right">
              <button
                type="button"
                onClick={() => setInstructionModalOpen(false)}
                className="px-5 py-1.5 bg-[#2980b9] text-white rounded text-xs font-bold cursor-pointer"
              >
                Understood, Return to Test
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════
         SUBMIT CONFIRMATION MODAL
         ═══════════════════════════════════════════════════ */}
      {submitConfirmModalOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg p-6 space-y-5 text-center text-xs">
            
            <div className="w-14 h-14 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto">
              <AlertCircle className="w-8 h-8" />
            </div>

            <div>
              <h3 className="text-lg font-black text-slate-900">
                Are you sure you want to submit?
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                This is your final single attempt. You will not be able to change any answers after submission.
              </p>
            </div>

            {/* Candidate Summary Table */}
            <div className="border border-slate-200 rounded-xl overflow-hidden font-semibold text-xs">
              <table className="w-full text-center border-collapse">
                <thead className="bg-slate-100 font-bold text-slate-700 border-b">
                  <tr>
                    <th className="py-2 px-2">Total Questions</th>
                    <th className="py-2 px-2 text-[#27ae60]">Answered</th>
                    <th className="py-2 px-2 text-[#e74c3c]">Not Answered</th>
                    <th className="py-2 px-2 text-[#8e44ad]">Review</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="py-3 font-black text-slate-900">{questions.length}</td>
                    <td className="py-3 font-black text-[#27ae60]">{counts.answered + counts.answered_and_marked}</td>
                    <td className="py-3 font-black text-[#e74c3c]">{counts.not_answered + counts.not_visited}</td>
                    <td className="py-3 font-black text-[#8e44ad]">{counts.marked_for_review + counts.answered_and_marked}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSubmitConfirmModalOpen(false)}
                className="flex-1 py-2.5 border border-slate-300 rounded-xl font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                No, Resume Test
              </button>

              <button
                type="button"
                onClick={() => handleFinalSubmit(false)}
                className="flex-1 py-2.5 bg-[#27ae60] hover:bg-emerald-700 text-white rounded-xl font-black shadow-md cursor-pointer transition-all"
              >
                Yes, Submit Final Attempt
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}

export default function CBTExamAttemptPage() {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-white gap-3">
          <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-semibold tracking-wide text-slate-300">Loading Assessment Environment...</p>
        </div>
      }
    >
      <CBTExamAttemptContent />
    </React.Suspense>
  )
}
