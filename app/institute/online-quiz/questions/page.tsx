'use client'

import React, { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Search, Filter, Plus, Pencil, Trash2, X, Download, Upload, CheckCircle2,
  Image as ImageIcon, Check, Eye, HelpCircle, ArrowRight, BookOpen, Layers,
  Sparkles, CheckSquare, Square, AlertCircle, Award, FileText, ChevronRight
} from 'lucide-react'
import { toast } from 'sonner'
import {
  CLASS_SUBJECTS_MAP,
  ALL_CLASSES,
  getSubjectsForClass
} from '@/lib/curriculum'

export interface QuestionRecord {
  id: number
  className: string
  section: string
  subject: string
  book?: string
  topic?: string
  type: 'MCQ' | 'T&F'
  difficulty: 'Easy' | 'Medium' | 'Hard'
  marks: number
  questionText: string
  questionImage?: string
  option1: string
  option2: string
  option3?: string
  option4?: string
  answer: string
  answerKey: 'A' | 'B' | 'C' | 'D' | 'True' | 'False'
  explanation?: string
  createdAt: string
}

export const INITIAL_CURRICULUM_QUESTIONS: QuestionRecord[] = [
  {
    id: 101,
    className: 'Class X',
    section: 'Section A',
    subject: 'Mathematics',
    book: 'NCERT Exemplar',
    topic: 'Quadratic Equations',
    type: 'MCQ',
    difficulty: 'Medium',
    marks: 2,
    questionText: 'If a quadratic equation has two equal real roots, what is the value of the discriminant (D = b² - 4ac)?',
    option1: 'Equal to 0 (D = 0)',
    option2: 'Greater than 0 (D > 0)',
    option3: 'Less than 0 (D < 0)',
    option4: 'Equal to 1 (D = 1)',
    answer: 'Equal to 0 (D = 0)',
    answerKey: 'A',
    explanation: 'A quadratic equation ax² + bx + c = 0 has real and equal roots if and only if its discriminant D = b² - 4ac = 0.',
    createdAt: '25/11/2026\n10:30 AM'
  },
  {
    id: 102,
    className: 'Class X',
    section: 'Section A',
    subject: 'Science',
    book: 'Science Explorer',
    topic: 'Control and Coordination',
    type: 'MCQ',
    difficulty: 'Easy',
    marks: 1,
    questionText: 'Which endocrine hormone is responsible for regulating blood glucose levels in humans?',
    option1: 'Insulin',
    option2: 'Thyroxine',
    option3: 'Adrenaline',
    option4: 'Growth Hormone',
    answer: 'Insulin',
    answerKey: 'A',
    explanation: 'Insulin is secreted by the beta cells of the islets of Langerhans in the pancreas and regulates blood sugar concentration.',
    createdAt: '25/11/2026\n11:15 AM'
  },
  {
    id: 103,
    className: 'Class VIII',
    section: 'Section A',
    subject: 'Mathematics',
    book: 'Golden Mathematics',
    topic: 'Squares and Square Roots',
    type: 'MCQ',
    difficulty: 'Easy',
    marks: 1,
    questionText: 'What is the square root of 576?',
    option1: '22',
    option2: '24',
    option3: '26',
    option4: '28',
    answer: '24',
    answerKey: 'B',
    explanation: '24 × 24 = 576. Hence, √576 = 24.',
    createdAt: '25/11/2026\n02:00 PM'
  },
  {
    id: 104,
    className: 'Class X',
    section: 'Section B',
    subject: 'English',
    book: 'First Flight',
    topic: 'Vocabulary & Antonyms',
    type: 'MCQ',
    difficulty: 'Medium',
    marks: 1,
    questionText: 'Select the exact antonym of the word "BENEVOLENT":',
    option1: 'Malevolent',
    option2: 'Magnanimous',
    option3: 'Charitable',
    option4: 'Philanthropic',
    answer: 'Malevolent',
    answerKey: 'A',
    explanation: 'Benevolent means well-meaning and kindly. Its direct antonym is Malevolent, which means wishing to do evil.',
    createdAt: '26/11/2026\n09:40 AM'
  },
  {
    id: 105,
    className: 'Class VIII',
    section: 'Section A',
    subject: 'Science',
    book: 'Science Explorer',
    topic: 'Sound Waves',
    type: 'T&F',
    difficulty: 'Easy',
    marks: 1,
    questionText: 'Sound waves can propagate through a complete vacuum.',
    option1: 'True',
    option2: 'False',
    answer: 'False',
    answerKey: 'False',
    explanation: 'Sound is a mechanical wave that requires a material medium (solid, liquid, or gas) to propagate. It cannot travel through a vacuum.',
    createdAt: '26/11/2026\n10:10 AM'
  },
  {
    id: 106,
    className: 'Class X',
    section: 'Section A',
    subject: 'Social Science',
    book: 'India and Contemporary World',
    topic: 'Nationalism in India',
    type: 'MCQ',
    difficulty: 'Medium',
    marks: 2,
    questionText: 'In which year was the Indian National Congress (INC) founded in Bombay by A.O. Hume?',
    option1: '1885',
    option2: '1905',
    option3: '1919',
    option4: '1942',
    answer: '1885',
    answerKey: 'A',
    explanation: 'The Indian National Congress was founded on 28 December 1885 at Gokuldas Tejpal Sanskrit College in Bombay with 72 delegates.',
    createdAt: '26/11/2026\n01:30 PM'
  },
  {
    id: 107,
    className: 'Class VIII',
    section: 'Section B',
    subject: 'Computer Science',
    book: 'Cyber Quest',
    topic: 'Networking & Web',
    type: 'MCQ',
    difficulty: 'Easy',
    marks: 1,
    questionText: 'Which internet protocol is used to securely encrypt and transfer web data between client and server?',
    option1: 'HTTPS',
    option2: 'HTTP',
    option3: 'FTP',
    option4: 'SMTP',
    answer: 'HTTPS',
    answerKey: 'A',
    explanation: 'HTTPS (Hypertext Transfer Protocol Secure) encrypts communication using SSL/TLS protocols to protect data integrity and confidentiality.',
    createdAt: '27/11/2026\n09:00 AM'
  },
  {
    id: 108,
    className: 'Class VIII',
    section: 'Section A',
    subject: 'Hindi',
    book: 'Bal Bharati',
    topic: 'शब्द संपदा',
    type: 'MCQ',
    difficulty: 'Easy',
    marks: 1,
    questionText: '\'जो सब कुछ जानता हो\' - इस वाक्यांश के लिए उपयुक्त एक शब्द चुनिए:',
    option1: 'सर्वज्ञ',
    option2: 'अल्पज्ञ',
    option3: 'सर्वव्यापी',
    option4: 'विद्वान',
    answer: 'सर्वज्ञ',
    answerKey: 'A',
    explanation: 'जो सब कुछ जानता हो उसे \'सर्वज्ञ\' कहा जाता है। अल्प जानने वाले को \'अल्पज्ञ\' कहते हैं।',
    createdAt: '27/11/2026\n10:45 AM'
  },
  {
    id: 109,
    className: 'Class V',
    section: 'Section A',
    subject: 'Science',
    book: 'Nature & Life',
    topic: 'Plant Nutrition',
    type: 'T&F',
    difficulty: 'Easy',
    marks: 1,
    questionText: 'Green plants use chlorophyll and sunlight to convert carbon dioxide and water into glucose during photosynthesis.',
    option1: 'True',
    option2: 'False',
    answer: 'True',
    answerKey: 'True',
    explanation: 'Photosynthesis is the process used by plants to synthesize nutrients from CO2 and H2O using light energy absorbed by chlorophyll.',
    createdAt: '27/11/2026\n11:20 AM'
  },
  {
    id: 110,
    className: 'Class X',
    section: 'Section A',
    subject: 'Mathematics',
    book: 'NCERT Exemplar',
    topic: 'Trigonometry',
    type: 'MCQ',
    difficulty: 'Hard',
    marks: 2,
    questionText: 'What is the value of (sin² 30° + cos² 30°)?',
    option1: '1',
    option2: '0',
    option3: '1/2',
    option4: '√3/2',
    answer: '1',
    answerKey: 'A',
    explanation: 'According to the fundamental Pythagorean trigonometric identity, sin² θ + cos² θ = 1 for any angle θ.',
    createdAt: '27/11/2026\n12:15 PM'
  }
]

