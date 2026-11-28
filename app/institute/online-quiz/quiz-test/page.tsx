'use client'

import React, { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import {
  Search, Plus, Pencil, Trash2, X, CheckCircle2, Clock, Award, Check,
  Eye, HelpCircle, ArrowRight, ArrowLeft, Image as ImageIcon, Upload,
  FileText, Calendar, Filter, Sparkles, BookOpen, AlertCircle, ChevronRight,
  Layers, Shuffle, CheckSquare, Square, RefreshCw, Send, CheckCircle
} from 'lucide-react'
import { toast } from 'sonner'
import {
  CLASS_SUBJECTS_MAP,
  ALL_CLASSES,
  getSubjectsForClass,
  INITIAL_CURRICULUM_QUESTIONS as DEFAULT_QUESTIONS
} from '@/lib/curriculum'
import {
  QuestionRecord,
  INITIAL_CURRICULUM_QUESTIONS,
  loadInstituteClasses,
  isClassMatch,
  getInstituteSubjectsForClass
} from '../questions/page'

export interface QuizRecord {
  id: number
  className: string
  section: string
  title: string
  totalQus: number
  maxMarks: number
  passMarks: number
  markPerAns: number
  negMark: string
  maxTestTime: string // minutes
  createdAt: string
  status: 'Active' | 'Inactive'
  testType: 'Online Test' | 'Practice'
  subjects: string[]
  questionIds: number[]
  randomizePerUser: boolean
  examDate: string // YYYY-MM-DD
  examTime: string // HH:MM
  resultDate: string // YYYY-MM-DD
  resultTime: string // HH:MM
  resultMode?: 'immediate' | 'custom'
  instructions?: string
}

const INITIAL_QUIZZES: QuizRecord[] = [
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
    title: 'Squares & Roots Diagnostic Quick Quiz',
    totalQus: 1,
    maxMarks: 5,
    passMarks: 2,
    markPerAns: 5,
    negMark: 'No Negative Mark',
    maxTestTime: '15',
    createdAt: '27/11/2026\n09:15 AM',
    status: 'Active',
    testType: 'Practice',
    subjects: ['Mathematics'],
    questionIds: [103],
    randomizePerUser: false,
    examDate: '2026-11-27',
    examTime: '14:00',
    resultDate: '2026-11-27',
    resultTime: '15:00',
    resultMode: 'immediate',
    instructions: 'Practice assessment with immediate result generation after submission.'
  }
]

