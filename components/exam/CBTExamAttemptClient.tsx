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
import { QuizRecord } from '@/app/institute/online-quiz/quiz-test/page'

type QuestionStatus = 'answered' | 'not_answered' | 'not_visited' | 'marked_for_review' | 'answered_and_marked'

export interface CBTExamAttemptClientProps {
  instituteSlug?: string
  schoolName?: string
}

function CBTExamAttemptContent({ instituteSlug, schoolName = 'Cosmopolitan Inter College' }: CBTExamAttemptClientProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const quizIdParam = searchParams.get('id')

  const portalUrl = instituteSlug ? `/${instituteSlug}/exam` : '/exam'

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
      router.push(portalUrl)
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
      router.push(portalUrl)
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
          router.push(portalUrl)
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
  }, [quizIdParam, router, portalUrl])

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

  // 2. Mark for Review & Next (Purple)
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
  }

  // Jump via Question Palette
  const handleJumpToQuestion = (idx: number) => {
    if (idx < 0 || idx >= questions.length) return
    const targetQ = questions[idx]

    setQuestionStatuses(prev => {
      if (prev[targetQ.id] === 'not_visited') {
        return { ...prev, [targetQ.id]: 'not_answered' }
      }
      return prev
    })

    setCurrentIndex(idx)
  }

  // Final Test Submission Handler (Grading Engine)
  const handleFinalSubmit = (autoTimedOut = false) => {
    setTimerActive(false)
    setSubmitConfirmModalOpen(false)

    if (!quiz || !currentStudent) return

    let score = 0
    let correctCount = 0
    let wrongCount = 0
    let answeredCount = 0

    const negVal = parseFloat(quiz.negMark) || 0
    const perAnsVal = quiz.markPerAns || 1

    questions.forEach(q => {
      const chosen = responses[q.id]
      if (chosen) {
        answeredCount++
        const isCorrect = chosen.trim().toLowerCase() === q.answer.trim().toLowerCase()
        if (isCorrect) {
          correctCount++
          score += perAnsVal
        } else {
          wrongCount++
          score = Math.max(0, score - negVal)
        }
      }
    })

    const finalScore = Math.max(0, Math.round(score * 100) / 100)
    const isPass = finalScore >= quiz.passMarks

    const resultPayload = {
      score: finalScore,
      maxMarks: quiz.maxMarks,
      passMarks: quiz.passMarks,
      isPass,
      answeredCount,
      correctCount,
      wrongCount,
      submittedAt: new Date().toLocaleDateString('en-GB') + ' ' + new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
    }

    // Save attempt record in localStorage
    try {
      const attemptKey = `${currentStudent.admissionNo}_${quiz.id}`
      const savedAttemptsRaw = localStorage.getItem('school_student_attempts')
      const existingAttempts = savedAttemptsRaw ? JSON.parse(savedAttemptsRaw) : {}
      existingAttempts[attemptKey] = {
        quizId: quiz.id,
        quizTitle: quiz.title,
        studentAdmissionNo: currentStudent.admissionNo,
        studentName: currentStudent.name,
        fatherName: currentStudent.fatherName || '',
        dob: currentStudent.dob || '',
        studentClass: currentStudent.className || quiz.className,
        responses,
        ...resultPayload
      }
      localStorage.setItem('school_student_attempts', JSON.stringify(existingAttempts))
    } catch (e) {
      console.error(e)
    }

    setSubmissionResult(resultPayload)
    setIsSubmitted(true)

    if (autoTimedOut) {
      toast.warning('Exam time expired! Your answers have been automatically submitted.')
    } else {
      toast.success('Your examination has been successfully submitted and locked.')
    }
  }

  // Calculate Palette Status Counts
  const counts = useMemo(() => {
    const c = {
      answered: 0,
      not_answered: 0,
      not_visited: 0,
      marked_for_review: 0,
      answered_and_marked: 0
    }
    Object.values(questionStatuses).forEach(status => {
      if (c[status] !== undefined) c[status]++
    })
    return c
  }, [questionStatuses])

  // Get active question options
  const activeOptions = useMemo(() => {
    if (!currentQ) return []
    if (currentQ.type === 'T&F') {
      return ['True', 'False']
    }
    const list: string[] = []
    if (currentQ.option1) list.push(currentQ.option1)
    if (currentQ.option2) list.push(currentQ.option2)
    if (currentQ.option3) list.push(currentQ.option3)
    if (currentQ.option4) list.push(currentQ.option4)
    return list
  }, [currentQ])

  // SUBMITTED SUCCESS VIEW
  if (isSubmitted && submissionResult && quiz) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 max-w-lg w-full p-8 text-center space-y-6 animate-in zoom-in-95 duration-200">
          <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <div className="space-y-2">
            <span className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 text-[11px] font-black uppercase px-3 py-1 rounded-full border border-emerald-200 dark:border-emerald-800">
              Attempt 1/1 Successfully Finalized
            </span>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white">
              Assessment Locked &amp; Submitted!
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Thank you, <strong>{currentStudent?.name}</strong>. Your examination has been securely transmitted.
            </p>
          </div>

          <div className="bg-slate-50 dark:bg-slate-900/60 p-5 rounded-2xl border border-slate-100 dark:border-slate-800 text-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-bold">Candidate:</span>
              <span className="font-black text-slate-900 dark:text-white">
                {currentStudent?.name} {currentStudent?.fatherName ? `(S/D/W of ${currentStudent.fatherName})` : ''}
              </span>
            </div>
            {currentStudent?.dob && (
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-bold">Date of Birth:</span>
                <span className="font-black text-slate-900 dark:text-white">{currentStudent.dob}</span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-bold">Candidate ID:</span>
              <span className="font-bold font-mono text-slate-700 dark:text-slate-300">{currentStudent?.admissionNo}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-bold">Examination:</span>
              <span className="font-black text-slate-900 dark:text-white">{quiz.title}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-bold">Questions Attempted:</span>
              <span className="font-black text-indigo-600">{submissionResult.answeredCount} / {questions.length}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-bold">Submitted At:</span>
              <span className="font-bold text-slate-700 dark:text-slate-300">{submissionResult.submittedAt}</span>
            </div>
          </div>

          {quiz.resultMode === 'immediate' || quiz.resultTime === 'Immediate' ? (
            <div className="p-4 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 rounded-2xl space-y-1">
              <span className="text-[11px] font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                Score Summary (Immediate Publication)
              </span>
              <p className="text-3xl font-black text-emerald-600 dark:text-emerald-400">
                {submissionResult.score} / {submissionResult.maxMarks} M
              </p>
              <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                Correct: {submissionResult.correctCount} &bull; Incorrect: {submissionResult.wrongCount}
              </p>
            </div>
          ) : (
            <div className="p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-2xl text-left text-xs space-y-1">
              <span className="text-[10px] font-black uppercase text-amber-800 dark:text-amber-300 block">
                Scheduled Result Release
              </span>
              <p className="text-slate-700 dark:text-slate-300 font-semibold leading-relaxed">
                As per evaluation guidelines, scorecards and answer keys will be published automatically on <strong>{quiz.resultDate} at {quiz.resultTime}</strong>.
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={() => router.push(portalUrl)}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs rounded-xl shadow-lg transition-all cursor-pointer"
          >
            Return to Candidate Dashboard &raquo;
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 flex flex-col font-sans select-none text-slate-800 dark:text-slate-100">
      
      {/* ── CBT TOP HEADER (TCS iON CBT STANDARD) ── */}
      <header className="bg-[#2c3e50] text-white px-4 py-2 flex items-center justify-between border-b border-slate-700 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-500 text-white flex items-center justify-center font-black text-sm">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xs sm:text-sm font-black tracking-wide leading-tight">
              {schoolName} &bull; {quiz?.title || 'Computer-Based Examination'}
            </h1>
            <p className="text-[10px] text-slate-300 font-semibold">
              Subject: {currentQ?.subject || quiz?.subjects?.join(', ')} &bull; Marking: +{quiz?.markPerAns || 1} / -{quiz?.negMark === 'No Negative Mark' ? '0' : quiz?.negMark}
            </p>
          </div>
        </div>

        {/* Live Timer & Candidate Details */}
        <div className="flex items-center gap-4">
          <div className={`px-3 py-1 rounded-lg border flex items-center gap-2 ${
            secondsLeft <= 300
              ? 'bg-rose-900/60 border-rose-500 text-rose-200 animate-pulse'
              : 'bg-slate-800/80 border-slate-600 text-white'
          }`}>
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            <div className="text-right">
              <span className="text-[9px] uppercase font-bold text-slate-300 block leading-none">Time Left</span>
              <span className="text-sm font-black font-mono tracking-wider">{formatTime(secondsLeft)}</span>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-slate-600">
            <img
              src={currentStudent?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(currentStudent?.name || 'candidate')}`}
              alt="Candidate"
              className="w-8 h-8 rounded-full border border-indigo-300 bg-white"
            />
            <div className="text-left text-xs leading-tight">
              <span className="font-bold text-white block">{currentStudent?.name}</span>
              <span className="text-[10px] text-slate-300">
                {currentStudent?.fatherName ? `Father: ${currentStudent.fatherName}` : currentStudent?.admissionNo}
                {currentStudent?.dob ? ` • DOB: ${currentStudent.dob}` : ''}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* ── TOOLBAR (Paper View & Instructions) ── */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 py-1.5 flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-300 shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-indigo-600 dark:text-indigo-400 font-black">
            Section: {currentQ?.subject || 'Curriculum Evaluation'}
          </span>
          <span className="text-slate-300">&bull;</span>
          <span className="text-[11px] text-slate-500 font-semibold">
            Question {currentIndex + 1} of {questions.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setQuestionPaperModalOpen(true)}
            className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 text-[11px] cursor-pointer"
          >
            <FileText className="w-3 h-3 text-indigo-600" />
            <span>Question Paper</span>
          </button>

          <button
            type="button"
            onClick={() => setInstructionModalOpen(true)}
            className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 text-[11px] cursor-pointer"
          >
            <HelpCircle className="w-3 h-3 text-amber-500" />
            <span>Instructions</span>
          </button>
        </div>
      </div>

      {/* ── MAIN CBT EXAM AREA (Question Display + TCS Question Palette) ── */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Left: Active Question Window */}
        <div className="flex-1 flex flex-col overflow-y-auto bg-white dark:bg-slate-900 p-4 sm:p-6 justify-between">
          
          {currentQ ? (
            <div className="space-y-6 max-w-4xl">
              {/* Question Number & Marks Pill */}
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <span className="text-sm font-black text-slate-900 dark:text-white">
                  Question No. {currentIndex + 1}
                </span>
                <div className="flex items-center gap-2 text-xs font-bold">
                  <span className="bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 px-2.5 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-800">
                    +{quiz?.markPerAns || 1} Marks
                  </span>
                  {quiz?.negMark !== 'No Negative Mark' && (
                    <span className="bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 px-2.5 py-0.5 rounded-md border border-rose-200 dark:border-rose-800">
                      -{quiz?.negMark} Neg
                    </span>
                  )}
                </div>
              </div>

              {/* Question Text Prompt */}
              <div className="space-y-3">
                <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100 leading-relaxed whitespace-pre-line">
                  {currentQ.questionText}
                </p>
                {currentQ.questionImage && (
                  <img
                    src={currentQ.questionImage}
                    alt="Question Attachment"
                    className="max-h-72 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm object-contain"
                  />
                )}
              </div>

              {/* Options Selection */}
              <div className="space-y-3 pt-2">
                {activeOptions.map((opt, optIdx) => {
                  const letter = String.fromCharCode(65 + optIdx)
                  const isChecked = responses[currentQ.id] === opt
                  return (
                    <label
                      key={optIdx}
                      onClick={() => handleSelectOption(opt)}
                      className={`flex items-center gap-4 p-4 rounded-2xl border transition-all cursor-pointer ${
                        isChecked
                          ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/50 shadow-xs'
                          : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-800/40'
                      }`}
                    >
                      <div className={`w-7 h-7 rounded-full border-2 flex items-center justify-center font-black text-xs shrink-0 ${
                        isChecked
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-slate-300 text-slate-500'
                      }`}>
                        {letter}
                      </div>
                      <span className={`text-sm font-semibold flex-1 ${
                        isChecked ? 'text-indigo-900 dark:text-indigo-200 font-bold' : 'text-slate-700 dark:text-slate-300'
                      }`}>
                        {opt}
                      </span>
                    </label>
                  )
                })}
              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center text-slate-400 font-bold">
              Loading question...
            </div>
          )}

          {/* ── CBT NAVIGATION ACTION BAR ── */}
          <div className="pt-6 border-t border-slate-200 dark:border-slate-800 mt-6 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSaveAndNext}
                className="px-5 py-2.5 bg-[#27ae60] hover:bg-[#219150] text-white rounded-xl font-black text-xs shadow-sm flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <span>Save &amp; Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handleClearResponse}
                className="px-4 py-2.5 border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl font-bold text-xs transition cursor-pointer"
              >
                Clear Response
              </button>

              <button
                type="button"
                onClick={handleMarkForReviewAndNext}
                className="px-4 py-2.5 bg-[#8e44ad] hover:bg-[#7d3c98] text-white rounded-xl font-black text-xs shadow-sm transition-all cursor-pointer"
              >
                Save &amp; Mark for Review
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => handleJumpToQuestion(currentIndex - 1)}
                className="px-4 py-2.5 border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 rounded-xl font-bold text-xs flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>

              <button
                type="button"
                onClick={() => setSubmitConfirmModalOpen(true)}
                className="px-6 py-2.5 bg-[#2980b9] hover:bg-blue-700 text-white rounded-xl font-black text-xs shadow-md transition-all cursor-pointer flex items-center gap-1.5"
              >
                <CheckSquare className="w-4 h-4" />
                <span>Submit Final Exam</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right: TCS iON Style Question Palette */}
        <div className="w-80 bg-slate-50 dark:bg-slate-800/50 border-l border-slate-200 dark:border-slate-800 flex flex-col shrink-0 overflow-y-auto p-4 space-y-4">
          
          {/* Candidate Profile Widget */}
          <div className="bg-white dark:bg-slate-800 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 flex items-center gap-3">
            <img
              src={currentStudent?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentStudent?.name}`}
              alt="Candidate"
              className="w-12 h-12 rounded-full border border-indigo-400 bg-white"
            />
            <div className="min-w-0">
              <span className="font-black text-xs text-slate-900 dark:text-white block truncate">
                {currentStudent?.name}
              </span>
              <span className="text-[10px] text-slate-500 font-bold block">
                Roll No: {currentStudent?.rollNo} ({currentStudent?.className})
              </span>
              <span className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 font-mono">
                {currentStudent?.admissionNo}
              </span>
            </div>
          </div>

          {/* Color Legend Palette (Strict TCS iON Standard) */}
          <div className="bg-white dark:bg-slate-800 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2 text-[11px] font-bold">
            <div className="grid grid-cols-2 gap-2">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-[#27ae60] text-white flex items-center justify-center font-bold text-xs shrink-0">
                  {counts.answered}
                </span>
                <span className="text-slate-600 dark:text-slate-300">Answered</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-[#e74c3c] text-white flex items-center justify-center font-bold text-xs shrink-0">
                  {counts.not_answered}
                </span>
                <span className="text-slate-600 dark:text-slate-300">Not Answered</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 flex items-center justify-center font-bold text-xs shrink-0">
                  {counts.not_visited}
                </span>
                <span className="text-slate-600 dark:text-slate-300">Not Visited</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-[#8e44ad] text-white flex items-center justify-center font-bold text-xs shrink-0">
                  {counts.marked_for_review}
                </span>
                <span className="text-slate-600 dark:text-slate-300">Marked Review</span>
              </div>
            </div>
            <div className="flex items-center gap-2 pt-1 border-t border-slate-100 dark:border-slate-700">
              <span className="w-6 h-6 rounded-md bg-[#8e44ad] text-white relative flex items-center justify-center font-bold text-xs shrink-0">
                {counts.answered_and_marked}
                <span className="w-2 h-2 rounded-full bg-[#27ae60] absolute -bottom-0.5 -right-0.5 border border-white" />
              </span>
              <span className="text-[10px] text-slate-500 leading-tight">
                Answered &amp; Marked for Review (will be evaluated)
              </span>
            </div>
          </div>

          {/* Question Grid Buttons */}
          <div className="bg-white dark:bg-slate-800 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 flex-1 space-y-2">
            <span className="text-xs font-black text-slate-900 dark:text-white block">
              Choose Question:
            </span>

            <div className="grid grid-cols-4 gap-2">
              {questions.map((q, idx) => {
                const status = questionStatuses[q.id] || 'not_visited'
                const isCurrent = idx === currentIndex

                let bgClass = 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-200'
                if (status === 'answered') bgClass = 'bg-[#27ae60] text-white hover:bg-emerald-600'
                if (status === 'not_answered') bgClass = 'bg-[#e74c3c] text-white hover:bg-rose-600'
                if (status === 'marked_for_review') bgClass = 'bg-[#8e44ad] text-white hover:bg-purple-700'
                if (status === 'answered_and_marked') bgClass = 'bg-[#8e44ad] text-white hover:bg-purple-700 relative'

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => handleJumpToQuestion(idx)}
                    className={`h-9 rounded-xl font-black text-xs flex items-center justify-center transition-all cursor-pointer ${bgClass} ${
                      isCurrent ? 'ring-2 ring-indigo-500 ring-offset-2 dark:ring-offset-slate-900 scale-105 shadow-sm' : ''
                    }`}
                  >
                    {idx + 1}
                    {status === 'answered_and_marked' && (
                      <span className="w-2 h-2 rounded-full bg-[#27ae60] absolute -bottom-0.5 -right-0.5 border border-white" />
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Quick Exit Link back to School Portal */}
          <div className="pt-2">
            <Link
              href={portalUrl}
              className="text-[11px] font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 flex items-center justify-center gap-1 transition"
            >
              <span>&larr; Exit to {schoolName} Portal</span>
            </Link>
          </div>
        </div>

      </div>

      {/* ── QUESTION PAPER FULL PREVIEW MODAL ── */}
      {questionPaperModalOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-3xl w-full p-6 max-h-[85vh] flex flex-col space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                Complete Examination Paper ({questions.length} Questions)
              </h3>
              <button
                type="button"
                onClick={() => setQuestionPaperModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center hover:bg-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 pr-2 text-xs">
              {questions.map((q, idx) => (
                <div key={q.id} className="p-4 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2">
                  <div className="flex items-center justify-between font-bold text-slate-500">
                    <span>Q{idx + 1} &bull; {q.subject}</span>
                    <span>+{quiz?.markPerAns || 1} M</span>
                  </div>
                  <p className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                    {q.questionText}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setQuestionPaperModalOpen(false)}
                className="px-5 py-2 bg-slate-800 text-white rounded-xl font-bold text-xs cursor-pointer"
              >
                Close Paper View
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── INSTRUCTIONS MODAL ── */}
      {instructionModalOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-xl w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                Candidate Assessment Guidelines
              </h3>
              <button
                type="button"
                onClick={() => setInstructionModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center hover:bg-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-semibold">
              <p>1. Each candidate receives strictly <strong>one (1) attempt</strong> for this examination.</p>
              <p>2. Responses are saved automatically as you advance with &ldquo;Save &amp; Next&rdquo;.</p>
              <p>3. Do not close or refresh the test browser session before final submission.</p>
              <p>4. When the countdown reaches 00:00, the test will automatically lock and submit.</p>
              {quiz?.instructions && (
                <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl text-amber-900 dark:text-amber-200">
                  <strong>School Specific Instructions:</strong> {quiz.instructions}
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setInstructionModalOpen(false)}
                className="px-5 py-2 bg-indigo-600 text-white rounded-xl font-bold text-xs cursor-pointer"
              >
                I Understand
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── FINAL SUBMISSION CONFIRMATION MODAL ── */}
      {submitConfirmModalOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 space-y-5 shadow-2xl text-center">
            <div className="w-14 h-14 bg-amber-100 dark:bg-amber-950 text-amber-600 rounded-full flex items-center justify-center mx-auto">
              <AlertCircle className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                Submit Final Examination?
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Once submitted, this attempt will be permanently locked.
              </p>
            </div>

            {/* Response Breakdown Summary */}
            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-100 dark:border-slate-800">
              <table className="w-full text-xs text-center font-bold">
                <thead>
                  <tr className="text-slate-400 text-[10px] uppercase border-b pb-1">
                    <th>Total</th>
                    <th className="text-[#27ae60]">Answered</th>
                    <th className="text-[#e74c3c]">Pending</th>
                    <th className="text-[#8e44ad]">Review</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="py-3 font-black text-slate-900 dark:text-white">{questions.length}</td>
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
                className="flex-1 py-2.5 border border-slate-300 dark:border-slate-700 rounded-xl font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                No, Resume Test
              </button>

              <button
                type="button"
                onClick={() => handleFinalSubmit(false)}
                className="flex-1 py-2.5 bg-[#27ae60] hover:bg-emerald-700 text-white rounded-xl font-black shadow-md cursor-pointer transition-all"
              >
                Yes, Submit Final
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}

export default function CBTExamAttemptClient(props: CBTExamAttemptClientProps) {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-white gap-3">
          <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-semibold tracking-wide text-slate-300">Loading Assessment Environment...</p>
        </div>
      }
    >
      <CBTExamAttemptContent {...props} />
    </React.Suspense>
  )
}
