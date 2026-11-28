'use client'

import React, { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import {
  Search, Plus, Pencil, Trash2, X, CheckCircle2, Clock, Award, Check,
  Eye, HelpCircle, ArrowRight, ArrowLeft, Image as ImageIcon, Upload,
  FileText, Calendar, Filter, Sparkles, BookOpen, AlertCircle, ChevronRight,
  Layers, Shuffle, CheckSquare, Square, RefreshCw, Send, CheckCircle,
  Copy, ChevronDown, ChevronUp, Dices, ArrowUpDown, ListFilter, SlidersHorizontal,
  LayoutGrid, List, BarChart2, Users
} from 'lucide-react'
import { toast } from 'sonner'
import ExamResultsModal from '@/components/exam/ExamResultsModal'
import {
  CLASS_SUBJECTS_MAP,
  ALL_CLASSES,
  getSubjectsForClass,
  INITIAL_CURRICULUM_QUESTIONS as DEFAULT_QUESTIONS
} from '@/lib/curriculum'
import {
  QuestionRecord,
  INITIAL_CURRICULUM_QUESTIONS,
  CLASS_1_ENGLISH_QUESTIONS,
  loadInstituteClasses,
  isClassMatch,
  getInstituteSubjectsForClass,
  getQuestionOptions,
  OPTION_LETTERS
} from '../questions/page'
import { fetchCurrentInstituteSlug } from '@/app/institute/actions'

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
  const [schoolSlug, setSchoolSlug] = useState<string>('cosmopolitan-inter')

  // Stepper state for Test Wizard
  const [step, setStep] = useState<1 | 2>(1)

  // Step 1: Class & Subject & Questions
  const [quizTitle, setQuizTitle] = useState('')
  const [selectedClass, setSelectedClass] = useState('')
  const [selectedSection, setSelectedSection] = useState('All Sections')
  const [testType, setTestType] = useState<'Online Test' | 'Practice'>('Online Test')
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([])
  const [pickedQuestionIds, setPickedQuestionIds] = useState<number[]>([])

  // Question Picker Interactive State
  const [pickerSubjectTab, setPickerSubjectTab] = useState<string>('All')
  const [pickerSearch, setPickerSearch] = useState<string>('')
  const [pickerDifficulty, setPickerDifficulty] = useState<string>('')
  const [pickerType, setPickerType] = useState<string>('')
  const [pickerViewMode, setPickerViewMode] = useState<'cards' | 'table'>('cards')
  const [pickerScopeAllClasses, setPickerScopeAllClasses] = useState<boolean>(false)
  const [scoringMode, setScoringMode] = useState<'uniform' | 'native'>('uniform')
  const [randomizeOptions, setRandomizeOptions] = useState<boolean>(false)

  const TITLE_SUGGESTIONS = [
    'Mid-Term Assessment Examination',
    'Unit Test 1 (Curriculum Evaluation)',
    'Weekly Diagnostic Quiz',
    'Periodic Assessment 2',
    'Term-End Comprehensive Exam'
  ]

  // Load institute added classes
  useEffect(() => {
    const loaded = loadInstituteClasses(availableQuestions)
    setInstituteClasses(loaded)
  }, [availableQuestions])

  // Dynamically derive available subjects based on selected class
  const availableClassSubjects = useMemo(() => {
    if (!selectedClass) return []
    return getInstituteSubjectsForClass(selectedClass, availableQuestions)
  }, [selectedClass, availableQuestions])

  const [editingQuizId, setEditingQuizId] = useState<number | null>(null)

  const handleOpenCreateTest = () => {
    setEditingQuizId(null)
    setQuizTitle('')
    setSelectedClass('')
    setSelectedSection('All Sections')
    setSelectedSubjects([])
    setPickedQuestionIds([])
    setPickerSubjectTab('All')
    setPickerSearch('')
    setPickerDifficulty('')
    setPickerType('')
    setStep(1)
    setView('add')
  }

  const handleEditQuiz = (quiz: QuizRecord) => {
    setEditingQuizId(quiz.id)
    setQuizTitle(quiz.title || '')
    setSelectedClass(quiz.className || '')
    setSelectedSection(quiz.section || 'All Sections')
    setSelectedSubjects(quiz.subjects || [])
    setTestType(quiz.testType || 'Online Test')
    setPickedQuestionIds(quiz.questionIds || [])
    setMarkPerAns(quiz.markPerAns || 5)
    setNegMark(quiz.negMark || '0.25')
    setPassMarks(quiz.passMarks || 10)
    setMaxTestTime(quiz.maxTestTime || '45')
    setRandomizePerUser(quiz.randomizePerUser ?? true)
    setExamDate(quiz.examDate || new Date().toISOString().split('T')[0])
    setExamTime(quiz.examTime || '10:00')
    setResultDate(quiz.resultDate || new Date().toISOString().split('T')[0])
    setResultTime(quiz.resultTime || '17:00')
    setResultMode(quiz.resultMode || 'custom')
    setInstructions(
      quiz.instructions ||
      '1. Each student is permitted strictly one (1) attempt for this online examination.\n2. All questions are compulsory unless specified otherwise.\n3. Do not refresh or navigate away from the test window during the active session.\n4. Responses are automatically saved and locked upon final submission.'
    )
    setPickerSubjectTab('All')
    setPickerSearch('')
    setPickerDifficulty('')
    setPickerType('')
    setStep(1)
    if (detailModalQuiz) {
      setDetailModalQuiz(null)
    }
    setView('add')
    toast.info(`Editing exam "${quiz.title}". You can modify questions, timing, marks and schedule.`)
  }

  const handleClassChange = (newClass: string) => {
    setSelectedClass(newClass)
    setSelectedSubjects([])
    setPickedQuestionIds([])
    setPickerSubjectTab('All')
    setPickerSearch('')
    if (newClass) {
      toast.info(`Selected ${newClass}. Please select subject(s) below to view questions.`)
    }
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

  // Results Modal State
  const [resultsModalQuiz, setResultsModalQuiz] = useState<QuizRecord | null>(null)
  const [studentAttempts, setStudentAttempts] = useState<Record<string, any>>({})

  const getAttemptsForQuiz = (quizId: number) => {
    return Object.values(studentAttempts).filter((a: any) => a?.quizId === quizId)
  }

  const handleOpenResults = (quiz: QuizRecord) => {
    try {
      const savedAttemptsRaw = localStorage.getItem('school_student_attempts')
      if (savedAttemptsRaw) {
        setStudentAttempts(JSON.parse(savedAttemptsRaw))
      }
    } catch (e) {}
    setResultsModalQuiz(quiz)
  }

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
    // 0. Load institute slug
    try {
      const cached = localStorage.getItem('school_current_slug')
      if (cached) setSchoolSlug(cached)
    } catch (e) {}

    fetchCurrentInstituteSlug().then(slug => {
      if (slug) {
        setSchoolSlug(slug)
        localStorage.setItem('school_current_slug', slug)
      }
    })

    // 1. Load questions
    const savedQuestions = localStorage.getItem('school_questions')
    let loadedQuestions = INITIAL_CURRICULUM_QUESTIONS
    if (savedQuestions) {
      try {
        const parsed = JSON.parse(savedQuestions)
        if (Array.isArray(parsed) && parsed.length > 0) {
          const missingClass1English = CLASS_1_ENGLISH_QUESTIONS.filter(
            c1q => !parsed.some((pq: QuestionRecord) => pq.id === c1q.id || (isClassMatch(pq.className, 'Class 1') && pq.subject?.toLowerCase() === 'english' && pq.questionText === c1q.questionText))
          )
          if (missingClass1English.length > 0) {
            loadedQuestions = [...missingClass1English, ...parsed]
            localStorage.setItem('school_questions', JSON.stringify(loadedQuestions))
          } else {
            loadedQuestions = parsed
          }
          setAvailableQuestions(loadedQuestions)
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
    // 4. Load student attempts
    try {
      const savedAttemptsRaw = localStorage.getItem('school_student_attempts')
      if (savedAttemptsRaw) {
        setStudentAttempts(JSON.parse(savedAttemptsRaw))
      }
    } catch (e) {
      console.error('Error reading student attempts:', e)
    }
  }, [])

  // Calculated Max Marks
  const calculatedMaxMarks = useMemo(() => {
    if (scoringMode === 'native') {
      return pickedQuestionIds.reduce((sum, qId) => {
        const q = availableQuestions.find(item => item.id === qId)
        return sum + (q?.marks || 1)
      }, 0)
    }
    return pickedQuestionIds.length * markPerAns
  }, [scoringMode, pickedQuestionIds, availableQuestions, markPerAns])

  // Auto-calculate passing marks recommendation when picked count or markPerAns changes
  useEffect(() => {
    if (passMarks > calculatedMaxMarks || passMarks === 0) {
      setPassMarks(Math.max(1, Math.round(calculatedMaxMarks * 0.4)))
    }
  }, [calculatedMaxMarks])

  // Class scoped questions (respects selectedClass AND selectedSubjects)
  const classScopedQuestions = useMemo(() => {
    if (pickerScopeAllClasses) return availableQuestions
    if (!selectedClass || selectedSubjects.length === 0) return []
    return availableQuestions.filter(q =>
      isClassMatch(q.className, selectedClass) && selectedSubjects.includes(q.subject)
    )
  }, [availableQuestions, selectedClass, selectedSubjects, pickerScopeAllClasses])

  // Question counts by subject for current class
  const classSubjectCounts = useMemo(() => {
    if (!selectedClass) return {}
    const map: Record<string, number> = {}
    availableQuestions
      .filter(q => isClassMatch(q.className, selectedClass))
      .forEach(q => {
        map[q.subject] = (map[q.subject] || 0) + 1
      })
    return map
  }, [availableQuestions, selectedClass])

  // Filtered questions in the question picker
  const pickerFilteredQuestions = useMemo(() => {
    return classScopedQuestions.filter(q => {
      if (pickerSubjectTab !== 'All' && q.subject !== pickerSubjectTab) return false
      if (pickerDifficulty && q.difficulty !== pickerDifficulty) return false
      if (pickerType && q.type !== pickerType) return false
      if (pickerSearch) {
        const query = pickerSearch.toLowerCase()
        const matchText = q.questionText.toLowerCase().includes(query)
        const matchSubject = q.subject.toLowerCase().includes(query)
        const matchTopic = (q.topic || '').toLowerCase().includes(query)
        if (!matchText && !matchSubject && !matchTopic) return false
      }
      return true
    })
  }, [classScopedQuestions, pickerSubjectTab, pickerDifficulty, pickerType, pickerSearch])

  // Select all or deselect all visible questions in picker
  const handleSelectAllVisible = (selectAll: boolean) => {
    const visibleIds = pickerFilteredQuestions.map(q => q.id)
    if (selectAll) {
      const merged = Array.from(new Set([...pickedQuestionIds, ...visibleIds]))
      setPickedQuestionIds(merged)
      toast.success(`Selected all ${visibleIds.length} visible questions!`)
    } else {
      setPickedQuestionIds(pickedQuestionIds.filter(id => !visibleIds.includes(id)))
      toast.info('Deselected visible questions.')
    }
  }

  // Randomly pick N questions from class questions
  const handleRandomPick = (count: number) => {
    const candidates = pickerFilteredQuestions.filter(q => !pickedQuestionIds.includes(q.id))
    if (candidates.length === 0) {
      toast.info('All questions currently displayed are already selected.')
      return
    }
    const shuffled = [...candidates].sort(() => 0.5 - Math.random())
    const chosen = shuffled.slice(0, count).map(q => q.id)
    setPickedQuestionIds(prev => [...prev, ...chosen])
    toast.success(`Randomly selected ${chosen.length} questions!`)
  }

  // Move a question up or down in the test order
  const handleMoveQuestion = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1
    if (targetIdx < 0 || targetIdx >= pickedQuestionIds.length) return
    const copy = [...pickedQuestionIds]
    const temp = copy[index]
    copy[index] = copy[targetIdx]
    copy[targetIdx] = temp
    setPickedQuestionIds(copy)
  }

  // Subject pill toggle in Step 1
  const handleSubjectToggle = (sub: string) => {
    if (selectedSubjects.includes(sub)) {
      const updated = selectedSubjects.filter(s => s !== sub)
      setSelectedSubjects(updated)
      // Remove any picked questions that belonged to this deselected subject
      const removedQIds = availableQuestions.filter(q => q.subject === sub).map(q => q.id)
      setPickedQuestionIds(prev => prev.filter(id => !removedQIds.includes(id)))
      if (pickerSubjectTab === sub) {
        setPickerSubjectTab('All')
      }
    } else {
      setSelectedSubjects(prev => [...prev, sub])
    }
  }

  const handleSelectAllSubjects = () => {
    setSelectedSubjects(availableClassSubjects)
    toast.success(`Selected all ${availableClassSubjects.length} subjects for ${selectedClass}!`)
  }

  const handleClearAllSubjects = () => {
    setSelectedSubjects([])
    setPickedQuestionIds([])
    setPickerSubjectTab('All')
  }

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
    const target = quizzes.find(q => q.id === id)
    const title = target?.title || 'this test'
    if (confirm(`Are you sure you want to delete exam "${title}"? This cannot be undone.`)) {
      const updated = quizzes.filter(q => q.id !== id)
      setQuizzes(updated)
      localStorage.setItem('school_quizzes', JSON.stringify(updated))
      setActiveMenuId(null)
      if (detailModalQuiz?.id === id) {
        setDetailModalQuiz(null)
      }
      toast.success(`Exam "${title}" deleted successfully.`)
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
    if (selectedSubjects.length === 0) {
      toast.error('Please select at least one Subject.')
      return
    }
    if (pickedQuestionIds.length === 0) {
      toast.error('Please pick at least 1 question for the quiz.')
      return
    }
    setStep(2)
  }

  // Submit Create or Update Quiz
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

    if (editingQuizId) {
      const existing = quizzes.find(q => q.id === editingQuizId)
      const updatedQuiz: QuizRecord = {
        id: editingQuizId,
        className: selectedClass,
        section: '',
        title: quizTitle.trim(),
        totalQus: pickedQuestionIds.length,
        maxMarks: calculatedMaxMarks,
        passMarks,
        markPerAns,
        negMark,
        maxTestTime,
        createdAt: existing?.createdAt || (new Date().toLocaleDateString('en-GB') + '\n' + new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })),
        status: existing?.status || 'Active',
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

      const updated = quizzes.map(q => q.id === editingQuizId ? updatedQuiz : q)
      setQuizzes(updated)
      localStorage.setItem('school_quizzes', JSON.stringify(updated))

      setEditingQuizId(null)
      setQuizTitle('')
      setSelectedClass('')
      setSelectedSection('All Sections')
      setSelectedSubjects([])
      setPickedQuestionIds([])
      setStep(1)
      setView('list')
      toast.success(`Exam "${updatedQuiz.title}" updated successfully!`)
      return
    }

    const newQuiz: QuizRecord = {
      id: Date.now(),
      className: selectedClass,
      section: '',
      title: quizTitle.trim(),
      totalQus: pickedQuestionIds.length,
      maxMarks: calculatedMaxMarks,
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
    setEditingQuizId(null)
    setQuizTitle('')
    setSelectedClass('')
    setSelectedSection('All Sections')
    setSelectedSubjects([])
    setPickedQuestionIds([])
    setStep(1)
    setView('list')
    toast.success(`Exam "${newQuiz.title}" created successfully with ${newQuiz.totalQus} questions!`)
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
  const handleSelectAllModalVisible = (visibleIds: number[], selectAll: boolean) => {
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
      section: '',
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
                  <span className="bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300 text-[10px] font-black px-2 py-0.5 rounded-full font-mono">
                    /{schoolSlug}/exam
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Share this dedicated school link with candidates: <strong className="font-mono text-indigo-700 dark:text-indigo-300">{`${typeof window !== 'undefined' ? window.location.origin : ''}/${schoolSlug}/exam`}</strong>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const url = `${window.location.origin}/${schoolSlug}/exam`
                  navigator.clipboard.writeText(url)
                  toast.success('School Exam portal URL copied to clipboard: ' + url)
                }}
                className="px-3.5 py-1.5 bg-white dark:bg-slate-800 border border-indigo-200 dark:border-indigo-700 hover:bg-indigo-50 text-indigo-700 dark:text-indigo-300 rounded-xl text-xs font-bold transition-all shadow-2xs cursor-pointer flex items-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Student URL</span>
              </button>

              <Link
                href={`/${schoolSlug}/exam`}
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
                type="button"
                onClick={handleOpenCreateTest}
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
                placeholder="Search title, class..."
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
                    <th className="px-3 py-3.5 text-left">Class</th>
                    <th className="px-4 py-3.5 text-left">Test Title &amp; Type</th>
                    <th className="px-3 py-3.5">Total Qus</th>
                    <th className="px-3 py-3.5">Max Marks</th>
                    <th className="px-3 py-3.5">Pass Marks</th>
                    <th className="px-3 py-3.5">Mark / Neg</th>
                    <th className="px-3 py-3.5 text-left">
                      <div className="flex items-center gap-1 text-slate-700 dark:text-slate-300">
                        <Calendar className="w-3.5 h-3.5 text-teal-600" />
                        <span>Exam Date &amp; Time</span>
                      </div>
                    </th>
                    <th className="px-3 py-3.5 text-left">
                      <div className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
                        <Clock className="w-3.5 h-3.5" />
                        <span>Result Date &amp; Time</span>
                      </div>
                    </th>
                    <th className="px-3 py-3.5">Status</th>
                    <th className="px-3 py-3.5 w-28 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60 font-semibold text-slate-700 dark:text-slate-200">
                  {filteredQuizzes.map((item, idx) => (
                    <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-700/30 transition-colors relative">
                      <td className="px-3 py-3.5 text-slate-400 font-bold">{idx + 1}</td>
                      <td className="px-3 py-3.5 text-left font-black text-slate-900 dark:text-white">
                        {item.className}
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
                          <button
                            type="button"
                            onClick={() => handleOpenResults(item)}
                            className="px-2 py-0.5 rounded text-[10px] font-black bg-purple-50 hover:bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300 dark:hover:bg-purple-900 border border-purple-200/70 dark:border-purple-800/70 flex items-center gap-1 cursor-pointer transition shadow-2xs"
                            title="Click to view student results and attempts"
                          >
                            <Users className="w-3 h-3" />
                            <span>{getAttemptsForQuiz(item.id).length} Attempts</span>
                          </button>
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
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenResults(item)}
                            className="w-8 h-8 rounded-lg bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 hover:bg-purple-100 dark:hover:bg-purple-900 border border-purple-200/70 dark:border-purple-800/60 flex items-center justify-center transition cursor-pointer shadow-2xs"
                            title="View Results & Attempted Students"
                          >
                            <BarChart2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDetailModalQuiz(item)}
                            className="w-8 h-8 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 hover:bg-teal-100 dark:hover:bg-teal-900 border border-teal-200/70 dark:border-teal-800/60 flex items-center justify-center transition cursor-pointer shadow-2xs"
                            title="View Exam Details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEditQuiz(item)}
                            className="w-8 h-8 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 hover:bg-sky-100 dark:hover:bg-sky-900 border border-sky-200/70 dark:border-sky-800/60 flex items-center justify-center transition cursor-pointer shadow-2xs"
                            title="Edit Exam"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(item.id)}
                            className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900 border border-rose-200/70 dark:border-rose-800/60 flex items-center justify-center transition cursor-pointer shadow-2xs"
                            title="Delete Exam"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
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
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Online Exam &amp; Quiz Configurator</span>
              </div>
              <h1 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white mt-1">
                {editingQuizId ? 'Edit Online Exam / Quiz' : 'Create Online Exam / Quiz'}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {step === 1
                  ? (editingQuizId ? 'Step 1 of 2: Update Target Class, Exam Title & Pick Questions' : 'Step 1 of 2: Set Target Class, Exam Title & Pick Questions from Curriculum Question Bank')
                  : 'Step 2 of 2: Configure Scoring Scheme, Duration, Anti-Cheating & Results Schedule'}
              </p>
            </div>

            {/* Live Stats Pill & Close */}
            <div className="flex items-center gap-3">
              <div className="hidden sm:flex items-center gap-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-4 py-2 rounded-2xl text-xs font-bold text-slate-600 dark:text-slate-300 shadow-2xs">
                <span className="text-indigo-600 font-black">{selectedClass || 'No Class Selected'}</span>
                <span className="text-slate-300">&bull;</span>
                <span className="text-teal-600 font-black">{pickedQuestionIds.length} Questions</span>
                <span className="text-slate-300">&bull;</span>
                <span className="text-amber-600 font-black">{calculatedMaxMarks} Marks</span>
              </div>

              <button
                type="button"
                onClick={() => {
                  setEditingQuizId(null)
                  setView('list')
                  setStep(1)
                }}
                className="w-9 h-9 flex items-center justify-center rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-500 dark:text-slate-300 transition-colors cursor-pointer"
                title="Exit Quiz Builder"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Stepper Navigation */}
          <div className="flex items-center justify-center gap-3 sm:gap-6 my-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className={`px-5 sm:px-8 py-2.5 rounded-full text-xs font-black transition-all cursor-pointer flex items-center gap-2 ${
                step === 1
                  ? 'bg-indigo-600 text-white shadow-md ring-2 ring-indigo-500/20'
                  : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50'
              }`}
            >
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black ${
                step === 1 ? 'bg-white text-indigo-600' : 'bg-slate-200 dark:bg-slate-700 text-slate-600'
              }`}>
                1
              </span>
              <span>1. Exam Details &amp; Pick Questions</span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                step === 1 ? 'bg-indigo-800 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-600'
              }`}>
                {pickedQuestionIds.length} Qs
              </span>
            </button>

            <div className="w-8 sm:w-16 h-[2px] bg-slate-200 dark:bg-slate-700" />

            <button
              type="button"
              onClick={handleNextStep}
              className={`px-5 sm:px-8 py-2.5 rounded-full text-xs font-black transition-all cursor-pointer flex items-center gap-2 ${
                step === 2
                  ? 'bg-indigo-600 text-white shadow-md ring-2 ring-indigo-500/20'
                  : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50'
              }`}
            >
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black ${
                step === 2 ? 'bg-white text-indigo-600' : 'bg-slate-200 dark:bg-slate-700 text-slate-600'
              }`}>
                2
              </span>
              <span>2. Scoring, Timer &amp; Schedule</span>
            </button>
          </div>

          <form onSubmit={handleCreateQuiz} className="space-y-6">
            {step === 1 ? (
              /* ── STEP 1: CLASS, SUBJECT & INTEGRATED QUESTION PICKER ── */
              <div className="space-y-6">
                
                {/* ── CARD 1: TEST INFORMATION & TARGET ── */}
                <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 sm:p-7 shadow-xs space-y-5">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
                    <div className="flex items-center gap-2.5">
                      <span className="w-6 h-6 rounded-lg bg-indigo-600 text-white text-xs font-black flex items-center justify-center">1</span>
                      <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">
                        Exam Classification &amp; Target Batch
                      </h3>
                    </div>
                    <span className="text-[11px] font-bold text-slate-400">Class &bull; Subjects</span>
                  </div>

                  {/* Quiz / Test Title with Suggestions */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        Quiz / Test Title <span className="text-rose-500">*</span>
                      </label>
                      <span className="text-[11px] text-slate-400 font-medium">Quick suggestions below:</span>
                    </div>
                    <input
                      type="text"
                      placeholder="e.g. Mid-Term Science &amp; Mathematics Olympiad"
                      value={quizTitle}
                      onChange={e => setQuizTitle(e.target.value)}
                      className="w-full px-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl font-bold outline-none bg-slate-50 dark:bg-slate-900 focus:bg-white focus:border-indigo-500 text-slate-900 dark:text-white text-xs"
                      required
                    />
                    {/* Suggestions chips */}
                    <div className="flex items-center gap-1.5 flex-wrap pt-1">
                      <span className="text-[10px] font-bold text-slate-400">Suggestions:</span>
                      {TITLE_SUGGESTIONS.map(sug => (
                        <button
                          key={sug}
                          type="button"
                          onClick={() => setQuizTitle(selectedClass ? `${selectedClass} ${sug}` : sug)}
                          className="px-2.5 py-0.5 rounded-lg text-[10.5px] font-bold bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-indigo-50 hover:text-indigo-600 transition cursor-pointer"
                        >
                          + {sug}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Class & Test Type */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-semibold">
                    {/* Class */}
                    <div className="space-y-1">
                      <label className="text-slate-700 dark:text-slate-300 font-bold block">
                        Class <span className="text-rose-500">*</span>
                      </label>
                      <select
                        value={selectedClass}
                        onChange={e => handleClassChange(e.target.value)}
                        className="w-full px-3.5 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl font-bold outline-none bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:border-indigo-500 cursor-pointer shadow-2xs"
                      >
                        <option value="">-- Select Class --</option>
                        {instituteClasses.map(c => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>

                    {/* Test Type */}
                    <div className="space-y-1">
                      <label className="text-slate-700 dark:text-slate-300 font-bold block">
                        Test Format <span className="text-rose-500">*</span>
                      </label>
                      <select
                        value={testType}
                        onChange={e => setTestType(e.target.value as 'Online Test' | 'Practice')}
                        className="w-full px-3.5 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl font-bold outline-none bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:border-indigo-500 cursor-pointer shadow-2xs"
                      >
                        <option value="Online Test">Online Test (Scheduled CBT Exam)</option>
                        <option value="Practice">Practice Quiz (Self-Paced)</option>
                      </select>
                    </div>
                  </div>

                  {/* Target Subjects with question count pills */}
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        Applicable Subjects ({selectedSubjects.length}{availableClassSubjects.length > 0 ? ` of ${availableClassSubjects.length}` : ''} Selected) <span className="text-rose-500">*</span>
                      </label>
                      {selectedClass && availableClassSubjects.length > 0 && (
                        <div className="flex items-center gap-2">
                          {selectedSubjects.length < availableClassSubjects.length ? (
                            <button
                              type="button"
                              onClick={handleSelectAllSubjects}
                              className="text-[11px] font-bold text-indigo-600 hover:underline cursor-pointer"
                            >
                              Select All ({availableClassSubjects.length})
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={handleClearAllSubjects}
                              className="text-[11px] font-bold text-slate-500 hover:underline cursor-pointer"
                            >
                              Clear All
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {!selectedClass ? (
                      <div className="p-4 bg-slate-50 dark:bg-slate-900/40 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 text-center">
                        <p className="text-xs text-slate-400 font-bold">
                          Please select a Class above to choose applicable subjects.
                        </p>
                      </div>
                    ) : availableClassSubjects.length === 0 ? (
                      <div className="p-4 bg-slate-50 dark:bg-slate-900/40 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 text-center">
                        <p className="text-xs text-slate-400 font-bold">
                          No subjects configured for {selectedClass}. Add questions/subjects in the Question Bank.
                        </p>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2 p-3 bg-slate-50 dark:bg-slate-900/60 rounded-2xl border border-slate-200 dark:border-slate-700">
                        {availableClassSubjects.map(sub => {
                          const isSelected = selectedSubjects.includes(sub)
                          const count = classSubjectCounts[sub] || 0
                          return (
                            <button
                              key={sub}
                              type="button"
                              onClick={() => handleSubjectToggle(sub)}
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                                isSelected
                                  ? 'bg-indigo-600 text-white shadow-xs ring-2 ring-indigo-500/20'
                                  : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 hover:border-indigo-300'
                              }`}
                            >
                              {isSelected ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5 text-slate-400" />}
                              <span>{sub}</span>
                              <span className={`px-1.5 py-0.2 rounded-md text-[10px] font-black ${
                                isSelected ? 'bg-indigo-800 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-500'
                              }`}>
                                {count} Qs
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* ── CARD 2: QUESTION BANK SELECTOR & PICKER ── */}
                <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 sm:p-7 shadow-xs space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-700">
                    <div className="flex items-center gap-2.5">
                      <span className="w-6 h-6 rounded-lg bg-teal-600 text-white text-xs font-black flex items-center justify-center">2</span>
                      <div>
                        <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">
                          Pick Curriculum Questions
                        </h3>
                        <p className="text-[11px] text-slate-400 font-medium">
                          Select questions individually, pick all from a subject, or use Random Pick to build exam in seconds.
                        </p>
                      </div>
                    </div>

                    {selectedClass && selectedSubjects.length > 0 && (
                      <div className="flex items-center gap-2 self-start sm:self-auto">
                        {/* View Mode Toggle: Cards vs Table */}
                        <div className="flex items-center bg-slate-100 dark:bg-slate-700 p-0.5 rounded-xl border border-slate-200 dark:border-slate-600">
                          <button
                            type="button"
                            onClick={() => setPickerViewMode('cards')}
                            className={`p-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer ${
                              pickerViewMode === 'cards'
                                ? 'bg-white dark:bg-slate-800 text-teal-600 shadow-2xs'
                                : 'text-slate-500 hover:text-slate-800'
                            }`}
                            title="Cards View (Visual with options & answer key)"
                          >
                            <LayoutGrid className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline text-[11px]">Cards</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setPickerViewMode('table')}
                            className={`p-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer ${
                              pickerViewMode === 'table'
                                ? 'bg-white dark:bg-slate-800 text-teal-600 shadow-2xs'
                                : 'text-slate-500 hover:text-slate-800'
                            }`}
                            title="Compact Table View"
                          >
                            <List className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline text-[11px]">Table</span>
                          </button>
                        </div>

                        {/* Add New Question on-the-fly button */}
                        <button
                          type="button"
                          onClick={() => {
                            setNewQSubject(selectedSubjects[0] || (availableClassSubjects[0] || 'Mathematics'))
                            setCreateQuestionModalOpen(true)
                          }}
                          className="px-3 py-1.5 bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 hover:bg-teal-100 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>+ New Question</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {!selectedClass ? (
                    <div className="p-10 text-center bg-slate-50 dark:bg-slate-900/40 rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 space-y-3">
                      <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto shadow-sm">
                        <BookOpen className="w-7 h-7" />
                      </div>
                      <div className="max-w-md mx-auto">
                        <h4 className="text-sm font-black text-slate-800 dark:text-slate-100">
                          Step 1: Select a Class Above
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                          Choose a class from the dropdown above to load its curriculum subjects and questions.
                        </p>
                      </div>
                    </div>
                  ) : selectedSubjects.length === 0 ? (
                    <div className="p-10 text-center bg-amber-50/50 dark:bg-amber-950/20 rounded-3xl border border-dashed border-amber-300 dark:border-amber-700/60 space-y-3">
                      <div className="w-14 h-14 rounded-2xl bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300 flex items-center justify-center mx-auto shadow-sm">
                        <Layers className="w-7 h-7" />
                      </div>
                      <div className="max-w-md mx-auto">
                        <h4 className="text-sm font-black text-slate-900 dark:text-slate-100">
                          Step 2: Select Subject(s) for {selectedClass}
                        </h4>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                          Click on one or more subjects above to view their verified questions in the bank.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <>
                      {/* Subject Tabs Bar */}
                      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-100 dark:border-slate-700/60 text-xs font-bold">
                        <button
                          type="button"
                          onClick={() => setPickerSubjectTab('All')}
                          className={`px-3.5 py-1.5 rounded-xl transition cursor-pointer flex items-center gap-1.5 shrink-0 ${
                            pickerSubjectTab === 'All'
                              ? 'bg-teal-600 text-white shadow-xs'
                              : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                          }`}
                        >
                          <span>All Selected ({selectedSubjects.length} Subs)</span>
                          <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                            pickerSubjectTab === 'All' ? 'bg-teal-800 text-white' : 'bg-slate-200 dark:bg-slate-600 text-slate-600 dark:text-slate-300'
                          }`}>
                            {classScopedQuestions.length}
                          </span>
                        </button>

                        {selectedSubjects.map(sub => {
                          const count = classSubjectCounts[sub] || 0
                          const isSelected = pickerSubjectTab === sub
                          return (
                            <button
                              key={sub}
                              type="button"
                              onClick={() => setPickerSubjectTab(sub)}
                              className={`px-3.5 py-1.5 rounded-xl transition cursor-pointer flex items-center gap-1.5 shrink-0 ${
                                isSelected
                                  ? 'bg-teal-600 text-white shadow-xs'
                                  : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                              }`}
                            >
                              <span>{sub}</span>
                              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                                isSelected ? 'bg-teal-800 text-white' : 'bg-slate-200 dark:bg-slate-600 text-slate-600 dark:text-slate-300'
                              }`}>
                                {count}
                              </span>
                            </button>
                          )
                        })}
                      </div>

                      {/* Filter Row: Search, Difficulty, Type, Scope toggle */}
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
                        {/* Search */}
                        <div className="sm:col-span-5 relative">
                          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                          <input
                            type="text"
                            placeholder="Search question text, topic, chapter..."
                            value={pickerSearch}
                            onChange={e => setPickerSearch(e.target.value)}
                            className="w-full pl-8.5 pr-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-900 font-bold outline-none text-slate-900 dark:text-white focus:border-teal-500"
                          />
                          {pickerSearch && (
                            <button
                              type="button"
                              onClick={() => setPickerSearch('')}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        {/* Difficulty */}
                        <div className="sm:col-span-3">
                          <select
                            value={pickerDifficulty}
                            onChange={e => setPickerDifficulty(e.target.value)}
                            className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-900 font-bold outline-none text-slate-800 dark:text-slate-200 focus:border-teal-500 cursor-pointer"
                          >
                            <option value="">All Difficulties</option>
                            <option value="Easy">Easy</option>
                            <option value="Medium">Medium</option>
                            <option value="Hard">Hard</option>
                          </select>
                        </div>

                        {/* Type */}
                        <div className="sm:col-span-2">
                          <select
                            value={pickerType}
                            onChange={e => setPickerType(e.target.value)}
                            className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-900 font-bold outline-none text-slate-800 dark:text-slate-200 focus:border-teal-500 cursor-pointer"
                          >
                            <option value="">All Formats</option>
                            <option value="MCQ">MCQ (Multiple Choice)</option>
                            <option value="T&F">True &amp; False</option>
                          </select>
                        </div>

                        {/* All Classes Scope Toggle */}
                        <div className="sm:col-span-2 flex items-center">
                          <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={pickerScopeAllClasses}
                              onChange={e => setPickerScopeAllClasses(e.target.checked)}
                              className="accent-teal-600 w-3.5 h-3.5 rounded"
                            />
                            <span>All Classes</span>
                          </label>
                        </div>
                      </div>

                      {/* Quick Actions Bar (Select All, Deselect All, Random Pick) */}
                      <div className="flex flex-wrap items-center justify-between gap-2.5 p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 text-xs">
                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            type="button"
                            onClick={() => handleSelectAllVisible(true)}
                            className="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold flex items-center gap-1.5 shadow-2xs transition cursor-pointer"
                          >
                            <CheckSquare className="w-3.5 h-3.5" />
                            <span>Select All Visible ({pickerFilteredQuestions.length})</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleSelectAllVisible(false)}
                            className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 font-bold flex items-center gap-1.5 transition cursor-pointer"
                          >
                            <Square className="w-3.5 h-3.5" />
                            <span>Deselect Visible</span>
                          </button>
                        </div>

                        {/* Random Pick Buttons */}
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1">
                            <Dices className="w-3.5 h-3.5 text-indigo-500" />
                            <span>Random Pick:</span>
                          </span>
                          {[5, 10, 15].map(n => (
                            <button
                              key={n}
                              type="button"
                              onClick={() => handleRandomPick(n)}
                              className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 font-black text-[11px] hover:bg-indigo-100 transition cursor-pointer"
                              title={`Randomly pick ${n} questions from matching pool`}
                            >
                              +{n} Qs
                            </button>
                          ))}
                        </div>
                      </div>

                  {/* Questions List (Cards or Table) */}
                  {pickerViewMode === 'cards' ? (
                    <div className="grid grid-cols-1 gap-3.5 max-h-[520px] overflow-y-auto pr-1">
                      {pickerFilteredQuestions.map(q => {
                        const isSelected = pickedQuestionIds.includes(q.id)
                        const options = getQuestionOptions(q)

                        return (
                          <div
                            key={q.id}
                            onClick={() => togglePickQuestion(q.id)}
                            className={`p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                              isSelected
                                ? 'border-teal-500 bg-teal-50/50 dark:bg-teal-950/25 ring-2 ring-teal-500/20 shadow-xs'
                                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 hover:border-slate-300'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-[10.5px] font-black px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                                  #{q.id}
                                </span>
                                <span className="text-[10.5px] font-black px-2.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                                  {q.subject}
                                </span>
                                <span className={`text-[10.5px] font-black px-2 py-0.5 rounded ${
                                  q.type === 'MCQ' ? 'bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300' : 'bg-amber-50 text-amber-700'
                                }`}>
                                  {q.type}
                                </span>
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                  q.difficulty === 'Easy' ? 'bg-emerald-50 text-emerald-700' :
                                  q.difficulty === 'Medium' ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-700'
                                }`}>
                                  {q.difficulty}
                                </span>
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-500">
                                  {q.marks || 1} M
                                </span>
                                {q.topic && (
                                  <span className="text-[10px] text-slate-400 font-medium">
                                    &bull; {q.topic}
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0" onClick={e => e.stopPropagation()}>
                                <button
                                  type="button"
                                  onClick={() => openPreview(q.id)}
                                  className="w-7 h-7 rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 flex items-center justify-center cursor-pointer"
                                  title="Full Question Preview"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => togglePickQuestion(q.id)}
                                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${
                                    isSelected
                                      ? 'bg-teal-600 text-white shadow-xs'
                                      : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-teal-50 hover:text-teal-700'
                                  }`}
                                >
                                  {isSelected ? (
                                    <>
                                      <Check className="w-3.5 h-3.5" />
                                      <span>Selected</span>
                                    </>
                                  ) : (
                                    <>
                                      <Plus className="w-3.5 h-3.5" />
                                      <span>Add to Test</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>

                            {/* Statement */}
                            <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white mt-2 leading-relaxed">
                              {q.questionText}
                            </p>

                            {/* Options Preview */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3 text-xs">
                              {options.map((opt, optIdx) => {
                                const letter = OPTION_LETTERS[optIdx] || String.fromCharCode(65 + optIdx)
                                const isCorrect = q.type === 'T&F'
                                  ? (q.answerKey?.toLowerCase() === opt.toLowerCase() || q.answer?.toLowerCase() === opt.toLowerCase())
                                  : (q.answerKey === letter || q.answer === opt)

                                return (
                                  <div
                                    key={optIdx}
                                    className={`px-3 py-1.5 rounded-xl border flex items-center justify-between gap-2 ${
                                      isCorrect
                                        ? 'border-emerald-500 bg-emerald-50 text-emerald-900 font-bold shadow-2xs dark:bg-emerald-950/40 dark:text-emerald-200'
                                        : 'border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300'
                                    }`}
                                  >
                                    <div className="flex items-center gap-2 truncate">
                                      <span className={`w-4 h-4 rounded-full text-[10px] font-black flex items-center justify-center shrink-0 ${
                                        isCorrect ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-600'
                                      }`}>
                                        {letter}
                                      </span>
                                      <span className="truncate">{opt}</span>
                                    </div>
                                    {isCorrect && (
                                      <span className="text-[9px] font-black px-1.5 py-0.2 rounded bg-emerald-600 text-white shrink-0">
                                        ✓ Correct
                                      </span>
                                    )}
                                  </div>
                                )
                              })}
                            </div>
                          </div>
                        )
                      })}
                      {pickerFilteredQuestions.length === 0 && (
                        <div className="p-8 text-center bg-slate-50 dark:bg-slate-900/50 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-2">
                          <p className="text-slate-400 font-bold text-xs">
                            No questions found matching your filters for {selectedClass}.
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setPickerSearch('')
                              setPickerDifficulty('')
                              setPickerType('')
                              setPickerSubjectTab('All')
                              setPickerScopeAllClasses(true)
                            }}
                            className="text-xs font-bold text-teal-600 hover:underline cursor-pointer"
                          >
                            Reset filters or search across all classes
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    /* Compact Table View */
                    <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700 text-xs font-semibold max-h-[500px]">
                      <table className="w-full text-center border-collapse">
                        <thead className="bg-slate-50 dark:bg-slate-900/80 font-black text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 sticky top-0 z-10">
                          <tr>
                            <th className="px-3 py-3 w-10">
                              <input
                                type="checkbox"
                                checked={
                                  pickerFilteredQuestions.length > 0 &&
                                  pickerFilteredQuestions.every(q => pickedQuestionIds.includes(q.id))
                                }
                                onChange={e => handleSelectAllVisible(e.target.checked)}
                                className="accent-teal-600 w-3.5 h-3.5 cursor-pointer"
                              />
                            </th>
                            <th className="px-3 py-3 w-14">ID</th>
                            <th className="px-3 py-3">Subject</th>
                            <th className="px-3 py-3">Type</th>
                            <th className="px-4 py-3 text-left">Question Statement</th>
                            <th className="px-3 py-3 text-left">Correct Answer</th>
                            <th className="px-3 py-3 w-28">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {pickerFilteredQuestions.map(q => {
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
                                <td className="px-3 py-3" onClick={e => e.stopPropagation()}>
                                  <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={() => togglePickQuestion(q.id)}
                                    className="accent-teal-600 w-3.5 h-3.5 cursor-pointer"
                                  />
                                </td>
                                <td className="px-3 py-3 text-slate-400 font-bold">#{q.id}</td>
                                <td className="px-3 py-3">
                                  <span className="px-2 py-0.5 rounded text-[10px] font-black bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                                    {q.subject}
                                  </span>
                                </td>
                                <td className="px-3 py-3">
                                  <span className={`px-2 py-0.5 rounded text-[10px] font-black ${
                                    q.type === 'MCQ' ? 'bg-teal-50 text-teal-700' : 'bg-amber-50 text-amber-700'
                                  }`}>
                                    {q.type}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-left font-bold text-slate-900 dark:text-white max-w-md truncate">
                                  {q.questionText}
                                </td>
                                <td className="px-3 py-3 text-left font-black text-emerald-700 dark:text-emerald-400">
                                  {q.answerKey ? `${q.answerKey}: ` : ''}{q.answer}
                                </td>
                                <td className="px-3 py-3" onClick={e => e.stopPropagation()}>
                                  <button
                                    type="button"
                                    onClick={() => togglePickQuestion(q.id)}
                                    className={`px-3 py-1 rounded-xl text-[11px] font-black transition cursor-pointer ${
                                      isSelected
                                        ? 'bg-teal-600 text-white'
                                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                                    }`}
                                  >
                                    {isSelected ? '✓ Picked' : '+ Pick'}
                                  </button>
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                    </>
                  )}
                </div>

                {/* ── CARD 3: SELECTED QUESTIONS TRAY / ORDER MANAGEMENT ── */}
                <div className="bg-white dark:bg-slate-800 border-2 border-teal-500/30 rounded-3xl p-6 sm:p-7 shadow-xs space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-700">
                    <div className="flex items-center gap-2.5">
                      <span className="w-6 h-6 rounded-lg bg-emerald-600 text-white text-xs font-black flex items-center justify-center">3</span>
                      <div>
                        <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                          <span>Selected Questions for Exam</span>
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-teal-600 text-white shadow-2xs">
                            {pickedQuestionIds.length} Question{pickedQuestionIds.length !== 1 ? 's' : ''} Chosen
                          </span>
                        </h3>
                        <p className="text-[11px] text-slate-400 font-medium">
                          Calculated Max Marks: <strong className="text-teal-600 font-bold">{calculatedMaxMarks} Marks</strong> &bull; Reorder questions using up/down controls.
                        </p>
                      </div>
                    </div>

                    {pickedQuestionIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          if (confirm('Remove all selected questions from this test?')) {
                            setPickedQuestionIds([])
                          }
                        }}
                        className="px-3 py-1.5 rounded-xl border border-rose-200 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-bold flex items-center gap-1 transition cursor-pointer self-start sm:self-auto"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Clear All ({pickedQuestionIds.length})</span>
                      </button>
                    )}
                  </div>

                  {pickedQuestionIds.length > 0 ? (
                    <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                      {pickedQuestionIds.map((qId, index) => {
                        const q = availableQuestions.find(item => item.id === qId)
                        if (!q) return null

                        return (
                          <div
                            key={qId}
                            className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="w-6 h-6 rounded-lg bg-teal-600 text-white text-[11px] font-black flex items-center justify-center shrink-0 shadow-2xs">
                                {index + 1}
                              </span>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="px-2 py-0.2 rounded text-[10px] font-black bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                                    {q.subject}
                                  </span>
                                  <span className="text-[10px] text-slate-400 font-bold">
                                    {q.type} &bull; {q.difficulty} &bull; {q.marks || 1} M
                                  </span>
                                  <span className="text-[10px] font-black text-emerald-600">
                                    Key: {q.answerKey}
                                  </span>
                                </div>
                                <p className="font-bold text-slate-800 dark:text-slate-100 truncate mt-0.5 max-w-xl">
                                  {q.questionText}
                                </p>
                              </div>
                            </div>

                            {/* Reorder and Remove Actions */}
                            <div className="flex items-center gap-1 shrink-0">
                              {/* Move Up */}
                              <button
                                type="button"
                                disabled={index === 0}
                                onClick={() => handleMoveQuestion(index, 'up')}
                                className="w-7 h-7 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 disabled:opacity-30 flex items-center justify-center cursor-pointer"
                                title="Move Question Up"
                              >
                                <ChevronUp className="w-3.5 h-3.5" />
                              </button>

                              {/* Move Down */}
                              <button
                                type="button"
                                disabled={index === pickedQuestionIds.length - 1}
                                onClick={() => handleMoveQuestion(index, 'down')}
                                className="w-7 h-7 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 disabled:opacity-30 flex items-center justify-center cursor-pointer"
                                title="Move Question Down"
                              >
                                <ChevronDown className="w-3.5 h-3.5" />
                              </button>

                              {/* Preview */}
                              <button
                                type="button"
                                onClick={() => openPreview(q.id)}
                                className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-600 hover:bg-blue-100 flex items-center justify-center cursor-pointer"
                                title="Preview question"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>

                              {/* Remove */}
                              <button
                                type="button"
                                onClick={() => togglePickQuestion(q.id)}
                                className="w-7 h-7 rounded-lg bg-rose-50 dark:bg-rose-950 text-rose-500 hover:bg-rose-100 flex items-center justify-center cursor-pointer"
                                title="Remove from exam"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <div className="p-8 text-center bg-slate-50 dark:bg-slate-900/40 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-teal-50 dark:bg-teal-950 text-teal-600 flex items-center justify-center mx-auto">
                        <BookOpen className="w-6 h-6" />
                      </div>
                      <div>
                        <h4 className="text-sm font-black text-slate-800 dark:text-slate-100">
                          No Questions Selected Yet
                        </h4>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Click &ldquo;+ Add to Test&rdquo; on any question card above, or use &ldquo;🎲 Random Pick 5&rdquo; to quickly generate an exam.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Step 1 Footer Actions */}
                  <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-700">
                    <button
                      type="button"
                      onClick={() => setView('list')}
                      className="px-5 py-2.5 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 rounded-xl font-bold hover:bg-slate-50 dark:hover:bg-slate-800 text-xs cursor-pointer"
                    >
                      Cancel
                    </button>

                    <button
                      type="button"
                      onClick={handleNextStep}
                      disabled={pickedQuestionIds.length === 0}
                      className={`px-8 py-2.5 rounded-xl font-black text-xs shadow-md flex items-center gap-2 cursor-pointer transition-all ${
                        pickedQuestionIds.length > 0
                          ? 'bg-teal-600 hover:bg-teal-700 text-white'
                          : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <span>Proceed to Step 2: Scoring &amp; Schedule ({pickedQuestionIds.length} Qs)</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

              </div>
            ) : (
              /* ── STEP 2: MARKS, SCORING SCHEME, ANTI-CHEATING & RESULT SCHEDULE ── */
              <div className="space-y-6 text-xs font-semibold text-slate-700 dark:text-slate-200">
                
                {/* Single Attempt Banner */}
                <div className="bg-gradient-to-r from-teal-50 via-emerald-50 to-teal-50 dark:from-teal-950/40 dark:via-emerald-950/40 dark:to-teal-950/40 border border-teal-200 dark:border-teal-800 rounded-3xl p-5 flex items-center gap-4 shadow-xs">
                  <div className="w-11 h-11 rounded-2xl bg-teal-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                    <CheckCircle className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-teal-950 dark:text-teal-200 flex items-center gap-2">
                      <span>Strictly Single-Attempt Policy Enforced</span>
                      <span className="bg-teal-200/60 dark:bg-teal-800 text-teal-900 dark:text-teal-100 text-[10px] font-black px-2 py-0.5 rounded-full">
                        Automated CBT Lockdown
                      </span>
                    </h4>
                    <p className="text-slate-600 dark:text-slate-400 text-xs mt-0.5 leading-relaxed">
                      Each candidate receives strictly 1 attempt with real-time progress saving and automatic submission when the exam timer expires.
                    </p>
                  </div>
                </div>

                {/* Scoring & Marks Configuration */}
                <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 sm:p-7 shadow-xs space-y-5">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700">
                    <div className="flex items-center gap-2.5">
                      <span className="w-6 h-6 rounded-lg bg-teal-600 text-white text-xs font-black flex items-center justify-center">1</span>
                      <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                        <Award className="w-4 h-4 text-teal-600" />
                        <span>Scoring &amp; Passing Criteria</span>
                      </h3>
                    </div>

                    {/* Scoring Mode Toggle */}
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold text-slate-400">Scoring Mode:</span>
                      <div className="flex items-center bg-slate-100 dark:bg-slate-700 p-0.5 rounded-xl border border-slate-200 dark:border-slate-600">
                        <button
                          type="button"
                          onClick={() => setScoringMode('uniform')}
                          className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                            scoringMode === 'uniform'
                              ? 'bg-white dark:bg-slate-800 text-teal-600 shadow-2xs'
                              : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          Uniform Marks
                        </button>
                        <button
                          type="button"
                          onClick={() => setScoringMode('native')}
                          className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                            scoringMode === 'native'
                              ? 'bg-white dark:bg-slate-800 text-teal-600 shadow-2xs'
                              : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          Use Bank Marks
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                    <div className="space-y-1">
                      <label className="text-slate-500 font-bold block">Total Selected Questions</label>
                      <input
                        type="number"
                        value={pickedQuestionIds.length}
                        readOnly
                        className="w-full px-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl font-black bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-slate-500 font-bold block">
                        {scoringMode === 'uniform' ? 'Mark Per Correct Answer *' : 'Marks Calculation'}
                      </label>
                      {scoringMode === 'uniform' ? (
                        <input
                          type="number"
                          min="1"
                          max="50"
                          value={markPerAns}
                          onChange={e => setMarkPerAns(Math.max(1, parseInt(e.target.value) || 1))}
                          className="w-full px-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl font-black outline-none bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:border-teal-500"
                          required
                        />
                      ) : (
                        <div className="w-full px-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl font-bold bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 text-xs">
                          Sum of individual question marks
                        </div>
                      )}
                    </div>

                    <div className="space-y-1">
                      <label className="text-slate-500 font-bold block">Maximum Marks (Total Score)</label>
                      <div className="w-full px-4 py-2.5 border border-teal-200 dark:border-teal-800 rounded-xl font-black bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 text-sm flex items-center justify-between">
                        <span>{calculatedMaxMarks} Marks</span>
                        <span className="text-[10px] font-bold bg-teal-200/60 dark:bg-teal-800 px-2 py-0.5 rounded">Auto Calculated</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-2">
                    {/* Negative Marking */}
                    <div className="space-y-1">
                      <label className="text-slate-500 font-bold block">Negative Marking (Per Incorrect)</label>
                      <select
                        value={negMark}
                        onChange={e => setNegMark(e.target.value)}
                        className="w-full px-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl font-bold bg-white dark:bg-slate-900 outline-none text-slate-800 dark:text-slate-100 focus:border-teal-500 cursor-pointer"
                      >
                        <option value="No Negative Mark">No Negative Mark (0)</option>
                        <option value="0.25">-0.25 (1/4 mark deduction)</option>
                        <option value="0.33">-0.33 (1/3 mark deduction)</option>
                        <option value="0.50">-0.50 (1/2 mark deduction)</option>
                        <option value="1.00">-1.00 (Full mark deduction)</option>
                      </select>
                    </div>

                    {/* Passing Marks */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="text-slate-500 font-bold block">Passing Marks Criteria *</label>
                        <div className="flex items-center gap-1">
                          {[33, 40, 50].map(pct => (
                            <button
                              key={pct}
                              type="button"
                              onClick={() => setPassMarks(Math.max(1, Math.round(calculatedMaxMarks * (pct / 100))))}
                              className="text-[10px] font-bold text-teal-600 hover:underline cursor-pointer"
                            >
                              {pct}%
                            </button>
                          ))}
                        </div>
                      </div>
                      <input
                        type="number"
                        min="1"
                        max={calculatedMaxMarks}
                        value={passMarks}
                        onChange={e => setPassMarks(parseInt(e.target.value) || 1)}
                        className="w-full px-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl font-black bg-white dark:bg-slate-900 outline-none text-slate-800 dark:text-slate-100 focus:border-teal-500"
                        required
                      />
                    </div>

                    {/* Duration in Minutes */}
                    <div className="space-y-1">
                      <label className="text-slate-500 font-bold block">Exam Duration</label>
                      <select
                        value={maxTestTime}
                        onChange={e => setMaxTestTime(e.target.value)}
                        className="w-full px-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl font-bold bg-white dark:bg-slate-900 outline-none text-slate-800 dark:text-slate-100 focus:border-teal-500 cursor-pointer"
                      >
                        <option value="15">15 Minutes (Quick Test)</option>
                        <option value="30">30 Minutes (Standard Quiz)</option>
                        <option value="45">45 Minutes (Periodic Test)</option>
                        <option value="60">60 Minutes (1 Hour Mid-Term)</option>
                        <option value="90">90 Minutes (1.5 Hours)</option>
                        <option value="120">120 Minutes (2 Hours Term-End)</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Anti-Cheating & Security Options */}
                <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 sm:p-7 shadow-xs space-y-4">
                  <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-700">
                    <span className="w-6 h-6 rounded-lg bg-indigo-600 text-white text-xs font-black flex items-center justify-center">2</span>
                    <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                      <Shuffle className="w-4 h-4 text-indigo-600" />
                      <span>Anti-Cheating &amp; Randomization Policies</span>
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 flex items-start gap-3 cursor-pointer hover:border-indigo-400 transition">
                      <input
                        type="checkbox"
                        checked={randomizePerUser}
                        onChange={e => setRandomizePerUser(e.target.checked)}
                        className="accent-indigo-600 w-4 h-4 mt-0.5 rounded cursor-pointer"
                      />
                      <div>
                        <span className="font-black text-slate-800 dark:text-slate-100 block text-xs">
                          Randomize Question Order per Student
                        </span>
                        <span className="text-[11px] text-slate-400 mt-0.5 block leading-relaxed">
                          Shuffles question sequence so no two adjacent candidates see the same question numbering.
                        </span>
                      </div>
                    </label>

                    <label className="p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 flex items-start gap-3 cursor-pointer hover:border-indigo-400 transition">
                      <input
                        type="checkbox"
                        checked={randomizeOptions}
                        onChange={e => setRandomizeOptions(e.target.checked)}
                        className="accent-indigo-600 w-4 h-4 mt-0.5 rounded cursor-pointer"
                      />
                      <div>
                        <span className="font-black text-slate-800 dark:text-slate-100 block text-xs">
                          Randomize Option Order per Question
                        </span>
                        <span className="text-[11px] text-slate-400 mt-0.5 block leading-relaxed">
                          Shuffles choices (A, B, C, D) dynamically to prevent direct optical copying between students.
                        </span>
                      </div>
                    </label>
                  </div>
                </div>

                {/* Exam Window & Result Declaration Schedule */}
                <div className="bg-white dark:bg-slate-800 border-2 border-amber-300 dark:border-amber-700/60 rounded-3xl p-6 sm:p-7 shadow-xs space-y-5 bg-amber-50/20 dark:bg-amber-950/10">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-amber-200 dark:border-amber-800/50">
                    <div className="flex items-center gap-2.5">
                      <span className="w-6 h-6 rounded-lg bg-amber-600 text-white text-xs font-black flex items-center justify-center">3</span>
                      <h3 className="text-sm font-black text-amber-900 dark:text-amber-200 uppercase tracking-wider flex items-center gap-2">
                        <Clock className="w-4 h-4 text-amber-600" />
                        <span>Exam Window &amp; Result Declaration Schedule</span>
                      </h3>
                    </div>

                    {/* Result presets */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10.5px] font-bold text-amber-800 dark:text-amber-300">Preset:</span>
                      <button
                        type="button"
                        onClick={() => handleResultPreset('immediate')}
                        className={`px-2.5 py-1 rounded-lg text-[10.5px] font-black border transition cursor-pointer ${
                          resultTime === 'Immediate'
                            ? 'bg-amber-600 text-white border-amber-600 shadow-2xs'
                            : 'bg-white dark:bg-slate-800 text-amber-900 border-amber-300 hover:bg-amber-50'
                        }`}
                      >
                        Immediate
                      </button>
                      <button
                        type="button"
                        onClick={() => handleResultPreset('sameday')}
                        className={`px-2.5 py-1 rounded-lg text-[10.5px] font-black border transition cursor-pointer ${
                          resultTime === '17:00'
                            ? 'bg-amber-600 text-white border-amber-600 shadow-2xs'
                            : 'bg-white dark:bg-slate-800 text-amber-900 border-amber-300 hover:bg-amber-50'
                        }`}
                      >
                        Same Day 5PM
                      </button>
                      <button
                        type="button"
                        onClick={() => handleResultPreset('nextday')}
                        className={`px-2.5 py-1 rounded-lg text-[10.5px] font-black border transition cursor-pointer ${
                          resultTime === '10:00'
                            ? 'bg-amber-600 text-white border-amber-600 shadow-2xs'
                            : 'bg-white dark:bg-slate-800 text-amber-900 border-amber-300 hover:bg-amber-50'
                        }`}
                      >
                        Next Day 10AM
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    {/* Exam Date & Time */}
                    <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-3">
                      <span className="text-xs font-black text-slate-800 dark:text-slate-100 flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-teal-600" />
                        <span>Exam Start Schedule</span>
                      </span>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[10.5px] font-bold text-slate-500 block">Exam Date *</label>
                          <input
                            type="date"
                            value={examDate}
                            onChange={e => setExamDate(e.target.value)}
                            className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl font-bold bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs outline-none focus:border-teal-500"
                            required
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10.5px] font-bold text-slate-500 block">Start Time *</label>
                          <input
                            type="time"
                            value={examTime}
                            onChange={e => setExamTime(e.target.value)}
                            className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl font-bold bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs outline-none focus:border-teal-500"
                            required
                          />
                        </div>
                      </div>
                    </div>

                    {/* Result Date & Time */}
                    <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-800 space-y-3">
                      <span className="text-xs font-black text-amber-900 dark:text-amber-200 flex items-center gap-2">
                        <Clock className="w-4 h-4 text-amber-600" />
                        <span>Result Declaration Schedule</span>
                      </span>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[10.5px] font-bold text-amber-800 dark:text-amber-300 block">Result Date *</label>
                          <input
                            type="date"
                            value={resultDate}
                            onChange={e => setResultDate(e.target.value)}
                            className="w-full px-3 py-2 border border-amber-300 dark:border-amber-700 rounded-xl font-bold bg-amber-50/50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs outline-none focus:border-amber-500"
                            required
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10.5px] font-bold text-amber-800 dark:text-amber-300 block">Result Time *</label>
                          <input
                            type={resultTime === 'Immediate' ? 'text' : 'time'}
                            value={resultTime}
                            onChange={e => setResultTime(e.target.value)}
                            className="w-full px-3 py-2 border border-amber-300 dark:border-amber-700 rounded-xl font-bold bg-amber-50/50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs outline-none focus:border-amber-500"
                            placeholder="e.g. 17:00 or Immediate"
                            required
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Candidate Instructions */}
                <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 sm:p-7 shadow-xs space-y-3">
                  <div className="flex items-center gap-2.5 pb-2 border-b border-slate-100 dark:border-slate-700">
                    <span className="w-6 h-6 rounded-lg bg-teal-600 text-white text-xs font-black flex items-center justify-center">4</span>
                    <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                      <FileText className="w-4 h-4 text-teal-600" />
                      <span>Candidate Examination Guidelines &amp; Instructions</span>
                    </h3>
                  </div>

                  <textarea
                    rows={4}
                    value={instructions}
                    onChange={e => setInstructions(e.target.value)}
                    className="w-full px-4 py-3 border border-slate-200 dark:border-slate-700 rounded-2xl font-semibold outline-none bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 focus:bg-white focus:border-teal-500 resize-none text-xs leading-relaxed"
                    placeholder="Enter instructions displayed to students before commencing exam..."
                  />
                </div>

                {/* Actions */}
                <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="px-6 py-2.5 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 rounded-xl font-bold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer flex items-center gap-2 text-xs"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back to Questions Selection</span>
                  </button>

                  <button
                    type="submit"
                    className="px-8 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-black text-xs shadow-lg flex items-center gap-2 cursor-pointer transition-all active:scale-[0.99]"
                  >
                    <CheckCircle className="w-4 h-4" />
                    <span>{editingQuizId ? 'Update Exam & Schedule' : 'Deploy Exam & Publish Link'} ({pickedQuestionIds.length} Qs)</span>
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
                          handleSelectAllModalVisible(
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
                  {getQuestionOptions(currentPreviewQuestion).map((optVal, optIdx) => {
                    const letter = OPTION_LETTERS[optIdx] || String.fromCharCode(65 + optIdx)
                    const isCorrect = currentPreviewQuestion.type === 'T&F'
                      ? (currentPreviewQuestion.answerKey?.toLowerCase() === optVal.toLowerCase() || currentPreviewQuestion.answer?.toLowerCase() === optVal.toLowerCase())
                      : (currentPreviewQuestion.answerKey === letter || currentPreviewQuestion.answer === optVal)
                    return (
                      <div
                        key={optIdx}
                        className={`flex items-center gap-3 p-3 rounded-xl border ${
                          isCorrect
                            ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30'
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900'
                        }`}
                      >
                        <span className={`w-6 h-6 rounded-full flex items-center justify-center font-black text-xs shrink-0 ${
                          isCorrect ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-700'
                        }`}>
                          {letter}
                        </span>
                        <span className="font-bold text-slate-800 dark:text-slate-200">{optVal}</span>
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
                  {detailModalQuiz.className} &bull; Subjects: {detailModalQuiz.subjects?.join(', ')}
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

            <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-700">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const q = detailModalQuiz
                    setDetailModalQuiz(null)
                    handleOpenResults(q)
                  }}
                  className="px-3.5 py-2 bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 hover:bg-purple-100 dark:hover:bg-purple-900 border border-purple-200 dark:border-purple-800 rounded-xl font-bold cursor-pointer text-xs flex items-center gap-1.5 transition"
                >
                  <BarChart2 className="w-3.5 h-3.5" /> View Results &amp; Attempts ({getAttemptsForQuiz(detailModalQuiz.id).length})
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(detailModalQuiz.id)}
                  className="px-3.5 py-2 bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900 border border-rose-200 dark:border-rose-800 rounded-xl font-bold cursor-pointer text-xs flex items-center gap-1.5 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete Exam
                </button>
                <button
                  type="button"
                  onClick={() => handleEditQuiz(detailModalQuiz)}
                  className="px-3.5 py-2 bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 hover:bg-sky-100 dark:hover:bg-sky-900 border border-sky-200 dark:border-sky-800 rounded-xl font-bold cursor-pointer text-xs flex items-center gap-1.5 transition"
                >
                  <Pencil className="w-3.5 h-3.5" /> Edit Exam
                </button>
              </div>
              <button
                type="button"
                onClick={() => setDetailModalQuiz(null)}
                className="px-6 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-bold cursor-pointer text-xs transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── EXAMINATION RESULTS & ATTEMPTED STUDENTS MODAL ── */}
      {resultsModalQuiz && (
        <ExamResultsModal
          quiz={resultsModalQuiz}
          onClose={() => {
            setResultsModalQuiz(null)
            try {
              const savedAttemptsRaw = localStorage.getItem('school_student_attempts')
              if (savedAttemptsRaw) {
                setStudentAttempts(JSON.parse(savedAttemptsRaw))
              }
            } catch (e) {}
          }}
          schoolSlug={schoolSlug}
          availableQuestions={availableQuestions}
        />
      )}

    </div>
  )
}