export default function QuizTestPage() {
  const [view, setView] = useState<'list' | 'add'>('list')
  const [quizzes, setQuizzes] = useState<QuizRecord[]>(INITIAL_QUIZZES)
  const [availableQuestions, setAvailableQuestions] = useState<QuestionRecord[]>(INITIAL_CURRICULUM_QUESTIONS)
  
  // Search & Filters for List View
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Inactive'>('All')
  const [typeFilter, setTypeFilter] = useState<string>('All')
  const [classFilter, setClassFilter] = useState<string>('All')
  const [instituteClasses, setInstituteClasses] = useState<string[]>([])
  const [activeMenuId, setActiveMenuId] = useState<number | null>(null)

  // Stepper state for Test Wizard
  const [step, setStep] = useState<1 | 2>(1)

  // Step 1: Class & Subject & Questions
  const [quizTitle, setQuizTitle] = useState('')
  const [selectedClass, setSelectedClass] = useState('Class X')
  const [selectedSection, setSelectedSection] = useState('Section A')
  const [testType, setTestType] = useState<'Online Test' | 'Practice'>('Online Test')
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(['Mathematics', 'Science'])
  const [pickedQuestionIds, setPickedQuestionIds] = useState<number[]>([101, 102])

  // Load institute added classes
  useEffect(() => {
    const loaded = loadInstituteClasses(availableQuestions)
    setInstituteClasses(loaded)
    if (loaded.length > 0 && !loaded.some(c => isClassMatch(c, selectedClass))) {
      setSelectedClass(loaded[0])
    }
  }, [availableQuestions])

  // Dynamically derive available subjects based on selected class
  const availableClassSubjects = useMemo(() => {
    return getInstituteSubjectsForClass(selectedClass, availableQuestions)
  }, [selectedClass, availableQuestions])

  const handleClassChange = (newClass: string) => {
    setSelectedClass(newClass)
    const classSubs = getInstituteSubjectsForClass(newClass, availableQuestions)
    setSelectedSubjects(classSubs.slice(0, 3))
    // Filter questions by this class
    const matchingQIds = availableQuestions
      .filter(q => isClassMatch(q.className, newClass))
      .map(q => q.id)
    if (matchingQIds.length > 0) {
      setPickedQuestionIds(matchingQIds.slice(0, 4))
    }
    toast.info(`Updated subjects and questions for ${newClass}`)
  }

  // Modals inside step 1
  const [pickModalOpen, setPickModalOpen] = useState(false)
  const [selectedQuestionModalOpen, setSelectedQuestionModalOpen] = useState(false)
  const [activePreviewIndex, setActivePreviewIndex] = useState(0)

  // Modal for creating question on the fly
  const [createQuestionModalOpen, setCreateQuestionModalOpen] = useState(false)
  const [newQText, setNewQText] = useState('')
  const [newQSubject, setNewQSubject] = useState('Mathematics')
  const [newQType, setNewQType] = useState<'MCQ' | 'T&F'>('MCQ')
  const [newQDifficulty, setNewQDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Medium')
  const [newQMarks, setNewQMarks] = useState(2)
  const [newQOpt1, setNewQOpt1] = useState('')
  const [newQOpt2, setNewQOpt2] = useState('')
  const [newQOpt3, setNewQOpt3] = useState('')
  const [newQOpt4, setNewQOpt4] = useState('')
  const [newQAnswerKey, setNewQAnswerKey] = useState<'A' | 'B' | 'C' | 'D' | 'True' | 'False'>('A')
  const [newQExplanation, setNewQExplanation] = useState('')

  // View Details Modal
  const [detailModalQuiz, setDetailModalQuiz] = useState<QuizRecord | null>(null)

  // Step 2: Marks, Time & Exam/Result Schedule
  const [markPerAns, setMarkPerAns] = useState(5)
  const [negMark, setNegMark] = useState('0.25')
  const [passMarks, setPassMarks] = useState(10)
  const [maxTestTime, setMaxTestTime] = useState('45')
  const [randomizePerUser, setRandomizePerUser] = useState(true)
  const [examDate, setExamDate] = useState('2026-11-28')
  const [examTime, setExamTime] = useState('10:00')
  const [resultDate, setResultDate] = useState('2026-11-28')
  const [resultTime, setResultTime] = useState('17:00')
  const [resultMode, setResultMode] = useState<'immediate' | 'custom'>('custom')
  const [instructions, setInstructions] = useState(
    '1. Each student is permitted strictly one (1) attempt for this online examination.\n2. All questions are compulsory unless specified otherwise.\n3. Do not refresh or navigate away from the test window during the active session.\n4. Responses are automatically saved and locked upon final submission.'
  )

  // Pick question modal filters & search
  const [modalSubject, setModalSubject] = useState('')
  const [modalBook, setModalBook] = useState('')
  const [modalQType, setModalQType] = useState('')
  const [modalDifficulty, setModalDifficulty] = useState('')
  const [modalSearch, setModalSearch] = useState('')

  // Load questions and quizzes from localStorage
  useEffect(() => {
    // 1. Load questions
    const savedQuestions = localStorage.getItem('school_questions')
    let loadedQuestions = INITIAL_CURRICULUM_QUESTIONS
    if (savedQuestions) {
      try {
        const parsed = JSON.parse(savedQuestions)
        if (Array.isArray(parsed) && parsed.length > 0) {
          loadedQuestions = parsed
          setAvailableQuestions(parsed)
        }
      } catch (e) {
        console.error('Error parsing school_questions:', e)
      }
    } else {
      localStorage.setItem('school_questions', JSON.stringify(INITIAL_CURRICULUM_QUESTIONS))
    }

    // 2. Load quizzes
    const savedQuizzes = localStorage.getItem('school_quizzes')
    if (savedQuizzes) {
      try {
        const parsedQuizzes = JSON.parse(savedQuizzes)
        if (Array.isArray(parsedQuizzes) && parsedQuizzes.length > 0) {
          setQuizzes(parsedQuizzes)
        }
      } catch (e) {
        console.error('Error parsing school_quizzes:', e)
      }
    } else {
      localStorage.setItem('school_quizzes', JSON.stringify(INITIAL_QUIZZES))
    }

    // 3. Check for pre-selected questions transferred from questions page
    try {
      const preselectedRaw = sessionStorage.getItem('quiz_create_preselected_ids')
      if (preselectedRaw) {
        const preselectedIds: number[] = JSON.parse(preselectedRaw)
        if (Array.isArray(preselectedIds) && preselectedIds.length > 0) {
          setPickedQuestionIds(preselectedIds)
          setView('add')
          setStep(1)

          // Auto-detect class & subjects from chosen questions
          const matched = loadedQuestions.filter(q => preselectedIds.includes(q.id))
          if (matched.length > 0) {
            setSelectedClass(matched[0].className || 'Class X')
            setSelectedSection(matched[0].section || 'Section A')
            const uniqueSubs = Array.from(new Set(matched.map(q => q.subject)))
            setSelectedSubjects(uniqueSubs)
            setQuizTitle(`${matched[0].className} ${uniqueSubs.join(' & ')} Assessment`)
          }
          toast.success(`Imported ${preselectedIds.length} question(s) from Question Bank!`)
          sessionStorage.removeItem('quiz_create_preselected_ids')
        }
      }
    } catch (e) {
      console.error('Error reading preselected questions:', e)
    }
  }, [])

  // Auto-calculate passing marks recommendation when picked count or markPerAns changes
  useEffect(() => {
    const max = pickedQuestionIds.length * markPerAns
    if (passMarks > max || passMarks === 0) {
      setPassMarks(Math.max(1, Math.round(max * 0.4)))
    }
  }, [pickedQuestionIds.length, markPerAns])

  // Sync result date/time when immediate mode selected
  const handleResultPreset = (preset: 'immediate' | 'sameday' | 'nextday') => {
    if (preset === 'immediate') {
      setResultMode('immediate')
      setResultDate(examDate || new Date().toISOString().split('T')[0])
      setResultTime('Immediate')
      toast.info('Results will be declared immediately upon student submission.')
    } else if (preset === 'sameday') {
      setResultMode('custom')
      setResultDate(examDate || new Date().toISOString().split('T')[0])
      setResultTime('17:00')
      toast.success('Result set to Same Day at 05:00 PM.')
    } else if (preset === 'nextday') {
      setResultMode('custom')
      const d = examDate ? new Date(examDate) : new Date()
      d.setDate(d.getDate() + 1)
      const nextDayStr = d.toISOString().split('T')[0]
      setResultDate(nextDayStr)
      setResultTime('10:00')
      toast.success('Result set to Next Day at 10:00 AM.')
    }
  }

  // Toggle Quiz Status
  const toggleStatus = (id: number, currentStatus: 'Active' | 'Inactive') => {
    const updated = quizzes.map(q =>
      q.id === id ? { ...q, status: (currentStatus === 'Active' ? 'Inactive' : 'Active') as 'Active' | 'Inactive' } : q
    )
    setQuizzes(updated)
    localStorage.setItem('school_quizzes', JSON.stringify(updated))
    setActiveMenuId(null)
    toast.success(`Status changed to ${currentStatus === 'Active' ? 'Inactive' : 'Active'}!`)
  }

  // Delete Quiz
  const handleDelete = (id: number) => {
    if (confirm('Are you sure you want to delete this quiz/test record?')) {
      const updated = quizzes.filter(q => q.id !== id)
      setQuizzes(updated)
      localStorage.setItem('school_quizzes', JSON.stringify(updated))
      setActiveMenuId(null)
      toast.success('Quiz/Test removed successfully.')
    }
  }

  // Step 1 to Step 2 validation
  const handleNextStep = () => {
    if (!quizTitle.trim()) {
      toast.error('Please enter a Quiz / Test Title.')
      return
    }
    if (!selectedClass) {
      toast.error('Please select a Class.')
      return
    }
    if (!selectedSection) {
      toast.error('Please select a Section.')
      return
    }
    if (pickedQuestionIds.length === 0) {
      toast.error('Please pick at least 1 question for the quiz.')
      return
    }
    setStep(2)
  }

  // Submit and Create Quiz
  const handleCreateQuiz = (e: React.FormEvent) => {
    e.preventDefault()

    if (!examDate || !examTime) {
      toast.error('Please configure Exam Date & Start Time.')
      return
    }
    if (!resultDate) {
      toast.error('Please configure Result Declaration Date.')
      return
    }

    const newQuiz: QuizRecord = {
      id: Date.now(),
      className: selectedClass,
      section: selectedSection,
      title: quizTitle.trim(),
      totalQus: pickedQuestionIds.length,
      maxMarks: pickedQuestionIds.length * markPerAns,
      passMarks,
      markPerAns,
      negMark,
      maxTestTime,
      createdAt: new Date().toLocaleDateString('en-GB') + '\n' + new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      status: 'Active',
      testType,
      subjects: selectedSubjects,
      questionIds: pickedQuestionIds,
      randomizePerUser,
      examDate,
      examTime,
      resultDate,
      resultTime: resultTime || '12:00',
      resultMode,
      instructions
    }

    const updated = [newQuiz, ...quizzes]
    setQuizzes(updated)
    localStorage.setItem('school_quizzes', JSON.stringify(updated))

    // Reset Form
    setQuizTitle('')
    setSelectedClass('Class X')
    setSelectedSection('Section A')
    setPickedQuestionIds([101, 102])
    setMarkPerAns(5)
    setNegMark('0.25')
    setPassMarks(10)
    setStep(1)
    setView('list')
    toast.success('Exam / Quiz test created successfully with single attempt & result schedule!')
  }

  // Toggle selection of question in pick modal
  const togglePickQuestion = (id: number) => {
    if (pickedQuestionIds.includes(id)) {
      setPickedQuestionIds(pickedQuestionIds.filter(qId => qId !== id))
    } else {
      setPickedQuestionIds([...pickedQuestionIds, id])
    }
  }

  // Select all visible filtered questions in modal
  const handleSelectAllVisible = (visibleIds: number[], selectAll: boolean) => {
    if (selectAll) {
      const merged = Array.from(new Set([...pickedQuestionIds, ...visibleIds]))
      setPickedQuestionIds(merged)
    } else {
      setPickedQuestionIds(pickedQuestionIds.filter(id => !visibleIds.includes(id)))
    }
  }

  // Open detailed preview modal for picked questions
  const openPreview = (qId: number) => {
    const idx = pickedQuestionIds.indexOf(qId)
    if (idx !== -1) {
      setActivePreviewIndex(idx)
      setSelectedQuestionModalOpen(true)
    }
  }

  // Create on-the-fly question directly from quiz wizard
  const handleSaveQuickQuestion = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newQText.trim()) {
      toast.error('Please enter the question text.')
      return
    }
    if (newQType === 'MCQ' && (!newQOpt1.trim() || !newQOpt2.trim())) {
      toast.error('Please provide at least Option A and Option B.')
      return
    }

    let resolvedAnswer = newQOpt1
    if (newQType === 'MCQ') {
      if (newQAnswerKey === 'A') resolvedAnswer = newQOpt1
      if (newQAnswerKey === 'B') resolvedAnswer = newQOpt2
      if (newQAnswerKey === 'C') resolvedAnswer = newQOpt3 || newQOpt1
      if (newQAnswerKey === 'D') resolvedAnswer = newQOpt4 || newQOpt1
    } else {
      resolvedAnswer = newQAnswerKey === 'False' ? 'False' : 'True'
    }

    const createdId = Date.now()
    const newRecord: QuestionRecord = {
      id: createdId,
      className: selectedClass,
      section: selectedSection,
      subject: newQSubject,
      type: newQType,
      difficulty: newQDifficulty,
      marks: newQMarks,
      questionText: newQText.trim(),
      option1: newQType === 'MCQ' ? newQOpt1.trim() : 'True',
      option2: newQType === 'MCQ' ? newQOpt2.trim() : 'False',
      option3: newQType === 'MCQ' ? newQOpt3.trim() : undefined,
      option4: newQType === 'MCQ' ? newQOpt4.trim() : undefined,
      answer: resolvedAnswer,
      answerKey: newQAnswerKey,
      explanation: newQExplanation.trim(),
      createdAt: new Date().toLocaleDateString('en-GB') + '\n' + new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
    }

    const updatedBank = [newRecord, ...availableQuestions]
    setAvailableQuestions(updatedBank)
    localStorage.setItem('school_questions', JSON.stringify(updatedBank))

    // Automatically pick this newly created question
    setPickedQuestionIds(prev => [createdId, ...prev])
    if (!selectedSubjects.includes(newQSubject)) {
      setSelectedSubjects(prev => [...prev, newQSubject])
    }

    // Reset quick form
    setNewQText('')
    setNewQOpt1('')
    setNewQOpt2('')
    setNewQOpt3('')
    setNewQOpt4('')
    setNewQExplanation('')
    setCreateQuestionModalOpen(false)
    toast.success('New question created and added to current quiz selection!')
  }

  // Filtered Questions in Pick Modal
  const modalFilteredQuestions = useMemo(() => {
    return availableQuestions.filter(q => {
      if (modalSearch) {
        const query = modalSearch.toLowerCase()
        const matchText = q.questionText.toLowerCase().includes(query)
        const matchSubject = q.subject.toLowerCase().includes(query)
        const matchTopic = (q.topic || '').toLowerCase().includes(query)
        if (!matchText && !matchSubject && !matchTopic) return false
      }
      if (modalSubject && q.subject !== modalSubject) return false
      if (modalBook && q.book !== modalBook) return false
      if (modalQType && q.type !== modalQType) return false
      if (modalDifficulty && q.difficulty !== modalDifficulty) return false
      return true
    })
  }, [availableQuestions, modalSearch, modalSubject, modalBook, modalQType, modalDifficulty])

  // Current preview question object
  const currentPreviewQuestion = availableQuestions.find(q => q.id === pickedQuestionIds[activePreviewIndex])

  // Filtered Quizzes for main table
  const filteredQuizzes = useMemo(() => {
    return quizzes.filter(q => {
      if (searchQuery) {
        const query = searchQuery.toLowerCase()
        const matchTitle = q.title.toLowerCase().includes(query)
        const matchClass = q.className.toLowerCase().includes(query)
        const matchSection = q.section.toLowerCase().includes(query)
        if (!matchTitle && !matchClass && !matchSection) return false
      }
      if (statusFilter === 'Active' && q.status !== 'Active') return false
      if (statusFilter === 'Inactive' && q.status !== 'Inactive') return false
      if (typeFilter !== 'All' && q.testType !== typeFilter) return false
      if (classFilter !== 'All' && q.className !== classFilter) return false
      return true
    })
  }, [quizzes, searchQuery, statusFilter, typeFilter, classFilter])

  // Stats
  const totalQuizCount = quizzes.length
  const activeQuizCount = quizzes.filter(q => q.status === 'Active').length
  const inactiveQuizCount = quizzes.filter(q => q.status === 'Inactive').length

  return (
    <div className="flex flex-col gap-6 w-full pb-16 animate-in fade-in duration-300">
      
      {/* ── TOP BREADCRUMB / NAV BAR ── */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
          <Link href="/institute/online-quiz/questions" className="hover:text-teal-600 transition-colors flex items-center gap-1">
            <BookOpen className="w-3.5 h-3.5" />
            <span>Question Bank</span>
          </Link>
          <ChevronRight className="w-3 h-3 text-slate-400" />
          <span className="text-teal-700 dark:text-teal-400 font-extrabold flex items-center gap-1">
            <Award className="w-3.5 h-3.5" />
            <span>Online Quiz & Tests</span>
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Link
            href="/exam"
            target="_blank"
            className="px-3.5 py-1.5 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/80 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs font-bold hover:bg-indigo-100 flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
          >
            <Award className="w-3.5 h-3.5 text-indigo-600" />
            <span>Student Exam Portal (/exam)</span>
          </Link>

          <Link
            href="/institute/online-quiz/questions"
            className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-50 flex items-center gap-1.5 transition-colors shadow-2xs"
          >
            <BookOpen className="w-3.5 h-3.5 text-teal-600" />
            <span>Manage Questions ({availableQuestions.length})</span>
          </Link>
        </div>
      </div>

      {view === 'list' ? (
        <>
          {/* ── STUDENT PUBLIC PORTAL LINK BANNER ── */}
          <div className="bg-gradient-to-r from-indigo-50/90 via-sky-50/80 to-teal-50/80 dark:from-indigo-950/40 dark:via-sky-950/30 dark:to-teal-950/40 border border-indigo-200/80 dark:border-indigo-800/60 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                <Award className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-black text-indigo-950 dark:text-indigo-200">
                    Candidate Public Examination URL
                  </h3>
                  <span className="bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300 text-[10px] font-black px-2 py-0.5 rounded-full">
                    TCS iON CBT Powered
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Share this link with students. Candidates log in with Admission / Roll No to take tests configured for their specific class.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(`${window.location.origin}/exam`)
                  toast.success('Exam portal URL copied to clipboard: ' + `${window.location.origin}/exam`)
                }}
                className="px-3.5 py-1.5 bg-white dark:bg-slate-800 border border-indigo-200 dark:border-indigo-700 hover:bg-indigo-50 text-indigo-700 dark:text-indigo-300 rounded-xl text-xs font-bold transition-all shadow-2xs cursor-pointer flex items-center gap-1.5"
              >
                <span>Copy Student URL</span>
              </button>

              <Link
                href="/exam"
                target="_blank"
                className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-black shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <span>Launch Exam Portal &raquo;</span>
              </Link>
            </div>
          </div>
          {/* ── HEADER CARD ── */}
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-black text-teal-600 dark:text-teal-400 uppercase tracking-wider">
                <Layers className="w-4 h-4" />
                <span>Single-Attempt Examination Engine</span>
              </div>
              <h1 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white mt-1">
                Quiz & Online Exam Schedules
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Build online exams directly from curriculum questions with explicit Result Declaration schedules and single-attempt enforcement.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  setStep(1)
                  setView('add')
                }}
                className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-black text-xs flex items-center gap-2 shadow-md transition-all active:scale-[0.98] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Create New Exam / Test</span>
              </button>
            </div>
          </div>

          {/* ── STATS ROW ── */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-2xs">
              <span className="text-[10px] font-black uppercase text-slate-400 block tracking-wider">Total Tests</span>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-2xl font-black text-slate-900 dark:text-white">{totalQuizCount}</span>
                <span className="text-[11px] font-bold text-purple-700 bg-purple-50 dark:bg-purple-950 px-2 py-0.5 rounded-full">Configured</span>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-2xs">
              <span className="text-[10px] font-black uppercase text-slate-400 block tracking-wider">Active Exams</span>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{activeQuizCount}</span>
                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 rounded-full">Live / Scheduled</span>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-2xs">
              <span className="text-[10px] font-black uppercase text-slate-400 block tracking-wider">Inactive Tests</span>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-2xl font-black text-slate-500">{inactiveQuizCount}</span>
                <span className="text-[11px] font-bold text-slate-600 bg-slate-100 dark:bg-slate-700 px-2 py-0.5 rounded-full">Archived</span>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-2xs">
              <span className="text-[10px] font-black uppercase text-slate-400 block tracking-wider">Exam Policy</span>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-sm font-black text-teal-700 dark:text-teal-400">Strictly 1 Attempt</span>
                <span className="text-[10px] font-bold text-teal-700 bg-teal-50 dark:bg-teal-950 px-2 py-0.5 rounded-full">Secured</span>
              </div>
            </div>
          </div>

          {/* ── SEARCH & FILTERS ROW ── */}
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-2xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              {/* Status Tabs */}
              <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-900 p-1 rounded-xl">
                {(['All', 'Active', 'Inactive'] as const).map(tab => (
                  <button
                    key={tab}
                    onClick={() => setStatusFilter(tab)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                      statusFilter === tab
                        ? 'bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-400 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                    }`}
                  >
                    {tab} Tests
                  </button>
                ))}
              </div>

              {/* Class Filter */}
              <select
                value={classFilter}
                onChange={e => setClassFilter(e.target.value)}
                className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 outline-none"
              >
                <option value="All">All Classes</option>
                {instituteClasses.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>

              {/* Type Filter */}
              <select
                value={typeFilter}
                onChange={e => setTypeFilter(e.target.value)}
                className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 outline-none"
              >
                <option value="All">All Types</option>
                <option value="Online Test">Online Test</option>
                <option value="Practice">Practice</option>
              </select>
            </div>

            {/* Search Box */}
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-3.5 h-3.5" />
              <input
                type="text"
                placeholder="Search title, class, section..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs outline-none focus:border-teal-500 font-semibold bg-white dark:bg-slate-900"
              />
            </div>
          </div>

          {/* ── QUIZZES DATA TABLE ── */}
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-center border-collapse text-xs">
                <thead className="bg-slate-50 dark:bg-slate-900/80 font-black text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="px-3 py-3.5 w-12">S.No</th>
                    <th className="px-3 py-3.5 text-left">Class & Sec</th>
                    <th className="px-4 py-3.5 text-left">Test Title & Type</th>
                    <th className="px-3 py-3.5">Total Qus</th>
                    <th className="px-3 py-3.5">Max Marks</th>
                    <th className="px-3 py-3.5">Pass Marks</th>
                    <th className="px-3 py-3.5">Mark / Neg</th>
                    <th className="px-3 py-3.5 text-left">
                      <div className="flex items-center gap-1 text-slate-700 dark:text-slate-300">
                        <Calendar className="w-3.5 h-3.5 text-teal-600" />
                        <span>Exam Date & Time</span>
                      </div>
                    </th>
                    <th className="px-3 py-3.5 text-left">
                      <div className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
                        <Clock className="w-3.5 h-3.5" />
                        <span>Result Date & Time</span>
                      </div>
                    </th>
                    <th className="px-3 py-3.5">Status</th>
                    <th className="px-3 py-3.5 w-16">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60 font-semibold text-slate-700 dark:text-slate-200">
                  {filteredQuizzes.map((item, idx) => (
                    <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-700/30 transition-colors relative">
                      <td className="px-3 py-3.5 text-slate-400 font-bold">{idx + 1}</td>
                      <td className="px-3 py-3.5 text-left">
                        <span className="font-extrabold text-slate-900 dark:text-white block">{item.className}</span>
                        <span className="text-[10px] text-slate-500 font-medium">{item.section}</span>
                      </td>
                      <td className="px-4 py-3.5 text-left">
                        <span className="font-extrabold text-slate-900 dark:text-white block hover:text-teal-600 cursor-pointer" onClick={() => setDetailModalQuiz(item)}>
                          {item.title}
                        </span>
                        <div className="flex items-center gap-1.5 mt-1">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-black ${item.testType === 'Online Test' ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300' : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'}`}>
                            {item.testType}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {item.subjects?.join(', ')}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-3.5 font-bold text-slate-800 dark:text-slate-100">
                        <span className="bg-slate-100 dark:bg-slate-700 px-2.5 py-1 rounded-md text-xs font-black">
                          {item.totalQus}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 font-extrabold text-teal-700 dark:text-teal-400">
                        {item.maxMarks} M
                      </td>
                      <td className="px-3 py-3.5 font-bold text-slate-600 dark:text-slate-400">
                        {item.passMarks} M
                      </td>
                      <td className="px-3 py-3.5 text-[11px]">
                        <span className="font-bold text-emerald-600">+{item.markPerAns}</span>
                        <span className="text-slate-400 mx-1">/</span>
                        <span className={`font-bold ${item.negMark === 'No Negative Mark' ? 'text-slate-400' : 'text-rose-500'}`}>
                          {item.negMark === 'No Negative Mark' ? '0' : `-${item.negMark}`}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 text-left whitespace-nowrap">
                        <span className="font-bold text-slate-800 dark:text-slate-200 block">
                          {item.examDate || 'Not scheduled'}
                        </span>
                        <span className="text-[10px] text-slate-400 flex items-center gap-1">
                          <Clock className="w-3 h-3 text-teal-600" />
                          {item.examTime || '10:00 AM'} ({item.maxTestTime} min)
                        </span>
                      </td>
                      <td className="px-3 py-3.5 text-left whitespace-nowrap">
                        <div className="bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/50 rounded-lg px-2.5 py-1">
                          <span className="font-extrabold text-amber-800 dark:text-amber-300 block text-[11px]">
                            {item.resultDate || 'Not set'}
                          </span>
                          <span className="text-[10px] text-amber-600 dark:text-amber-400 font-bold flex items-center gap-1">
                            <Clock className="w-2.5 h-2.5" />
                            {item.resultTime === 'Immediate' ? 'Immediate on submit' : item.resultTime}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-3.5">
                        <button
                          type="button"
                          onClick={() => toggleStatus(item.id, item.status)}
                          className={`px-2.5 py-1 rounded-full text-[10px] font-black cursor-pointer transition-all ${
                            item.status === 'Active'
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 hover:bg-emerald-100'
                              : 'bg-rose-50 text-rose-600 dark:bg-rose-950 dark:text-rose-300 hover:bg-rose-100'
                          }`}
                        >
                          &bull; {item.status}
                        </button>
                      </td>
                      <td className="px-3 py-3.5">
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => setActiveMenuId(activeMenuId === item.id ? null : item.id)}
                            className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-700 flex items-center justify-center hover:bg-slate-200 mx-auto transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
                          </button>
                          {activeMenuId === item.id && (
                            <div className="absolute right-0 top-8 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-30 py-1.5 w-36 animate-in fade-in zoom-in-95 duration-150 text-left">
                              <button
                                type="button"
                                onClick={() => {
                                  setDetailModalQuiz(item)
                                  setActiveMenuId(null)
                                }}
                                className="flex items-center gap-2 px-3 py-2 w-full text-left hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5 text-teal-600" /> View Details
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleStatus(item.id, item.status)}
                                className="flex items-center gap-2 px-3 py-2 w-full text-left hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5 text-emerald-500" />
                                {item.status === 'Active' ? 'Deactivate' : 'Activate'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(item.id)}
                                className="flex items-center gap-2 px-3 py-2 w-full text-left hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-bold text-rose-600 cursor-pointer border-t border-slate-100 dark:border-slate-700"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Delete Test
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredQuizzes.length === 0 && (
                    <tr>
                      <td colSpan={11} className="py-12 text-center text-slate-400 font-bold">
                        No online tests or quizzes found matching your criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 dark:border-slate-700 text-xs text-slate-400 font-semibold bg-slate-50/50 dark:bg-slate-900/30">
              <p>Showing {filteredQuizzes.length} of {quizzes.length} Entries</p>
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                <span>Enforced Policy:</span>
                <span className="bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-400 px-2 py-0.5 rounded">
                  Single Attempt &bull; Auto Lock &bull; Timed Result Release
                </span>
              </div>
            </div>
          </div>
        </>
      ) : (
        /* ═══════════════════════════════════════════════════
           CREATE EXAM / QUIZ WIZARD
           ═══════════════════════════════════════════════════ */
        <div className="animate-in slide-in-from-bottom-4 duration-300 space-y-6">
          {/* Top Wizard Bar */}
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 shadow-xs flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs font-black text-teal-600 dark:text-teal-400 uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Test Configurator</span>
              </div>
              <h1 className="text-xl font-black text-slate-900 dark:text-white mt-0.5">
                Create Online Exam / Quiz
              </h1>
              <p className="text-xs text-slate-400">
                Step {step} of 2 &bull; {step === 1 ? 'Select Target Class, Subject & Curriculum Questions' : 'Define Marking Scheme, Single-Attempt Policy & Result Schedule'}
              </p>
            </div>
            <button
              onClick={() => {
                setView('list')
                setStep(1)
              }}
              className="w-9 h-9 flex items-center justify-center rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-500 dark:text-slate-300 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Stepper matching user UI */}
          <div className="flex items-center justify-center gap-3 my-6">
            <button
              type="button"
              onClick={() => setStep(1)}
              className={`px-7 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                step === 1
                  ? 'bg-[#4338ca] text-white shadow-sm'
                  : 'bg-white border border-slate-300 text-slate-600'
              }`}
            >
              Class & Subject
            </button>
            <div className="w-12 h-[1px] bg-slate-300" />
            <button
              type="button"
              onClick={handleNextStep}
              className={`px-7 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                step === 2
                  ? 'bg-[#4338ca] text-white shadow-sm'
                  : 'bg-white border border-slate-300 text-slate-600'
              }`}
            >
              Marks
            </button>
          </div>

          <form onSubmit={handleCreateQuiz}>
            {step === 1 ? (
              /* ── STEP 1: CLASS, SUBJECT & QUESTIONS ── */
              <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6 text-xs font-semibold text-slate-700 dark:text-slate-200">
                <fieldset className="border border-slate-200 dark:border-slate-700 rounded-2xl p-6 space-y-5 bg-white dark:bg-slate-900/40">
                  <legend className="px-3 text-sm font-bold text-slate-800 dark:text-slate-100">
                    Class Information
                  </legend>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-slate-700 dark:text-slate-300 font-bold">
                      Quiz / Test Title <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Enter Quiz Title"
                      value={quizTitle}
                      onChange={e => setQuizTitle(e.target.value)}
                      className="w-full px-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl font-bold outline-none bg-white dark:bg-slate-900 focus:border-indigo-500 text-slate-900 dark:text-white"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-slate-700 dark:text-slate-300 font-bold">
                        Class <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={selectedClass}
                        onChange={e => handleClassChange(e.target.value)}
                        className="w-full px-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl font-bold outline-none bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:border-indigo-500"
                      >
                        <optgroup label="── Institute Added Classes ──">
                          {instituteClasses.map(c => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </optgroup>
                        <optgroup label="── Curriculum Classes ──">
                          {ALL_CLASSES.filter(c => !instituteClasses.some(ic => isClassMatch(ic, c))).map(c => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </optgroup>
                      </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-slate-700 dark:text-slate-300 font-bold">
                        Section <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={selectedSection}
                        onChange={e => setSelectedSection(e.target.value)}
                        className="w-full px-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl font-bold outline-none bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:border-indigo-500"
                      >
                        {['Section A', 'Section B', 'Section C', 'Section D', 'All Sections'].map(s => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-slate-700 dark:text-slate-300 font-bold">
                        Test Type <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={testType}
                        onChange={e => setTestType(e.target.value as 'Online Test' | 'Practice')}
                        className="w-full px-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl font-bold outline-none bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:border-indigo-500"
                      >
                        <option value="Online Test">Online Test</option>
                        <option value="Practice">Practice</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-slate-700 dark:text-slate-300 font-bold">
                      Subject <span className="text-red-500">*</span>
                    </label>
                    <div className="flex flex-wrap items-center gap-2 px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl min-h-[42px] bg-white dark:bg-slate-900">
                      {selectedSubjects.map(sub => (
                        <span key={sub} className="flex items-center gap-1.5 px-3 py-1 bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 rounded-full text-xs font-bold border border-indigo-200 dark:border-indigo-800">
                          {sub}
                          <button
                            type="button"
                            onClick={() => setSelectedSubjects(selectedSubjects.filter(s => s !== sub))}
                            className="text-indigo-400 hover:text-indigo-700 cursor-pointer ml-0.5"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                      <select
                        onChange={e => {
                          if (e.target.value && !selectedSubjects.includes(e.target.value)) {
                            setSelectedSubjects([...selectedSubjects, e.target.value])
                          }
                          e.target.value = ''
                        }}
                        className="text-xs font-bold outline-none bg-transparent text-slate-400 cursor-pointer"
                      >
                        <option value="">+ Add Subject</option>
                        {availableClassSubjects.filter(s => !selectedSubjects.includes(s)).map(sub => (
                          <option key={sub} value={sub}>{sub}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Centered + Pick Question button */}
                  <div className="flex justify-center pt-2">
                    <button
                      type="button"
                      onClick={() => setPickModalOpen(true)}
                      className="px-8 py-2.5 bg-[#4338ca] hover:bg-indigo-700 text-white rounded-xl font-bold shadow-md flex items-center gap-2 transition-all cursor-pointer text-xs"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Pick Question</span>
                    </button>
                  </div>
                </fieldset>

                {/* ── SELECTED QUESTIONS LIST ── */}
                <div className="border border-slate-200 dark:border-slate-700 rounded-2xl p-6 space-y-4 bg-white dark:bg-slate-900">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-800 dark:text-white">
                      Selected Questions List
                    </h3>
                    <span className="text-xs text-slate-400 font-semibold">
                      {pickedQuestionIds.length} question(s) chosen
                    </span>
                  </div>

                  {/* Picked Questions Table */}
                  <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold text-xs">
                    <table className="w-full text-center border-collapse">
                      <thead className="bg-slate-50 dark:bg-slate-800/80 font-black text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                        <tr>
                          <th className="px-3 py-3 w-12">S.No.</th>
                          <th className="px-3 py-3">Subject</th>
                          <th className="px-3 py-3">Type</th>
                          <th className="px-4 py-3 text-left">Question</th>
                          <th className="px-3 py-3 text-left">Option 1</th>
                          <th className="px-3 py-3 text-left">Option 2</th>
                          <th className="px-3 py-3 text-left">Option 3</th>
                          <th className="px-3 py-3 text-left">Option 4</th>
                          <th className="px-3 py-3">Answer</th>
                          <th className="px-3 py-3 w-14">View</th>
                          <th className="px-3 py-3 w-14">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {availableQuestions.filter(q => pickedQuestionIds.includes(q.id)).map((q, idx) => (
                          <tr key={q.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                            <td className="px-3 py-2.5 text-slate-400 font-bold">{idx + 1}</td>
                            <td className="px-3 py-2.5">
                              <span className="px-2 py-0.5 rounded text-[10px] font-black bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                                {q.subject}
                              </span>
                            </td>
                            <td className="px-3 py-2.5">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-black ${q.type === 'MCQ' ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300' : 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300'}`}>
                                {q.type}
                              </span>
                            </td>
                            <td className="px-4 py-2.5 text-left max-w-xs truncate text-slate-800 dark:text-slate-200 font-bold">
                              {q.questionText}
                            </td>
                            <td className="px-3 py-2.5 text-left text-slate-600 dark:text-slate-400 max-w-[100px] truncate">{q.option1 || '—'}</td>
                            <td className="px-3 py-2.5 text-left text-slate-600 dark:text-slate-400 max-w-[100px] truncate">{q.option2 || '—'}</td>
                            <td className="px-3 py-2.5 text-left text-slate-600 dark:text-slate-400 max-w-[100px] truncate">{q.option3 || '—'}</td>
                            <td className="px-3 py-2.5 text-left text-slate-600 dark:text-slate-400 max-w-[100px] truncate">{q.option4 || '—'}</td>
                            <td className="px-3 py-2.5 font-bold text-teal-650 dark:text-teal-400">{q.answerKey || q.answer}</td>
                            <td className="px-3 py-2.5">
                              <button
                                type="button"
                                onClick={() => openPreview(q.id)}
                                className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center hover:bg-blue-100 mx-auto cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                            </td>
                            <td className="px-3 py-2.5">
                              <button
                                type="button"
                                onClick={() => togglePickQuestion(q.id)}
                                className="w-7 h-7 rounded-lg bg-rose-50 dark:bg-rose-950 text-rose-500 flex items-center justify-center hover:bg-rose-100 mx-auto cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                        {pickedQuestionIds.length === 0 && (
                          <tr>
                            <td colSpan={11} className="py-8 text-center text-slate-400 font-bold">
                              No questions selected yet. Please click &quot;Pick Question&quot; above.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Step 1 Actions */}
                <div className="flex items-center justify-between pt-4">
                  <button
                    type="button"
                    onClick={() => setView('list')}
                    className="px-6 py-2.5 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 rounded-xl font-bold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    onClick={handleNextStep}
                    className="px-8 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-black shadow-md flex items-center gap-2 cursor-pointer transition-all"
                  >
                    <span>Proceed to Step 2: Marks & Schedule</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              /* ── STEP 2: MARKS, SINGLE ATTEMPT & RESULT DATE/TIME ── */
              <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6 text-xs font-semibold text-slate-700 dark:text-slate-200">
                
                {/* Single Attempt Banner */}
                <div className="bg-gradient-to-r from-teal-50 to-emerald-50 dark:from-teal-950/40 dark:to-emerald-950/40 border border-teal-200 dark:border-teal-800 rounded-2xl p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0">
                    <CheckCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-teal-950 dark:text-teal-200">
                      Single Attempt Examination Policy Enforced
                    </h4>
                    <p className="text-slate-600 dark:text-slate-400 text-xs mt-0.5">
                      Multiple attempts have been permanently removed. Each candidate receives exactly 1 attempt with automatic submission when the exam timer expires.
                    </p>
                  </div>
                </div>

                {/* Marks Configuration */}
                <fieldset className="border border-slate-200 dark:border-slate-700 rounded-2xl p-6 space-y-5 bg-slate-50/30 dark:bg-slate-900/20">
                  <legend className="px-3 text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                    <Award className="w-4 h-4 text-teal-600" />
                    <span>Scoring & Passing Criteria</span>
                  </legend>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-slate-500 font-bold">Total Selected Questions</label>
                      <input
                        type="number"
                        value={pickedQuestionIds.length}
                        readOnly
                        className="w-full px-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl font-black bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 outline-none"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-slate-500 font-bold">Mark Per Correct Answer</label>
                      <input
                        type="number"
                        min="1"
                        value={markPerAns}
                        onChange={e => setMarkPerAns(Math.max(1, parseInt(e.target.value) || 1))}
                        className="w-full px-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl font-black outline-none bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:border-teal-500"
                        required
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-slate-500 font-bold">Maximum Marks (Auto Calculated)</label>
                      <input
                        type="number"
                        readOnly
                        value={pickedQuestionIds.length * markPerAns}
                        className="w-full px-4 py-2.5 border border-teal-200 dark:border-teal-800 rounded-xl font-black bg-teal-50/50 dark:bg-teal-950/30 text-teal-700 dark:text-teal-300 outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-slate-500 font-bold">Negative Marking Per Incorrect Answer</label>
                      <select
                        value={negMark}
                        onChange={e => setNegMark(e.target.value)}
                        className="w-full px-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl font-bold bg-white dark:bg-slate-900 outline-none text-slate-800 dark:text-slate-100"
                      >
                        <option value="No Negative Mark">No Negative Mark (0)</option>
                        <option value="0.25">-0.25 (1/4 deduction)</option>
                        <option value="0.33">-0.33 (1/3 deduction)</option>
                        <option value="0.50">-0.50 (1/2 deduction)</option>
                        <option value="1.00">-1.00 (Full deduction)</option>
                      </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-slate-500 font-bold">Passing Marks Criteria</label>
                      <input
                        type="number"
                        min="1"
                        max={pickedQuestionIds.length * markPerAns}
                        value={passMarks}
                        onChange={e => setPassMarks(parseInt(e.target.value) || 1)}
                        className="w-full px-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl font-bold bg-white dark:bg-slate-900 outline-none text-slate-800 dark:text-slate-100 focus:border-teal-500"
                        required
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-slate-500 font-bold">Exam Duration (Minutes)</label>
                      <select
                        value={maxTestTime}
                        onChange={e => setMaxTestTime(e.target.value)}
                        className="w-full px-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl font-bold bg-white dark:bg-slate-900 outline-none text-slate-800 dark:text-slate-100"
                      >
                        <option value="15">15 Minutes</option>
                        <option value="30">30 Minutes</option>
                        <option value="45">45 Minutes</option>
                        <option value="60">60 Minutes (1 Hour)</option>
                        <option value="90">90 Minutes (1.5 Hours)</option>
                        <option value="120">120 Minutes (2 Hours)</option>
                      </select>
                    </div>
                  </div>

                  <div className="pt-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={randomizePerUser}
                        onChange={e => setRandomizePerUser(e.target.checked)}
                        className="w-4 h-4 accent-teal-600 rounded"
                      />
                      <span className="font-bold text-slate-700 dark:text-slate-200">
                        Randomize Question Order per Student (Anti-Cheating Shuffling)
                      </span>
                    </label>
                  </div>
                </fieldset>

                {/* ── EXAM DATE & START TIME ── */}
                <fieldset className="border border-slate-200 dark:border-slate-700 rounded-2xl p-6 space-y-4">
                  <legend className="px-3 text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-teal-600" />
                    <span>Exam Date & Start Time</span>
                  </legend>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-slate-500 font-bold">Date of Exam</label>
                      <input
                        type="date"
                        value={examDate}
                        onChange={e => setExamDate(e.target.value)}
                        className="w-full px-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl font-bold outline-none bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:border-teal-500"
                        required
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-slate-500 font-bold">Exam Start Time</label>
                      <input
                        type="time"
                        value={examTime}
                        onChange={e => setExamTime(e.target.value)}
                        className="w-full px-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl font-bold outline-none bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:border-teal-500"
                        required
                      />
                    </div>
                  </div>
                </fieldset>

                {/* ── RESULT DECLARATION SCHEDULE (DATE & TIME) ── */}
                <fieldset className="border-2 border-amber-300 dark:border-amber-700/60 bg-amber-50/20 dark:bg-amber-950/10 rounded-2xl p-6 space-y-4">
                  <legend className="px-3 text-sm font-black text-amber-800 dark:text-amber-300 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-600" />
                    <span>Result Declaration Schedule (Date & Time)</span>
                  </legend>

                  <div className="flex flex-wrap items-center gap-2 pb-2">
                    <span className="text-[11px] font-bold text-slate-500">Quick Release Presets:</span>
                    <button
                      type="button"
                      onClick={() => handleResultPreset('immediate')}
                      className={`px-3 py-1 rounded-lg text-[11px] font-black border transition-all cursor-pointer ${
                        resultTime === 'Immediate'
                          ? 'bg-amber-500 text-white border-amber-500'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      Immediate on Submit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleResultPreset('sameday')}
                      className={`px-3 py-1 rounded-lg text-[11px] font-black border transition-all cursor-pointer ${
                        resultTime === '17:00'
                          ? 'bg-amber-500 text-white border-amber-500'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      Same Day 05:00 PM
                    </button>
                    <button
                      type="button"
                      onClick={() => handleResultPreset('nextday')}
                      className={`px-3 py-1 rounded-lg text-[11px] font-black border transition-all cursor-pointer ${
                        resultTime === '10:00'
                          ? 'bg-amber-500 text-white border-amber-500'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      Next Day 10:00 AM
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-amber-900 dark:text-amber-300 font-black">
                        Result Declaration Date <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="date"
                        value={resultDate}
                        onChange={e => setResultDate(e.target.value)}
                        className="w-full px-4 py-2.5 border border-amber-300 dark:border-amber-700 rounded-xl font-bold outline-none bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:border-amber-500"
                        required
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-amber-900 dark:text-amber-300 font-black">
                        Result Declaration Time <span className="text-red-500">*</span>
                      </label>
                      <input
                        type={resultTime === 'Immediate' ? 'text' : 'time'}
                        value={resultTime}
                        onChange={e => setResultTime(e.target.value)}
                        className="w-full px-4 py-2.5 border border-amber-300 dark:border-amber-700 rounded-xl font-bold outline-none bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:border-amber-500"
                        placeholder="e.g. 17:00 or Immediate"
                        required
                      />
                    </div>
                  </div>
                </fieldset>

                {/* Exam Instructions */}
                <fieldset className="border border-slate-200 dark:border-slate-700 rounded-2xl p-6 space-y-3">
                  <legend className="px-3 text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                    <FileText className="w-4 h-4 text-teal-600" />
                    <span>Candidate Instructions</span>
                  </legend>
                  <textarea
                    rows={4}
                    value={instructions}
                    onChange={e => setInstructions(e.target.value)}
                    className="w-full px-4 py-3 border border-slate-200 dark:border-slate-700 rounded-xl font-semibold outline-none bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 focus:border-teal-500 resize-none"
                    placeholder="Enter examination instructions to be presented to candidate before test begins..."
                  />
                </fieldset>

                {/* Actions */}
                <div className="flex items-center justify-between pt-4">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="px-6 py-2.5 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 rounded-xl font-bold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer flex items-center gap-2"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back to Questions</span>
                  </button>

                  <button
                    type="submit"
                    className="px-8 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-black shadow-lg flex items-center gap-2 cursor-pointer transition-all active:scale-[0.99]"
                  >
                    <CheckCircle className="w-4 h-4" />
                    <span>Deploy Exam / Test</span>
                  </button>
                </div>
              </div>
            )}
          </form>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════
         PICK QUESTION MODAL
         ═══════════════════════════════════════════════════ */}
      {pickModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-2xl w-full max-w-5xl p-6 space-y-5 max-h-[92vh] overflow-y-auto text-xs font-semibold text-slate-700 dark:text-slate-200 animate-in zoom-in-95 duration-200 border border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-teal-600" />
                  <span>Curriculum Question Bank Selector</span>
                </h3>
                <p className="text-[11px] text-slate-400">
                  Select questions matching target syllabus. {pickedQuestionIds.length} question(s) currently selected.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setPickModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center hover:bg-slate-200 dark:hover:bg-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>

            {/* Filter controls inside modal */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-slate-50 dark:bg-slate-900/50 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700">
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-black text-slate-400">Search</label>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search question..."
                    value={modalSearch}
                    onChange={e => setModalSearch(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-xs font-bold outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-black text-slate-400">Subject</label>
                <select
                  value={modalSubject}
                  onChange={e => setModalSubject(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-xs font-bold outline-none"
                >
                  <option value="">All Subjects</option>
                  {['Mathematics', 'Science', 'English', 'Social Science', 'Hindi', 'Computer Science'].map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-black text-slate-400">Question Type</label>
                <select
                  value={modalQType}
                  onChange={e => setModalQType(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-xs font-bold outline-none"
                >
                  <option value="">All Types</option>
                  <option value="MCQ">MCQ (Multiple Choice)</option>
                  <option value="T&F">True & False</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-black text-slate-400">Difficulty</label>
                <select
                  value={modalDifficulty}
                  onChange={e => setModalDifficulty(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-xs font-bold outline-none"
                >
                  <option value="">All Difficulties</option>
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>
            </div>

            {/* Questions Table */}
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold">
              <table className="w-full text-center border-collapse">
                <thead className="bg-slate-50 dark:bg-slate-900/80 font-black text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="px-3 py-2.5 w-10">
                      <input
                        type="checkbox"
                        checked={
                          modalFilteredQuestions.length > 0 &&
                          modalFilteredQuestions.every(q => pickedQuestionIds.includes(q.id))
                        }
                        onChange={e =>
                          handleSelectAllVisible(
                            modalFilteredQuestions.map(q => q.id),
                            e.target.checked
                          )
                        }
                        className="accent-teal-600 w-3.5 h-3.5 cursor-pointer"
                      />
                    </th>
                    <th className="px-3 py-2.5 w-12">ID</th>
                    <th className="px-3 py-2.5">Subject</th>
                    <th className="px-3 py-2.5">Type</th>
                    <th className="px-4 py-2.5 text-left">Question</th>
                    <th className="px-3 py-2.5 text-left">Correct Answer</th>
                    <th className="px-3 py-2.5 w-12">View</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {modalFilteredQuestions.map(q => {
                    const isSelected = pickedQuestionIds.includes(q.id)
                    return (
                      <tr
                        key={q.id}
                        className={`transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-teal-50/50 dark:bg-teal-950/20'
                            : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                        }`}
                        onClick={() => togglePickQuestion(q.id)}
                      >
                        <td className="px-3 py-2.5" onClick={e => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => togglePickQuestion(q.id)}
                            className="accent-teal-600 w-3.5 h-3.5 cursor-pointer"
                          />
                        </td>
                        <td className="px-3 py-2.5 text-slate-400 font-bold">#{q.id}</td>
                        <td className="px-3 py-2.5">
                          <span className="px-2 py-0.5 rounded text-[10px] font-black bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                            {q.subject}
                          </span>
                        </td>
                        <td className="px-3 py-2.5">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-black ${q.type === 'MCQ' ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300' : 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300'}`}>
                            {q.type}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-left font-bold text-slate-900 dark:text-white max-w-md truncate">
                          {q.questionText}
                        </td>
                        <td className="px-3 py-2.5 text-left font-black text-teal-700 dark:text-teal-400">
                          {q.answerKey ? `${q.answerKey}: ` : ''}{q.answer}
                        </td>
                        <td className="px-3 py-2.5" onClick={e => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => openPreview(q.id)}
                            className="w-6 h-6 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center hover:bg-slate-200 mx-auto cursor-pointer"
                          >
                            <Eye className="w-3 h-3" />
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                  {modalFilteredQuestions.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-400 font-bold">
                        No questions match the current filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Modal Bottom Bar */}
            <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-700 pt-3">
              <span className="font-bold text-slate-600 dark:text-slate-300">
                {pickedQuestionIds.length} question(s) marked for exam
              </span>

              <button
                type="button"
                onClick={() => setPickModalOpen(false)}
                className="px-6 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-black shadow-md cursor-pointer transition-all"
              >
                Apply Selection ({pickedQuestionIds.length})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════
         CREATE QUESTION ON-THE-FLY MODAL
         ═══════════════════════════════════════════════════ */}
      {createQuestionModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-2xl w-full max-w-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto text-xs font-semibold text-slate-700 dark:text-slate-200 animate-in zoom-in-95 duration-200 border border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Plus className="w-4 h-4 text-teal-600" />
                  <span>Author Quick Question to Bank</span>
                </h3>
                <p className="text-[11px] text-slate-400">
                  Adds directly to your permanent curriculum question bank and checks it for this exam.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setCreateQuestionModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center hover:bg-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveQuickQuestion} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-black text-slate-400">Subject</label>
                  <select
                    value={newQSubject}
                    onChange={e => setNewQSubject(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl font-bold bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                  >
                    {['Mathematics', 'Science', 'English', 'Social Science', 'Hindi', 'Computer Science'].map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-black text-slate-400">Question Type</label>
                  <select
                    value={newQType}
                    onChange={e => setNewQType(e.target.value as 'MCQ' | 'T&F')}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl font-bold bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                  >
                    <option value="MCQ">Multiple Choice (MCQ)</option>
                    <option value="T&F">True & False</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-black text-slate-400">Question Text</label>
                <textarea
                  rows={3}
                  value={newQText}
                  onChange={e => setNewQText(e.target.value)}
                  placeholder="Type full question statement..."
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl font-bold bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 outline-none focus:border-teal-500 resize-none"
                  required
                />
              </div>

              {newQType === 'MCQ' ? (
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-black text-slate-400">Options & Correct Answer</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {[
                      { key: 'A', val: newQOpt1, set: setNewQOpt1 },
                      { key: 'B', val: newQOpt2, set: setNewQOpt2 },
                      { key: 'C', val: newQOpt3, set: setNewQOpt3 },
                      { key: 'D', val: newQOpt4, set: setNewQOpt4 },
                    ].map(opt => (
                      <div key={opt.key} className="flex items-center gap-2 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 bg-slate-50 dark:bg-slate-900">
                        <button
                          type="button"
                          onClick={() => setNewQAnswerKey(opt.key as any)}
                          className={`w-6 h-6 rounded-full flex items-center justify-center font-black text-xs shrink-0 cursor-pointer ${
                            newQAnswerKey === opt.key
                              ? 'bg-teal-600 text-white'
                              : 'bg-slate-200 dark:bg-slate-700 text-slate-600'
                          }`}
                        >
                          {opt.key}
                        </button>
                        <input
                          type="text"
                          placeholder={`Option ${opt.key}`}
                          value={opt.val}
                          onChange={e => opt.set(e.target.value)}
                          className="w-full bg-transparent outline-none font-bold text-xs text-slate-800 dark:text-slate-200"
                          required={opt.key === 'A' || opt.key === 'B'}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-black text-slate-400">Select Correct Binary Choice</label>
                  <div className="flex items-center gap-3">
                    {['True', 'False'].map(choice => (
                      <button
                        key={choice}
                        type="button"
                        onClick={() => setNewQAnswerKey(choice as any)}
                        className={`flex-1 py-2 rounded-xl font-black text-xs border cursor-pointer transition-all ${
                          newQAnswerKey === choice
                            ? 'bg-teal-600 text-white border-teal-600 shadow-sm'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700'
                        }`}
                      >
                        {choice}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-black text-slate-400">Explanation / Solution (Optional)</label>
                <input
                  type="text"
                  placeholder="Rationale displayed after result publication..."
                  value={newQExplanation}
                  onChange={e => setNewQExplanation(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl font-bold bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setCreateQuestionModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-black shadow-md cursor-pointer transition-all"
                >
                  Save & Select Question
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════
         SELECTED QUESTION PREVIEW STEP-THROUGH MODAL
         ═══════════════════════════════════════════════════ */}
      {selectedQuestionModalOpen && currentPreviewQuestion && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-2xl w-full max-w-2xl p-6 space-y-5 animate-in zoom-in-95 duration-200 text-xs font-semibold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300 rounded-lg text-xs font-black">
                  Question {activePreviewIndex + 1} of {pickedQuestionIds.length}
                </span>
                <span className="text-slate-400 font-bold">
                  {currentPreviewQuestion.subject} &bull; {currentPreviewQuestion.className}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedQuestionModalOpen(false)}
                className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center hover:bg-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>

            {/* Question Details */}
            <div className="space-y-4">
              <div>
                <span className="text-[10px] uppercase font-black text-slate-400 tracking-wider">Question Statement</span>
                <p className="text-sm font-bold text-slate-900 dark:text-white mt-1 leading-relaxed">
                  {currentPreviewQuestion.questionText}
                </p>
              </div>

              {/* Options */}
              <div className="space-y-2">
                <span className="text-[10px] uppercase font-black text-slate-400 tracking-wider">Answer Choices</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    { label: 'A', value: currentPreviewQuestion.option1 },
                    { label: 'B', value: currentPreviewQuestion.option2 },
                    { label: 'C', value: currentPreviewQuestion.option3 },
                    { label: 'D', value: currentPreviewQuestion.option4 },
                  ].filter(opt => !!opt.value).map(opt => {
                    const isCorrect = currentPreviewQuestion.answerKey === opt.label || currentPreviewQuestion.answer === opt.value
                    return (
                      <div
                        key={opt.label}
                        className={`flex items-center gap-3 p-3 rounded-xl border ${
                          isCorrect
                            ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30'
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900'
                        }`}
                      >
                        <span className={`w-6 h-6 rounded-full flex items-center justify-center font-black text-xs shrink-0 ${
                          isCorrect ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-700'
                        }`}>
                          {opt.label}
                        </span>
                        <span className="font-bold text-slate-800 dark:text-slate-200">{opt.value}</span>
                        {isCorrect && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 ml-auto shrink-0" />
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>

              {currentPreviewQuestion.explanation && (
                <div className="bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-xl p-3">
                  <span className="text-[10px] uppercase font-black text-blue-700 dark:text-blue-400 block">Explanation</span>
                  <p className="text-xs text-blue-900 dark:text-blue-200 mt-0.5">{currentPreviewQuestion.explanation}</p>
                </div>
              )}
            </div>

            {/* Stepper Footer */}
            <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-700 pt-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={activePreviewIndex === 0}
                  onClick={() => setActivePreviewIndex(activePreviewIndex - 1)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  &laquo; Previous Question
                </button>
                <button
                  type="button"
                  disabled={activePreviewIndex === pickedQuestionIds.length - 1}
                  onClick={() => setActivePreviewIndex(activePreviewIndex + 1)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  Next Question &raquo;
                </button>
              </div>

              <button
                type="button"
                onClick={() => setSelectedQuestionModalOpen(false)}
                className="px-6 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-black shadow-md cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════
         VIEW DETAILS MODAL (FOR EXAM SCHEDULE & QUESTIONS)
         ═══════════════════════════════════════════════════ */}
      {detailModalQuiz && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-2xl w-full max-w-4xl p-6 space-y-5 max-h-[90vh] overflow-y-auto text-xs font-semibold text-slate-700 dark:text-slate-200 animate-in zoom-in-95 duration-200 border border-slate-200 dark:border-slate-700">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-black ${detailModalQuiz.testType === 'Online Test' ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300' : 'bg-emerald-50 text-emerald-700'}`}>
                    {detailModalQuiz.testType}
                  </span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-black ${detailModalQuiz.status === 'Active' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600'}`}>
                    {detailModalQuiz.status}
                  </span>
                </div>
                <h2 className="text-lg font-black text-slate-900 dark:text-white mt-1">
                  {detailModalQuiz.title}
                </h2>
                <p className="text-slate-400 text-xs">
                  {detailModalQuiz.className} &bull; {detailModalQuiz.section} &bull; Subjects: {detailModalQuiz.subjects?.join(', ')}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setDetailModalQuiz(null)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center hover:bg-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Exam Timing & Result Declaration Highlight Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-teal-50/50 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 rounded-2xl p-4">
                <span className="text-[10px] uppercase font-black text-teal-700 dark:text-teal-400 block tracking-wider flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Exam Window & Schedule</span>
                </span>
                <p className="text-base font-black text-slate-900 dark:text-white mt-1">
                  {detailModalQuiz.examDate} at {detailModalQuiz.examTime}
                </p>
                <div className="flex items-center gap-2 mt-1 text-slate-600 dark:text-slate-400 text-xs">
                  <span>Duration: {detailModalQuiz.maxTestTime} Minutes</span>
                  <span>&bull;</span>
                  <span className="font-bold text-teal-700 dark:text-teal-400">Strictly 1 Attempt</span>
                </div>
              </div>

              <div className="bg-amber-50/70 dark:bg-amber-950/30 border-2 border-amber-300 dark:border-amber-700/60 rounded-2xl p-4">
                <span className="text-[10px] uppercase font-black text-amber-800 dark:text-amber-300 block tracking-wider flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-amber-600" />
                  <span>Result Declaration Schedule</span>
                </span>
                <p className="text-base font-black text-amber-900 dark:text-amber-200 mt-1">
                  {detailModalQuiz.resultDate} at {detailModalQuiz.resultTime === 'Immediate' ? 'Immediate on Submission' : detailModalQuiz.resultTime}
                </p>
                <p className="text-[11px] text-amber-700 dark:text-amber-400 mt-1">
                  Student scorecards & full solution keys will be unlocked automatically on this schedule.
                </p>
              </div>
            </div>

            {/* Metrics Chips */}
            <div className="grid grid-cols-4 gap-3">
              <div className="border border-slate-200 dark:border-slate-700 rounded-xl p-3 bg-slate-50 dark:bg-slate-900">
                <span className="text-[10px] font-bold text-slate-400 block">Questions</span>
                <span className="text-base font-black text-slate-800 dark:text-white">{detailModalQuiz.totalQus}</span>
              </div>
              <div className="border border-slate-200 dark:border-slate-700 rounded-xl p-3 bg-slate-50 dark:bg-slate-900">
                <span className="text-[10px] font-bold text-slate-400 block">Max Marks</span>
                <span className="text-base font-black text-teal-600">{detailModalQuiz.maxMarks} M</span>
              </div>
              <div className="border border-slate-200 dark:border-slate-700 rounded-xl p-3 bg-slate-50 dark:bg-slate-900">
                <span className="text-[10px] font-bold text-slate-400 block">Pass Marks</span>
                <span className="text-base font-black text-slate-800 dark:text-white">{detailModalQuiz.passMarks} M</span>
              </div>
              <div className="border border-slate-200 dark:border-slate-700 rounded-xl p-3 bg-slate-50 dark:bg-slate-900">
                <span className="text-[10px] font-bold text-slate-400 block">Negative Marking</span>
                <span className="text-base font-black text-rose-500">{detailModalQuiz.negMark}</span>
              </div>
            </div>

            {/* Questions Included */}
            <div className="space-y-3">
              <h4 className="text-xs font-black uppercase text-slate-400 tracking-wider">
                Assigned Curriculum Questions ({detailModalQuiz.questionIds?.length || detailModalQuiz.totalQus})
              </h4>
              <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                {(detailModalQuiz.questionIds || []).map((qId, i) => {
                  const q = availableQuestions.find(item => item.id === qId)
                  if (!q) {
                    return (
                      <div key={qId} className="border border-slate-200 rounded-xl p-3 text-slate-400">
                        Question #{qId}
                      </div>
                    )
                  }
                  return (
                    <div key={qId} className="border border-slate-200 dark:border-slate-700 rounded-xl p-3 bg-slate-50/50 dark:bg-slate-900/40 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-extrabold text-teal-700 dark:text-teal-400">
                          Q{i + 1}. {q.subject} ({q.type} &bull; {q.difficulty})
                        </span>
                        <span className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 px-2 py-0.5 rounded text-[10px] font-black">
                          Ans: {q.answerKey ? `${q.answerKey} - ` : ''}{q.answer}
                        </span>
                      </div>
                      <p className="text-slate-800 dark:text-slate-200 font-bold">{q.questionText}</p>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="flex items-center justify-end pt-3 border-t border-slate-100 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setDetailModalQuiz(null)}
                className="px-6 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