export default function QuestionsPage() {
  const router = useRouter()
  const [view, setView] = useState<'list' | 'add'>('list')
  const [questions, setQuestions] = useState<QuestionRecord[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [filterOpen, setFilterOpen] = useState(false)
  const [selectedIds, setSelectedIds] = useState<number[]>([])

  // Preview Modal State
  const [previewQuestion, setPreviewQuestion] = useState<QuestionRecord | null>(null)

  // Edit Modal State
  const [editingQuestion, setEditingQuestion] = useState<QuestionRecord | null>(null)

  // Filter Form State
  const [filterType, setFilterType] = useState('')
  const [filterClass, setFilterClass] = useState('')
  const [filterSubject, setFilterSubject] = useState('')
  const [filterDifficulty, setFilterDifficulty] = useState('')

  // Form State (for Add & Edit)
  const [formClass, setFormClass] = useState('Class X')
  const [formSection, setFormSection] = useState('Section A')
  const [formSubject, setFormSubject] = useState('Mathematics')
  const [formTopic, setFormTopic] = useState('')
  const [formBook, setFormBook] = useState('')
  const [formType, setFormType] = useState<'MCQ' | 'T&F'>('MCQ')
  const [formDifficulty, setFormDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Medium')
  const [formMarks, setFormMarks] = useState<number>(2)
  const [formQuestionText, setFormQuestionText] = useState('')
  const [formOption1, setFormOption1] = useState('')
  const [formOption2, setFormOption2] = useState('')
  const [formOption3, setFormOption3] = useState('')
  const [formOption4, setFormOption4] = useState('')
  const [formAnswerKey, setFormAnswerKey] = useState<'A' | 'B' | 'C' | 'D' | 'True' | 'False'>('A')
  const [formExplanation, setFormExplanation] = useState('')

  // Dynamically derive subjects based on chosen class
  const availableFormSubjects = useMemo(() => {
    return getSubjectsForClass(formClass)
  }, [formClass])

  const handleFormClassChange = (newClass: string) => {
    setFormClass(newClass)
    const subList = getSubjectsForClass(newClass)
    if (subList.length > 0 && !subList.includes(formSubject)) {
      setFormSubject(subList[0])
    }
  }

  const availableFilterSubjects = useMemo(() => {
    if (!filterClass) {
      return ['Mathematics', 'Science', 'English', 'Social Science', 'Hindi', 'Computer Science']
    }
    return getSubjectsForClass(filterClass)
  }, [filterClass])

  // Load questions on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('school_questions')
      if (saved) {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed) && parsed.length > 0) {
          setQuestions(parsed)
          return
        }
      }
      setQuestions(INITIAL_CURRICULUM_QUESTIONS)
      localStorage.setItem('school_questions', JSON.stringify(INITIAL_CURRICULUM_QUESTIONS))
    } catch (e) {
      setQuestions(INITIAL_CURRICULUM_QUESTIONS)
    }
  }, [])

  // Save changes to localStorage
  const persistQuestions = (newList: QuestionRecord[]) => {
    setQuestions(newList)
    try {
      localStorage.setItem('school_questions', JSON.stringify(newList))
    } catch (e) {
      console.error(e)
    }
  }

  // Delete Question
  const handleDelete = (id: number) => {
    if (confirm('Are you sure you want to delete this question?')) {
      const updated = questions.filter(q => q.id !== id)
      persistQuestions(updated)
      setSelectedIds(prev => prev.filter(item => item !== id))
      toast.success('Question deleted successfully!')
    }
  }

  // Bulk Delete
  const handleBulkDelete = () => {
    if (selectedIds.length === 0) return
    if (confirm(`Delete ${selectedIds.length} selected questions?`)) {
      const updated = questions.filter(q => !selectedIds.includes(q.id))
      persistQuestions(updated)
      setSelectedIds([])
      toast.success(`${selectedIds.length} questions deleted successfully!`)
    }
  }

  // Open Edit Modal
  const handleOpenEdit = (q: QuestionRecord) => {
    setEditingQuestion(q)
    setFormClass(q.className)
    setFormSection(q.section)
    setFormSubject(q.subject)
    setFormTopic(q.topic || '')
    setFormBook(q.book || '')
    setFormType(q.type)
    setFormDifficulty(q.difficulty || 'Medium')
    setFormMarks(q.marks || 1)
    setFormQuestionText(q.questionText)
    setFormOption1(q.option1 || '')
    setFormOption2(q.option2 || '')
    setFormOption3(q.option3 || '')
    setFormOption4(q.option4 || '')
    setFormAnswerKey(q.answerKey || (q.type === 'T&F' ? 'True' : 'A'))
    setFormExplanation(q.explanation || '')
  }

  // Submit Add or Edit Form
  const handleSaveQuestion = (e: React.FormEvent, addAnother = false) => {
    e.preventDefault()
    if (!formQuestionText.trim()) {
      toast.error('Please enter the question text.')
      return
    }

    let resolvedAnswer = ''
    if (formType === 'T&F') {
      resolvedAnswer = formAnswerKey === 'True' ? 'True' : 'False'
    } else {
      if (!formOption1.trim() || !formOption2.trim()) {
        toast.error('Option 1 and Option 2 are required for MCQ questions.')
        return
      }
      if (formAnswerKey === 'A') resolvedAnswer = formOption1
      else if (formAnswerKey === 'B') resolvedAnswer = formOption2
      else if (formAnswerKey === 'C') resolvedAnswer = formOption3 || formOption1
      else if (formAnswerKey === 'D') resolvedAnswer = formOption4 || formOption1
      else resolvedAnswer = formOption1
    }

    if (editingQuestion) {
      // Update existing
      const updated = questions.map(q => {
        if (q.id === editingQuestion.id) {
          return {
            ...q,
            className: formClass,
            section: formSection,
            subject: formSubject,
            topic: formTopic,
            book: formBook,
            type: formType,
            difficulty: formDifficulty,
            marks: formMarks,
            questionText: formQuestionText,
            option1: formType === 'MCQ' ? formOption1 : 'True',
            option2: formType === 'MCQ' ? formOption2 : 'False',
            option3: formType === 'MCQ' ? formOption3 : undefined,
            option4: formType === 'MCQ' ? formOption4 : undefined,
            answer: resolvedAnswer,
            answerKey: formAnswerKey,
            explanation: formExplanation
          }
        }
        return q
      })
      persistQuestions(updated)
      setEditingQuestion(null)
      toast.success('Question updated successfully!')
    } else {
      // Create new
      const newQuestion: QuestionRecord = {
        id: Date.now(),
        className: formClass,
        section: formSection,
        subject: formSubject,
        topic: formTopic,
        book: formBook,
        type: formType,
        difficulty: formDifficulty,
        marks: formMarks,
        questionText: formQuestionText,
        option1: formType === 'MCQ' ? formOption1 : 'True',
        option2: formType === 'MCQ' ? formOption2 : 'False',
        option3: formType === 'MCQ' ? formOption3 : undefined,
        option4: formType === 'MCQ' ? formOption4 : undefined,
        answer: resolvedAnswer,
        answerKey: formAnswerKey,
        explanation: formExplanation,
        createdAt: new Date().toLocaleDateString('en-GB') + '\n' + new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
      }
      const updated = [newQuestion, ...questions]
      persistQuestions(updated)
      toast.success('New question created successfully!')

      if (addAnother) {
        setFormQuestionText('')
        setFormOption1('')
        setFormOption2('')
        setFormOption3('')
        setFormOption4('')
        setFormAnswerKey('A')
        setFormExplanation('')
      } else {
        setView('list')
      }
    }
  }

  // Create Test from Selected Questions
  const handleCreateTestFromSelected = () => {
    if (selectedIds.length === 0) {
      toast.error('Please select at least 1 question to create a test.')
      return
    }
    try {
      sessionStorage.setItem('quiz_create_preselected_ids', JSON.stringify(selectedIds))
      router.push('/institute/online-quiz/quiz-test?mode=create-from-questions')
    } catch (e) {
      router.push('/institute/online-quiz/quiz-test')
    }
  }

  // Filtered List
  const filtered = useMemo(() => {
    return questions.filter(q => {
      if (searchQuery) {
        const query = searchQuery.toLowerCase()
        const matchText = q.questionText.toLowerCase().includes(query)
        const matchSubject = q.subject.toLowerCase().includes(query)
        const matchClass = q.className.toLowerCase().includes(query)
        const matchTopic = (q.topic || '').toLowerCase().includes(query)
        if (!matchText && !matchSubject && !matchClass && !matchTopic) return false
      }
      if (filterType && q.type !== filterType) return false
      if (filterClass && q.className !== filterClass) return false
      if (filterSubject && q.subject !== filterSubject) return false
      if (filterDifficulty && q.difficulty !== filterDifficulty) return false
      return true
    })
  }, [questions, searchQuery, filterType, filterClass, filterSubject, filterDifficulty])

  // Stats calculation
  const totalCount = questions.length
  const mcqCount = questions.filter(q => q.type === 'MCQ').length
  const tfCount = questions.filter(q => q.type === 'T&F').length
  const subjectsCovered = Array.from(new Set(questions.map(q => q.subject))).length

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(filtered.map(q => q.id))
    } else {
      setSelectedIds([])
    }
  }

  const toggleSelect = (id: number) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(prev => prev.filter(item => item !== id))
    } else {
      setSelectedIds(prev => [...prev, id])
    }
  }

  return (
    <div className="flex flex-col gap-6 w-full pb-16 animate-in fade-in duration-300">
      
      {/* ── TOP HEADER & ACTIONS ── */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-black text-[#0f766e] dark:text-teal-400 uppercase tracking-wider">
            <BookOpen className="w-4 h-4" />
            <span>Online Assessment &bull; Curriculum Question Bank</span>
          </div>
          <h1 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white mt-1">
            Question Bank
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Add, organize, and manage verified curriculum questions for online tests, quizzes, and periodic exams.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          <Link
            href="/exam"
            target="_blank"
            className="px-3.5 py-2 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/60 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Award className="w-4 h-4 text-indigo-600" />
            <span>Public Exam Portal (/exam)</span>
          </Link>

          <Link
            href="/institute/online-quiz/quiz-test"
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Layers className="w-4 h-4 text-[#0f766e]" />
            <span>View All Tests</span>
          </Link>

          <button
            type="button"
            onClick={() => {
              setEditingQuestion(null)
              setView(view === 'add' ? 'list' : 'add')
            }}
            className="px-4 py-2 bg-[#0f766e] hover:bg-teal-700 text-white rounded-xl font-black text-xs flex items-center gap-2 shadow-md transition-all active:scale-[0.99] cursor-pointer"
          >
            {view === 'add' ? <Layers className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>{view === 'add' ? 'Back to Question List' : 'Add New Question'}</span>
          </button>
        </div>
      </div>

      {/* ── METRIC STATS ROW ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-2xs">
          <span className="text-[10px] font-black uppercase text-slate-400 block tracking-wider">Total Questions</span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-slate-900 dark:text-white">{totalCount}</span>
            <span className="text-[11px] font-bold text-teal-600 bg-teal-50 dark:bg-teal-950 px-2 py-0.5 rounded-full">Bank Active</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-2xs">
          <span className="text-[10px] font-black uppercase text-slate-400 block tracking-wider">Multiple Choice (MCQ)</span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400">{mcqCount}</span>
            <span className="text-[11px] font-bold text-indigo-600 bg-indigo-50 dark:bg-indigo-950 px-2 py-0.5 rounded-full">4-Option</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-2xs">
          <span className="text-[10px] font-black uppercase text-slate-400 block tracking-wider">True / False</span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-amber-600 dark:text-amber-400">{tfCount}</span>
            <span className="text-[11px] font-bold text-amber-600 bg-amber-50 dark:bg-amber-950 px-2 py-0.5 rounded-full">Binary</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-2xs">
          <span className="text-[10px] font-black uppercase text-slate-400 block tracking-wider">Subjects Covered</span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{subjectsCovered}</span>
            <span className="text-[11px] font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 rounded-full">Curriculum</span>
          </div>
        </div>
      </div>

      {view === 'list' ? (
        <>
          {/* ── SEARCH, FILTER & ACTION BAR ── */}
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-xs space-y-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              
              {/* Search Box */}
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search questions by text, subject, class, or topic..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-teal-500"
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Quick Filter Pills & Create Test Button */}
              <div className="flex items-center gap-2 flex-wrap justify-end">
                
                {selectedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={handleCreateTestFromSelected}
                    className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white font-black text-xs flex items-center gap-1.5 shadow-md animate-in zoom-in-95 duration-150 cursor-pointer"
                  >
                    <Layers className="w-4 h-4" />
                    <span>Create Test ({selectedIds.length})</span>
                  </button>
                )}

                {selectedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={handleBulkDelete}
                    className="px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-600 text-xs font-bold flex items-center gap-1 hover:bg-rose-100 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setFilterOpen(!filterOpen)}
                  className={`px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                    filterClass || filterSubject || filterType || filterDifficulty
                      ? 'border-teal-500 bg-teal-50 text-[#0f766e]'
                      : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Filter className="w-3.5 h-3.5" />
                  <span>Filters</span>
                  {(filterClass || filterSubject || filterType || filterDifficulty) && (
                    <span className="w-2 h-2 rounded-full bg-teal-600" />
                  )}
                </button>
              </div>
            </div>

            {/* Expandable Filter Bar */}
            {filterOpen && (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-700 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs animate-in slide-in-from-top-2 duration-150">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-slate-400">Class</label>
                  <select
                    value={filterClass}
                    onChange={e => {
                      setFilterClass(e.target.value)
                      setFilterSubject('')
                    }}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-bold text-slate-800 dark:text-slate-200 outline-none"
                  >
                    <option value="">All Classes</option>
                    {ALL_CLASSES.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-slate-400">Subject</label>
                  <select
                    value={filterSubject}
                    onChange={e => setFilterSubject(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-bold text-slate-800 dark:text-slate-200 outline-none"
                  >
                    <option value="">All Subjects</option>
                    {availableFilterSubjects.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-slate-400">Question Type</label>
                  <select
                    value={filterType}
                    onChange={e => setFilterType(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-bold text-slate-800 dark:text-slate-200 outline-none"
                  >
                    <option value="">All Types</option>
                    <option value="MCQ">Multiple Choice (MCQ)</option>
                    <option value="T&F">True & False</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-slate-400">Difficulty</label>
                  <div className="flex items-center gap-2">
                    <select
                      value={filterDifficulty}
                      onChange={e => setFilterDifficulty(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-bold text-slate-800 dark:text-slate-200 outline-none"
                    >
                      <option value="">All Difficulties</option>
                      <option value="Easy">Easy</option>
                      <option value="Medium">Medium</option>
                      <option value="Hard">Hard</option>
                    </select>
                    {(filterClass || filterSubject || filterType || filterDifficulty) && (
                      <button
                        type="button"
                        onClick={() => {
                          setFilterClass('')
                          setFilterSubject('')
                          setFilterType('')
                          setFilterDifficulty('')
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-[11px] font-bold text-slate-500"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* ── QUESTIONS DATA TABLE ── */}
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 dark:bg-slate-900/80 text-[11px] uppercase font-black tracking-wider text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="py-3.5 px-4 w-10 text-center">
                      <input
                        type="checkbox"
                        checked={selectedIds.length > 0 && selectedIds.length === filtered.length}
                        onChange={handleSelectAll}
                        className="w-4 h-4 text-teal-600 rounded cursor-pointer"
                      />
                    </th>
                    <th className="py-3.5 px-3 w-12 text-center">#</th>
                    <th className="py-3.5 px-3">Class &bull; Section</th>
                    <th className="py-3.5 px-3">Subject &bull; Topic</th>
                    <th className="py-3.5 px-3 text-center">Type</th>
                    <th className="py-3.5 px-4">Question Text</th>
                    <th className="py-3.5 px-3">Correct Answer</th>
                    <th className="py-3.5 px-3 text-center">Marks</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-200 font-medium">
                  {filtered.map((item, idx) => {
                    const isSelected = selectedIds.includes(item.id)
                    return (
                      <tr
                        key={item.id}
                        className={`hover:bg-slate-50/70 dark:hover:bg-slate-900/40 transition-colors ${
                          isSelected ? 'bg-teal-50/40 dark:bg-teal-950/20' : ''
                        }`}
                      >
                        <td className="py-3 px-4 text-center">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelect(item.id)}
                            className="w-4 h-4 text-teal-600 rounded cursor-pointer"
                          />
                        </td>
                        <td className="py-3 px-3 text-center text-slate-400 font-bold text-[11px]">
                          {idx + 1}
                        </td>
                        <td className="py-3 px-3">
                          <strong className="text-slate-900 dark:text-white block font-black">{item.className}</strong>
                          <span className="text-[10px] text-slate-400 font-bold">{item.section}</span>
                        </td>
                        <td className="py-3 px-3">
                          <span className="font-bold text-teal-700 dark:text-teal-300 block">{item.subject}</span>
                          <span className="text-[10px] text-slate-400 block truncate max-w-[130px]">{item.topic || 'General'}</span>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                            item.type === 'MCQ'
                              ? 'bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200'
                              : 'bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-200'
                          }`}>
                            {item.type}
                          </span>
                        </td>
                        <td className="py-3 px-4 max-w-[260px]">
                          <p className="font-bold text-slate-800 dark:text-slate-100 line-clamp-2 leading-relaxed">
                            {item.questionText}
                          </p>
                          {item.type === 'MCQ' && (
                            <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-400 truncate">
                              <span>A: {item.option1}</span> &bull; <span>B: {item.option2}</span>
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300 font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate max-w-[140px] text-[11px] font-black">{item.answer}</span>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 font-mono font-bold text-[11px]">
                            {item.marks} M
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setPreviewQuestion(item)}
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                              title="View Question Details"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(item)}
                              className="p-1.5 rounded-lg border border-teal-200 text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-950 cursor-pointer"
                              title="Edit Question"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(item.id)}
                              className="p-1.5 rounded-lg border border-rose-200 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950 cursor-pointer"
                              title="Delete Question"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}

                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-slate-400 font-bold">
                        <HelpCircle className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                        <span>No questions match the selected filters or search query.</span>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
              <span>Showing {filtered.length} of {totalCount} total curriculum questions</span>
              <div className="flex items-center gap-2 font-bold">
                <button
                  type="button"
                  onClick={() => {
                    const csv = "data:text/csv;charset=utf-8," + encodeURIComponent(
                      "ID,Class,Section,Subject,Type,Question,Answer\n" +
                      questions.map(q => `"${q.id}","${q.className}","${q.section}","${q.subject}","${q.type}","${q.questionText.replace(/"/g, '""')}","${q.answer}"`).join("\n")
                    )
                    const link = document.createElement("a")
                    link.setAttribute("href", csv)
                    link.setAttribute("download", "questions_bank.csv")
                    document.body.appendChild(link)
                    link.click()
                    document.body.removeChild(link)
                  }}
                  className="hover:text-teal-700 flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Export CSV
                </button>
              </div>
            </div>
          </div>
        </>
      ) : (
        /* ── CREATE / EDIT QUESTION FORM VIEW ── */
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6 animate-in slide-in-from-bottom-4 duration-200 text-xs font-semibold text-slate-700 dark:text-slate-200">
          
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-4">
            <div>
              <h2 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#0f766e]" />
                <span>{editingQuestion ? 'Edit Question' : 'Add New Question to Question Bank'}</span>
              </h2>
              <p className="text-xs text-slate-400 font-medium">
                Configure curriculum classification, question prompt, answer keys, and student solution explanation.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingQuestion(null)
                setView('list')
              }}
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-500 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={e => handleSaveQuestion(e, false)} className="space-y-6">
            
            {/* 1. Academic Classification */}
            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 space-y-4">
              <span className="text-xs font-black uppercase text-slate-800 dark:text-slate-100 block">
                1. Academic Classification &amp; Difficulty
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                <div className="space-y-1">
                  <label className="text-slate-500 font-bold block">Class *</label>
                  <select
                    value={formClass}
                    onChange={e => handleFormClassChange(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold text-slate-900 dark:text-white outline-none focus:border-teal-500"
                  >
                    {ALL_CLASSES.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-slate-500 font-bold block">Section *</label>
                  <select
                    value={formSection}
                    onChange={e => setFormSection(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold text-slate-900 dark:text-white outline-none focus:border-teal-500"
                  >
                    {['Section A', 'Section B', 'Section C', 'Section D'].map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-slate-500 font-bold block">Subject * ({formClass})</label>
                  <select
                    value={formSubject}
                    onChange={e => setFormSubject(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold text-slate-900 dark:text-white outline-none focus:border-teal-500"
                  >
                    {availableFormSubjects.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-slate-500 font-bold block">Question Type *</label>
                  <select
                    value={formType}
                    onChange={e => {
                      const t = e.target.value as 'MCQ' | 'T&F'
                      setFormType(t)
                      setFormAnswerKey(t === 'T&F' ? 'True' : 'A')
                    }}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold text-slate-900 dark:text-white outline-none focus:border-teal-500"
                  >
                    <option value="MCQ">Multiple Choice (MCQ)</option>
                    <option value="T&F">True &amp; False</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-slate-500 font-bold block">Chapter / Topic</label>
                  <input
                    type="text"
                    placeholder="e.g. Quadratic Equations, Optics"
                    value={formTopic}
                    onChange={e => setFormTopic(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold text-slate-900 dark:text-white outline-none focus:border-teal-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-slate-500 font-bold block">Reference Book</label>
                  <input
                    type="text"
                    placeholder="e.g. NCERT Exemplar, Bal Bharati"
                    value={formBook}
                    onChange={e => setFormBook(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold text-slate-900 dark:text-white outline-none focus:border-teal-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-slate-500 font-bold block">Difficulty Level</label>
                  <select
                    value={formDifficulty}
                    onChange={e => setFormDifficulty(e.target.value as any)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold text-slate-900 dark:text-white outline-none focus:border-teal-500"
                  >
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-slate-500 font-bold block">Marks for this Question</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={formMarks}
                    onChange={e => setFormMarks(parseInt(e.target.value) || 1)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold text-slate-900 dark:text-white outline-none focus:border-teal-500"
                  />
                </div>
              </div>
            </div>

            {/* 2. Question Prompt */}
            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 space-y-3">
              <label className="text-xs font-black uppercase text-slate-800 dark:text-slate-100 block">
                2. Question Statement / Prompt *
              </label>
              <textarea
                rows={3}
                placeholder="Enter complete question statement here..."
                value={formQuestionText}
                onChange={e => setFormQuestionText(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-teal-500 leading-relaxed"
                required
              />
            </div>

            {/* 3. Options & Correct Answer Selection */}
            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase text-slate-800 dark:text-slate-100 block">
                  3. Answer Options &amp; Correct Answer Key
                </span>
                <span className="text-[11px] font-bold text-teal-600 bg-teal-50 px-2 py-0.5 rounded-full">
                  Click the pill (A/B/C/D) to select the correct answer
                </span>
              </div>

              {formType === 'MCQ' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    { key: 'A' as const, label: 'Option A (1) *', val: formOption1, setVal: setFormOption1 },
                    { key: 'B' as const, label: 'Option B (2) *', val: formOption2, setVal: setFormOption2 },
                    { key: 'C' as const, label: 'Option C (3)', val: formOption3, setVal: setFormOption3 },
                    { key: 'D' as const, label: 'Option D (4)', val: formOption4, setVal: setFormOption4 },
                  ].map(opt => (
                    <div
                      key={opt.key}
                      className={`p-3.5 rounded-2xl border transition-all ${
                        formAnswerKey === opt.key
                          ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30 ring-2 ring-emerald-500/20'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                          {opt.label}
                        </label>
                        <button
                          type="button"
                          onClick={() => setFormAnswerKey(opt.key)}
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-black cursor-pointer flex items-center gap-1 transition-all ${
                            formAnswerKey === opt.key
                              ? 'bg-emerald-600 text-white shadow-2xs'
                              : 'bg-slate-100 dark:bg-slate-700 text-slate-500 hover:bg-slate-200'
                          }`}
                        >
                          {formAnswerKey === opt.key && <Check className="w-3 h-3" />}
                          <span>{formAnswerKey === opt.key ? 'CORRECT ANSWER' : `Set as Correct (${opt.key})`}</span>
                        </button>
                      </div>
                      <input
                        type="text"
                        placeholder={`Enter text for Option ${opt.key}...`}
                        value={opt.val}
                        onChange={e => opt.setVal(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-teal-500"
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4 max-w-md">
                  {[
                    { key: 'True' as const, label: 'TRUE' },
                    { key: 'False' as const, label: 'FALSE' },
                  ].map(tf => (
                    <div
                      key={tf.key}
                      onClick={() => setFormAnswerKey(tf.key)}
                      className={`p-4 rounded-2xl border-2 text-center cursor-pointer transition-all ${
                        formAnswerKey === tf.key
                          ? 'border-emerald-500 bg-emerald-50/70 text-emerald-800 font-black shadow-xs'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <span className="text-base font-black block">{tf.label}</span>
                      <span className="text-[10px] text-slate-400 mt-1 block">
                        {formAnswerKey === tf.key ? '✓ Correct Answer' : 'Click to select'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 4. Solution / Explanation */}
            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 space-y-2">
              <label className="text-xs font-black uppercase text-slate-800 dark:text-slate-100 block">
                4. Solution Explanation &amp; Rationale (Shown after result date)
              </label>
              <textarea
                rows={2}
                placeholder="Explain why this answer is correct (helps students review their results)..."
                value={formExplanation}
                onChange={e => setFormExplanation(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-teal-500"
              />
            </div>

            {/* Form Action Buttons */}
            <div className="flex items-center justify-end gap-3 pt-3">
              <button
                type="button"
                onClick={() => {
                  setEditingQuestion(null)
                  setView('list')
                }}
                className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold text-xs cursor-pointer"
              >
                Cancel
              </button>

              {!editingQuestion && (
                <button
                  type="button"
                  onClick={e => handleSaveQuestion(e, true)}
                  className="px-5 py-2.5 rounded-xl border border-teal-600 text-[#0f766e] bg-teal-50 hover:bg-teal-100 font-black text-xs cursor-pointer"
                >
                  Save &amp; Add Another
                </button>
              )}

              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-[#0f766e] hover:bg-teal-700 text-white font-black text-xs shadow-md cursor-pointer"
              >
                {editingQuestion ? 'Update Question' : 'Save Question'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── QUESTION PREVIEW MODAL ── */}
      {previewQuestion && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={() => setPreviewQuestion(null)}
        >
          <div
            className="bg-white dark:bg-slate-800 rounded-3xl w-full max-w-xl overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-700 p-6 space-y-5"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-teal-50 text-[#0f766e] font-black text-[10px] uppercase">
                  {previewQuestion.className} &bull; {previewQuestion.subject}
                </span>
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-bold">
                  {previewQuestion.type} &bull; {previewQuestion.marks} Marks
                </span>
              </div>
              <button onClick={() => setPreviewQuestion(null)} className="p-1 rounded-lg hover:bg-slate-100 text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1">Question</span>
                <p className="text-sm font-black text-slate-900 dark:text-white leading-relaxed">
                  {previewQuestion.questionText}
                </p>
              </div>

              {/* Options */}
              <div className="space-y-2 pt-1">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Options &amp; Key</span>
                {[
                  { key: 'A', text: previewQuestion.option1 },
                  { key: 'B', text: previewQuestion.option2 },
                  ...(previewQuestion.option3 ? [{ key: 'C', text: previewQuestion.option3 }] : []),
                  ...(previewQuestion.option4 ? [{ key: 'D', text: previewQuestion.option4 }] : []),
                ].map((opt, i) => {
                  const isCorrect = opt.text === previewQuestion.answer || (previewQuestion.answerKey && previewQuestion.answerKey === opt.key)
                  return (
                    <div
                      key={i}
                      className={`p-3 rounded-xl border flex items-center justify-between font-bold ${
                        isCorrect
                          ? 'border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black ${
                          isCorrect ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
                        }`}>
                          {opt.key}
                        </span>
                        <span>{opt.text}</span>
                      </div>
                      {isCorrect && (
                        <span className="text-[10px] font-black text-emerald-700 dark:text-emerald-300 uppercase flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" /> Correct Answer
                        </span>
                      )}
                    </div>
                  )
                })}
              </div>

              {previewQuestion.explanation && (
                <div className="p-3.5 rounded-xl bg-teal-50/60 dark:bg-teal-950/30 border border-teal-100 dark:border-teal-900 text-slate-700 dark:text-slate-200">
                  <span className="text-[10px] font-black text-teal-800 dark:text-teal-300 uppercase block mb-0.5">
                    Solution Explanation:
                  </span>
                  <p className="leading-relaxed">{previewQuestion.explanation}</p>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setPreviewQuestion(null)}
                className="px-5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── EDIT QUESTION MODAL ── */}
      {editingQuestion && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={() => setEditingQuestion(null)}
        >
          <div
            className="bg-white dark:bg-slate-800 rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 dark:border-slate-700 p-6 space-y-4"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
              <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Pencil className="w-4 h-4 text-[#0f766e]" />
                <span>Quick Edit Question</span>
              </h3>
              <button onClick={() => setEditingQuestion(null)} className="p-1 rounded-lg hover:bg-slate-100 text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={e => handleSaveQuestion(e, false)} className="space-y-4 text-xs font-semibold">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-500 font-bold block mb-1">Class</label>
                  <input
                    type="text"
                    value={formClass}
                    onChange={e => setFormClass(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl bg-slate-50 font-bold"
                  />
                </div>
                <div>
                  <label className="text-slate-500 font-bold block mb-1">Subject</label>
                  <input
                    type="text"
                    value={formSubject}
                    onChange={e => setFormSubject(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl bg-slate-50 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-500 font-bold block mb-1">Question Prompt</label>
                <textarea
                  rows={3}
                  value={formQuestionText}
                  onChange={e => setFormQuestionText(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl font-bold leading-relaxed"
                />
              </div>

              {formType === 'MCQ' ? (
                <div className="space-y-2">
                  <span className="text-[11px] font-bold text-slate-500 block">Options &amp; Correct Key</span>
                  {[
                    { key: 'A' as const, val: formOption1, setVal: setFormOption1 },
                    { key: 'B' as const, val: formOption2, setVal: setFormOption2 },
                    { key: 'C' as const, val: formOption3, setVal: setFormOption3 },
                    { key: 'D' as const, val: formOption4, setVal: setFormOption4 },
                  ].map(opt => (
                    <div key={opt.key} className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setFormAnswerKey(opt.key)}
                        className={`w-8 h-8 rounded-lg font-black text-xs shrink-0 cursor-pointer ${
                          formAnswerKey === opt.key ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {opt.key}
                      </button>
                      <input
                        type="text"
                        value={opt.val}
                        onChange={e => opt.setVal(e.target.value)}
                        placeholder={`Option ${opt.key}`}
                        className="flex-1 px-3 py-1.5 border rounded-xl text-xs font-bold"
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex gap-4">
                  {['True', 'False'].map(v => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setFormAnswerKey(v as any)}
                      className={`flex-1 py-2 rounded-xl border-2 font-black ${
                        formAnswerKey === v ? 'border-emerald-600 bg-emerald-50 text-emerald-800' : 'border-slate-200'
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              )}

              <div>
                <label className="text-slate-500 font-bold block mb-1">Solution Explanation</label>
                <textarea
                  rows={2}
                  value={formExplanation}
                  onChange={e => setFormExplanation(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingQuestion(null)}
                  className="px-4 py-2 border rounded-xl text-slate-600 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#0f766e] text-white rounded-xl font-black"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  )
}
