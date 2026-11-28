'use client'

import React, { useState, useEffect, useMemo, useRef } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Search, Filter, Plus, Pencil, Trash2, X, Download, Upload, CheckCircle2,
  Check, Eye, HelpCircle, ArrowRight, ArrowLeft, BookOpen, Layers,
  Sparkles, CheckSquare, Square, AlertCircle, Award, FileText, ChevronRight,
  Folder, FolderOpen, FileSpreadsheet, RefreshCw, BarChart3, Tag,
  MoreVertical, CheckCircle, Copy
} from 'lucide-react'
import { toast } from 'sonner'
import {
  CLASS_SUBJECTS_MAP,
  ALL_CLASSES,
  getSubjectsForClass
} from '@/lib/curriculum'
import { normalizeClassName } from '@/lib/institute-classes'

export interface QuestionRecord {
  id: number
  className: string
  subject: string
  section?: string // optional for backward compatibility
  book?: string
  topic?: string
  type: 'MCQ' | 'T&F'
  difficulty: 'Easy' | 'Medium' | 'Hard'
  marks: number
  questionText: string
  questionImage?: string
  options?: string[] // dynamic array: [optA, optB, optC, optD, optE, ...]
  option1?: string // backward compatibility
  option2?: string
  option3?: string
  option4?: string
  answer: string
  answerKey: string // 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'True' | 'False'
  explanation?: string
  createdAt: string
}

export interface BatchQuestionDraft {
  id: string
  questionText: string
  type: 'MCQ' | 'T&F'
  difficulty: 'Easy' | 'Medium' | 'Hard'
  marks: number
  topic: string
  book: string
  options: string[]
  answerKey: string
  explanation: string
}

export const createEmptyBatchQuestion = (index = 1): BatchQuestionDraft => ({
  id: `batch-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
  questionText: '',
  type: 'MCQ',
  difficulty: 'Medium',
  marks: 2,
  topic: '',
  book: '',
  options: ['', '', '', ''],
  answerKey: 'A',
  explanation: ''
})

export const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J']

export function getQuestionOptions(q: QuestionRecord): string[] {
  if (Array.isArray(q.options) && q.options.length > 0) {
    return q.options
  }
  const fallback = [q.option1, q.option2, q.option3, q.option4].filter(Boolean) as string[]
  return fallback.length > 0 ? fallback : ['Option A', 'Option B']
}

/** Check if question class matches target class (supports exact & roman/arabic equivalence) */
export function isClassMatch(a?: string, b?: string): boolean {
  if (!a || !b) return false
  const strA = a.trim().toLowerCase()
  const strB = b.trim().toLowerCase()
  if (strA === strB) return true
  try {
    return normalizeClassName(a).toLowerCase() === normalizeClassName(b).toLowerCase()
  } catch (e) {
    return false
  }
}

/** Load ONLY the classes that have been added in this institute */
export function loadInstituteClasses(savedQuestions: QuestionRecord[] = []): string[] {
  if (typeof window === 'undefined') return []

  const list: string[] = []
  const seen = new Set<string>()

  const pushUnique = (cls: string) => {
    if (!cls) return
    const trimmed = cls.trim()
    const key = trimmed.toLowerCase()
    if (!seen.has(key)) {
      seen.add(key)
      list.push(trimmed)
    }
  }

  // 1. Read from school_masters_classes (authoritative Institute Classes from Masters > Classes)
  try {
    const raw = localStorage.getItem('school_masters_classes')
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) {
        const active = parsed
          .filter((c: any) => !c.deleted && (c.className || c.name))
          .sort((a: any, b: any) => (a.order || 0) - (b.order || 0))
        active.forEach((c: any) => {
          pushUnique(String(c.className || c.name))
        })
      }
    }
  } catch (e) {
    console.error('Error reading school_masters_classes:', e)
  }

  // If institute added classes in Masters > Classes, return STRICTLY those classes!
  if (list.length > 0) {
    return list
  }

  // 2. Fallback to school_masters_sections if classes are referenced there
  try {
    const rawSec = localStorage.getItem('school_masters_sections')
    if (rawSec) {
      const parsed = JSON.parse(rawSec)
      if (Array.isArray(parsed)) {
        parsed.filter((s: any) => !s.deleted && s.className).forEach((s: any) => {
          pushUnique(String(s.className))
        })
      }
    }
  } catch (e) {}
  if (list.length > 0) return list

  // 3. Fallback to student records if classes configured there
  try {
    const rawStu = localStorage.getItem('school_students') || localStorage.getItem('school_institute_students')
    if (rawStu) {
      const parsed = JSON.parse(rawStu)
      if (Array.isArray(parsed)) {
        parsed.forEach((s: any) => {
          const cName = s.className || s.class
          if (cName) pushUnique(String(cName))
        })
      }
    }
  } catch (e) {}
  if (list.length > 0) return list

  // 4. Default fallback if totally fresh session with no data yet
  return ['Class 1', 'Class 2', 'Class 3', 'Class 4']

  return list
}

/** Get subjects belonging to a class in this institute */
export function getInstituteSubjectsForClass(
  targetClass: string,
  questionsList: QuestionRecord[] = []
): string[] {
  if (!targetClass) return []
  const subSet = new Set<string>()

  // 1. From school_masters_subjects (configured in Masters > Subjects)
  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem('school_masters_subjects')
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) {
          parsed
            .filter((s: any) => !s.deleted && (s.subjectName || s.name))
            .forEach((s: any) => {
              const sClass = String(s.className || '').trim()
              const name = String(s.subjectName || s.name).trim()
              if (!sClass || sClass.toLowerCase() === 'all' || isClassMatch(sClass, targetClass)) {
                if (name) subSet.add(name)
              }
            })
        }
      }
    } catch (e) {}
  }

  // 2. From existing questions for this class
  questionsList.forEach(q => {
    if (isClassMatch(q.className, targetClass) && q.subject?.trim()) {
      subSet.add(q.subject.trim())
    }
  })

  // 3. Standard curriculum subjects fallback
  const currSubs = getSubjectsForClass(targetClass)
  currSubs.forEach(s => subSet.add(s))

  return Array.from(subSet)
}

export const CLASS_1_ENGLISH_QUESTIONS: QuestionRecord[] = [
  {
    id: 201,
    className: 'Class 1',
    subject: 'English',
    book: 'Marigold (NCERT)',
    topic: 'Vowels & Consonants',
    type: 'MCQ',
    difficulty: 'Easy',
    marks: 1,
    questionText: 'Which of the following is a Vowel letter?',
    options: ['B', 'E', 'M', 'T'],
    option1: 'B',
    option2: 'E',
    option3: 'M',
    option4: 'T',
    answer: 'E',
    answerKey: 'B',
    explanation: 'The five vowels in the English alphabet are A, E, I, O, and U.',
    createdAt: '28/11/2026\n10:00 AM'
  },
  {
    id: 202,
    className: 'Class 1',
    subject: 'English',
    book: 'Marigold (NCERT)',
    topic: 'Rhyming Words',
    type: 'MCQ',
    difficulty: 'Easy',
    marks: 1,
    questionText: 'Choose the word that rhymes with "CAT":',
    options: ['BAT', 'DOG', 'PIG', 'CUP'],
    option1: 'BAT',
    option2: 'DOG',
    option3: 'PIG',
    option4: 'CUP',
    answer: 'BAT',
    answerKey: 'A',
    explanation: 'Cat and Bat share the same ending sound "-at".',
    createdAt: '28/11/2026\n10:05 AM'
  },
  {
    id: 203,
    className: 'Class 1',
    subject: 'English',
    book: 'Marigold (NCERT)',
    topic: 'Articles (A / An)',
    type: 'MCQ',
    difficulty: 'Easy',
    marks: 1,
    questionText: 'Fill in the blank with the correct article: "I saw ____ elephant at the zoo."',
    options: ['a', 'an', 'the', 'two'],
    option1: 'a',
    option2: 'an',
    option3: 'the',
    option4: 'two',
    answer: 'an',
    answerKey: 'B',
    explanation: 'We use "an" before words starting with a vowel sound like elephant.',
    createdAt: '28/11/2026\n10:10 AM'
  },
  {
    id: 204,
    className: 'Class 1',
    subject: 'English',
    book: 'Marigold (NCERT)',
    topic: 'Opposite Words (Antonyms)',
    type: 'MCQ',
    difficulty: 'Easy',
    marks: 1,
    questionText: 'What is the opposite of "HOT"?',
    options: ['Cold', 'Warm', 'Big', 'Fast'],
    option1: 'Cold',
    option2: 'Warm',
    option3: 'Big',
    option4: 'Fast',
    answer: 'Cold',
    answerKey: 'A',
    explanation: 'The opposite of hot is cold.',
    createdAt: '28/11/2026\n10:15 AM'
  },
  {
    id: 205,
    className: 'Class 1',
    subject: 'English',
    book: 'Marigold (NCERT)',
    topic: 'Singular & Plural',
    type: 'MCQ',
    difficulty: 'Easy',
    marks: 1,
    questionText: 'What is the plural form of "BOOK" (more than one book)?',
    options: ['Bookes', 'Books', 'Booking', 'Bookies'],
    option1: 'Bookes',
    option2: 'Books',
    option3: 'Booking',
    option4: 'Bookies',
    answer: 'Books',
    answerKey: 'B',
    explanation: 'We add "s" to book to make the plural form: books.',
    createdAt: '28/11/2026\n10:20 AM'
  },
  {
    id: 206,
    className: 'Class 1',
    subject: 'English',
    book: 'Marigold (NCERT)',
    topic: 'Naming Words (Nouns)',
    type: 'MCQ',
    difficulty: 'Easy',
    marks: 1,
    questionText: 'Which of these words is a Naming Word (Noun)?',
    options: ['Run', 'Apple', 'Quickly', 'Blue'],
    option1: 'Run',
    option2: 'Apple',
    option3: 'Quickly',
    option4: 'Blue',
    answer: 'Apple',
    answerKey: 'B',
    explanation: 'Apple is the name of a fruit, so it is a naming word (noun).',
    createdAt: '28/11/2026\n10:25 AM'
  },
  {
    id: 207,
    className: 'Class 1',
    subject: 'English',
    book: 'Marigold (NCERT)',
    topic: 'Spelling & Vocabulary',
    type: 'MCQ',
    difficulty: 'Easy',
    marks: 1,
    questionText: 'Fill in the missing letter to complete the fruit name: "M _ N G O"',
    options: ['A', 'E', 'I', 'U'],
    option1: 'A',
    option2: 'E',
    option3: 'I',
    option4: 'U',
    answer: 'A',
    answerKey: 'A',
    explanation: 'The correct spelling is M-A-N-G-O.',
    createdAt: '28/11/2026\n10:30 AM'
  },
  {
    id: 208,
    className: 'Class 1',
    subject: 'English',
    book: 'Marigold (NCERT)',
    topic: 'Pronouns (He / She / It)',
    type: 'MCQ',
    difficulty: 'Easy',
    marks: 1,
    questionText: 'Choose the correct pronoun for a boy: "____ is my brother."',
    options: ['He', 'She', 'It', 'They'],
    option1: 'He',
    option2: 'She',
    option3: 'It',
    option4: 'They',
    answer: 'He',
    answerKey: 'A',
    explanation: 'We use the pronoun "He" to refer to a boy or a man.',
    createdAt: '28/11/2026\n10:35 AM'
  },
  {
    id: 209,
    className: 'Class 1',
    subject: 'English',
    book: 'Marigold (NCERT)',
    topic: 'Action Words (Verbs)',
    type: 'MCQ',
    difficulty: 'Medium',
    marks: 1,
    questionText: 'Which word is an Action Word (Verb)?',
    options: ['Chair', 'Jump', 'Table', 'Sun'],
    option1: 'Chair',
    option2: 'Jump',
    option3: 'Table',
    option4: 'Sun',
    answer: 'Jump',
    answerKey: 'B',
    explanation: 'Jump is an action word (verb) showing something you do.',
    createdAt: '28/11/2026\n10:40 AM'
  },
  {
    id: 210,
    className: 'Class 1',
    subject: 'English',
    book: 'Marigold (NCERT)',
    topic: 'General Knowledge in English',
    type: 'MCQ',
    difficulty: 'Easy',
    marks: 1,
    questionText: 'Complete the sentence: "The sun rises in the ____."',
    options: ['East', 'West', 'North', 'South'],
    option1: 'East',
    option2: 'West',
    option3: 'North',
    option4: 'South',
    answer: 'East',
    answerKey: 'A',
    explanation: 'The sun rises in the East every morning.',
    createdAt: '28/11/2026\n10:45 AM'
  },
  {
    id: 211,
    className: 'Class 1',
    subject: 'English',
    book: 'Marigold (NCERT)',
    topic: 'Rhyming Words',
    type: 'MCQ',
    difficulty: 'Easy',
    marks: 1,
    questionText: 'Which word rhymes with "SUN"?',
    options: ['FAN', 'RUN', 'PIN', 'BAT'],
    option1: 'FAN',
    option2: 'RUN',
    option3: 'PIN',
    option4: 'BAT',
    answer: 'RUN',
    answerKey: 'B',
    explanation: 'Sun and Run share the ending sound "-un".',
    createdAt: '28/11/2026\n10:50 AM'
  },
  {
    id: 212,
    className: 'Class 1',
    subject: 'English',
    book: 'Marigold (NCERT)',
    topic: 'Opposite Words (Antonyms)',
    type: 'MCQ',
    difficulty: 'Easy',
    marks: 1,
    questionText: 'What is the opposite of "BIG"?',
    options: ['Small', 'Tall', 'Heavy', 'Fat'],
    option1: 'Small',
    option2: 'Tall',
    option3: 'Heavy',
    option4: 'Fat',
    answer: 'Small',
    answerKey: 'A',
    explanation: 'The opposite of big is small.',
    createdAt: '28/11/2026\n10:55 AM'
  },
  {
    id: 213,
    className: 'Class 1',
    subject: 'English',
    book: 'Marigold (NCERT)',
    topic: 'Punctuation & Sentences',
    type: 'T&F',
    difficulty: 'Easy',
    marks: 1,
    questionText: 'Every English sentence should begin with a capital letter.',
    options: ['True', 'False'],
    option1: 'True',
    option2: 'False',
    answer: 'True',
    answerKey: 'True',
    explanation: 'A sentence always starts with a capital letter and ends with a punctuation mark.',
    createdAt: '28/11/2026\n11:00 AM'
  },
  {
    id: 214,
    className: 'Class 1',
    subject: 'English',
    book: 'Marigold (NCERT)',
    topic: 'Colours & Describing Words',
    type: 'MCQ',
    difficulty: 'Easy',
    marks: 1,
    questionText: 'Choose the correct colour: "The grass is ____."',
    options: ['Red', 'Green', 'Yellow', 'Blue'],
    option1: 'Red',
    option2: 'Green',
    option3: 'Yellow',
    option4: 'Blue',
    answer: 'Green',
    answerKey: 'B',
    explanation: 'Healthy grass is green in colour.',
    createdAt: '28/11/2026\n11:05 AM'
  },
  {
    id: 215,
    className: 'Class 1',
    subject: 'English',
    book: 'Marigold (NCERT)',
    topic: 'Alphabet Basics',
    type: 'T&F',
    difficulty: 'Easy',
    marks: 1,
    questionText: 'The English alphabet has 26 letters in total.',
    options: ['True', 'False'],
    option1: 'True',
    option2: 'False',
    answer: 'True',
    answerKey: 'True',
    explanation: 'There are exactly 26 letters in the English alphabet, from A to Z.',
    createdAt: '28/11/2026\n11:10 AM'
  }
]

export const INITIAL_CURRICULUM_QUESTIONS: QuestionRecord[] = [
  ...CLASS_1_ENGLISH_QUESTIONS,
  {
    id: 101,
    className: 'Class X',
    subject: 'Mathematics',
    book: 'NCERT Exemplar',
    topic: 'Quadratic Equations',
    type: 'MCQ',
    difficulty: 'Medium',
    marks: 2,
    questionText: 'If a quadratic equation has two equal real roots, what is the value of the discriminant (D = b² - 4ac)?',
    options: ['Equal to 0 (D = 0)', 'Greater than 0 (D > 0)', 'Less than 0 (D < 0)', 'Equal to 1 (D = 1)'],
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
    subject: 'Science',
    book: 'Science Explorer',
    topic: 'Control and Coordination',
    type: 'MCQ',
    difficulty: 'Easy',
    marks: 1,
    questionText: 'Which endocrine hormone is responsible for regulating blood glucose levels in humans?',
    options: ['Insulin', 'Thyroxine', 'Adrenaline', 'Growth Hormone', 'Glucagon'],
    option1: 'Insulin',
    option2: 'Thyroxine',
    option3: 'Adrenaline',
    option4: 'Growth Hormone',
    answer: 'Insulin',
    answerKey: 'A',
    explanation: 'Insulin is secreted by beta cells in the pancreas and regulates blood sugar concentration.',
    createdAt: '25/11/2026\n11:15 AM'
  },
  {
    id: 103,
    className: 'Class VIII',
    subject: 'Mathematics',
    book: 'Golden Mathematics',
    topic: 'Squares and Square Roots',
    type: 'MCQ',
    difficulty: 'Easy',
    marks: 1,
    questionText: 'What is the square root of 576?',
    options: ['22', '24', '26', '28'],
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
    subject: 'English Language & Literature',
    book: 'First Flight',
    topic: 'Vocabulary & Antonyms',
    type: 'MCQ',
    difficulty: 'Medium',
    marks: 1,
    questionText: 'Select the exact antonym of the word "BENEVOLENT":',
    options: ['Malevolent', 'Magnanimous', 'Charitable', 'Philanthropic'],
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
    subject: 'Science',
    book: 'Science Explorer',
    topic: 'Sound Waves',
    type: 'T&F',
    difficulty: 'Easy',
    marks: 1,
    questionText: 'Sound waves can propagate through a complete vacuum.',
    options: ['True', 'False'],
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
    subject: 'Social Science',
    book: 'India and Contemporary World',
    topic: 'Nationalism in India',
    type: 'MCQ',
    difficulty: 'Medium',
    marks: 2,
    questionText: 'In which year was the Indian National Congress (INC) founded in Bombay by A.O. Hume?',
    options: ['1885', '1905', '1919', '1942', '1857'],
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
    subject: 'Computer Science',
    book: 'Cyber Quest',
    topic: 'Networking & Web',
    type: 'MCQ',
    difficulty: 'Easy',
    marks: 1,
    questionText: 'Which internet protocol is used to securely encrypt and transfer web data between client and server?',
    options: ['HTTPS', 'HTTP', 'FTP', 'SMTP'],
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
    subject: 'Hindi',
    book: 'Bal Bharati',
    topic: 'शब्द संपदा',
    type: 'MCQ',
    difficulty: 'Easy',
    marks: 1,
    questionText: '\'जो सब कुछ जानता हो\' - इस वाक्यांश के लिए उपयुक्त एक शब्द चुनिए:',
    options: ['सर्वज्ञ', 'अल्पज्ञ', 'सर्वव्यापी', 'विद्वान', 'सर्वकालिक'],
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
    subject: 'General Science',
    book: 'Nature & Life',
    topic: 'Plant Nutrition',
    type: 'T&F',
    difficulty: 'Easy',
    marks: 1,
    questionText: 'Green plants use chlorophyll and sunlight to convert carbon dioxide and water into glucose during photosynthesis.',
    options: ['True', 'False'],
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
    subject: 'Mathematics',
    book: 'NCERT Exemplar',
    topic: 'Trigonometry',
    type: 'MCQ',
    difficulty: 'Hard',
    marks: 2,
    questionText: 'What is the value of (sin² 30° + cos² 30°)?',
    options: ['1', '0', '1/2', '√3/2'],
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
  
  // View mode: 'list' (folder view & table) or 'add'
  const [view, setView] = useState<'list' | 'add'>('list')
  const [questions, setQuestions] = useState<QuestionRecord[]>([])
  const [instituteClasses, setInstituteClasses] = useState<string[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedIds, setSelectedIds] = useState<number[]>([])

  // Folder Explorer State: Class -> Subject -> Questions
  const [activeFolderClass, setActiveFolderClass] = useState<string | null>(null)
  const [activeFolderSubject, setActiveFolderSubject] = useState<string | null>(null)
  const [displayMode, setDisplayMode] = useState<'folders' | 'table'>('folders')

  // Preview & Edit Modal State
  const [previewQuestion, setPreviewQuestion] = useState<QuestionRecord | null>(null)
  const [editingQuestion, setEditingQuestion] = useState<QuestionRecord | null>(null)

  // Sheet / CSV Upload Modal State
  const [sheetUploadModalOpen, setSheetUploadModalOpen] = useState(false)
  const [parsedSheetQuestions, setParsedSheetQuestions] = useState<QuestionRecord[]>([])
  const [sheetFileName, setSheetFileName] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Filters State
  const [filterType, setFilterType] = useState('')
  const [filterDifficulty, setFilterDifficulty] = useState('')

  // ── Add Mode: 'single' (1 question) or 'batch' (multiple questions at once) ──
  const [addMode, setAddMode] = useState<'single' | 'batch'>('single')
  const [batchQuestions, setBatchQuestions] = useState<BatchQuestionDraft[]>([
    createEmptyBatchQuestion(1),
    createEmptyBatchQuestion(2)
  ])

  // Batch questions handlers
  const handleAddBatchQuestion = () => {
    setBatchQuestions(prev => [...prev, createEmptyBatchQuestion(prev.length + 1)])
    toast.success(`Question #${batchQuestions.length + 1} added to batch`)
  }

  const handleDuplicateBatchQuestion = (index: number) => {
    const target = batchQuestions[index]
    const clone: BatchQuestionDraft = {
      ...target,
      id: `batch-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      options: [...target.options]
    }
    const updated = [...batchQuestions]
    updated.splice(index + 1, 0, clone)
    setBatchQuestions(updated)
    toast.success(`Question #${index + 1} duplicated`)
  }

  const handleRemoveBatchQuestion = (index: number) => {
    if (batchQuestions.length <= 1) {
      toast.error('Batch must have at least one question.')
      return
    }
    setBatchQuestions(prev => prev.filter((_, i) => i !== index))
  }

  const handleUpdateBatchField = (index: number, field: keyof BatchQuestionDraft, val: any) => {
    setBatchQuestions(prev => {
      const copy = [...prev]
      copy[index] = { ...copy[index], [field]: val }
      return copy
    })
  }

  const handleUpdateBatchOption = (qIndex: number, optIndex: number, val: string) => {
    setBatchQuestions(prev => {
      const copy = [...prev]
      const opts = [...copy[qIndex].options]
      opts[optIndex] = val
      copy[qIndex] = { ...copy[qIndex], options: opts }
      return copy
    })
  }

  const handleAddOptionToBatchQuestion = (qIndex: number) => {
    setBatchQuestions(prev => {
      const copy = [...prev]
      if (copy[qIndex].options.length >= OPTION_LETTERS.length) {
        toast.error(`Maximum ${OPTION_LETTERS.length} options allowed.`)
        return copy
      }
      const opts = [...copy[qIndex].options, '']
      copy[qIndex] = { ...copy[qIndex], options: opts }
      return copy
    })
  }

  const handleRemoveOptionFromBatchQuestion = (qIndex: number, optIndex: number) => {
    setBatchQuestions(prev => {
      const copy = [...prev]
      if (copy[qIndex].options.length <= 2) {
        toast.error('MCQ question must have at least 2 options.')
        return copy
      }
      const opts = copy[qIndex].options.filter((_, i) => i !== optIndex)
      let ansKey = copy[qIndex].answerKey
      const removedLetter = OPTION_LETTERS[optIndex]
      if (ansKey === removedLetter || OPTION_LETTERS.indexOf(ansKey) >= opts.length) {
        ansKey = 'A'
      }
      copy[qIndex] = { ...copy[qIndex], options: opts, answerKey: ansKey }
      return copy
    })
  }

  const handleSaveAllBatchQuestions = () => {
    const validQuestions: QuestionRecord[] = []
    let skipped = 0

    batchQuestions.forEach((bq, idx) => {
      if (!bq.questionText.trim()) {
        skipped++
        return
      }

      let cleanedOptions: string[] = []
      let resolvedAnswer = ''

      if (bq.type === 'T&F') {
        cleanedOptions = ['True', 'False']
        resolvedAnswer = bq.answerKey === 'False' ? 'False' : 'True'
      } else {
        const opts = bq.options.map(o => o.trim()).filter(Boolean)
        if (opts.length < 2) {
          skipped++
          return
        }
        cleanedOptions = opts
        const correctIdx = OPTION_LETTERS.indexOf(bq.answerKey)
        if (correctIdx >= 0 && correctIdx < cleanedOptions.length) {
          resolvedAnswer = cleanedOptions[correctIdx]
        } else {
          resolvedAnswer = cleanedOptions[0]
        }
      }

      validQuestions.push({
        id: Date.now() + idx + Math.floor(Math.random() * 1000),
        className: formClass,
        subject: formSubject,
        topic: bq.topic.trim(),
        book: bq.book.trim(),
        type: bq.type,
        difficulty: bq.difficulty,
        marks: bq.marks || 1,
        questionText: bq.questionText.trim(),
        options: cleanedOptions,
        option1: cleanedOptions[0] || '',
        option2: cleanedOptions[1] || '',
        option3: cleanedOptions[2] || undefined,
        option4: cleanedOptions[3] || undefined,
        answer: resolvedAnswer,
        answerKey: bq.answerKey,
        explanation: bq.explanation.trim(),
        createdAt: new Date().toLocaleDateString('en-GB') + '\n' + new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
      })
    })

    if (validQuestions.length === 0) {
      toast.error('Please enter at least one complete question with statement and options.')
      return
    }

    const updated = [...validQuestions, ...questions]
    persistQuestions(updated)
    toast.success(`Successfully saved ${validQuestions.length} questions to ${formClass} → ${formSubject}!`)
    if (skipped > 0) {
      toast.info(`${skipped} empty or incomplete questions were skipped.`)
    }

    if (formClass) setActiveFolderClass(formClass)
    if (formSubject) setActiveFolderSubject(formSubject)
    setBatchQuestions([createEmptyBatchQuestion(1), createEmptyBatchQuestion(2)])
    setView('list')
  }

  // ── Form State (Add / Edit) ──
  const [formClass, setFormClass] = useState('Class X')
  const [formSubject, setFormSubject] = useState('Mathematics')
  const [formTopic, setFormTopic] = useState('')
  const [formBook, setFormBook] = useState('')
  const [formType, setFormType] = useState<'MCQ' | 'T&F'>('MCQ')
  const [formDifficulty, setFormDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Medium')
  const [formMarks, setFormMarks] = useState<number>(2)
  const [formQuestionText, setFormQuestionText] = useState('')
  // Dynamic Options (Option A, B, C, D, E, F...)
  const [formOptions, setFormOptions] = useState<string[]>(['', '', '', ''])
  // Dedicated Separate Correct Answer Key Selection
  const [formAnswerKey, setFormAnswerKey] = useState<string>('A')
  const [formExplanation, setFormExplanation] = useState('')

  // Available subjects for current formClass (from institute masters + curriculum)
  const availableFormSubjects = useMemo(() => {
    return getInstituteSubjectsForClass(formClass, questions)
  }, [formClass, questions])

  // Set class for form
  const handleFormClassChange = (newClass: string) => {
    if (!newClass) return
    setFormClass(newClass)
    const subList = getInstituteSubjectsForClass(newClass, questions)
    if (subList.length > 0 && !subList.includes(formSubject)) {
      setFormSubject(subList[0])
    }
  }

  // Load and refresh classes dynamically from school_masters_classes
  const refreshClasses = (currentQs: QuestionRecord[] = questions) => {
    const loaded = loadInstituteClasses(currentQs)
    setInstituteClasses(loaded)
    if (loaded.length > 0 && !loaded.some(c => isClassMatch(c, formClass))) {
      setFormClass(loaded[0])
      const subs = getInstituteSubjectsForClass(loaded[0], currentQs)
      if (subs.length > 0 && !subs.includes(formSubject)) {
        setFormSubject(subs[0])
      }
    }
  }

  // Load questions and classes on mount
  useEffect(() => {
    let initialQs = INITIAL_CURRICULUM_QUESTIONS
    try {
      const saved = localStorage.getItem('school_questions')
      if (saved) {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Ensure all 15 Class 1 English questions are present in the bank
          const missingClass1English = CLASS_1_ENGLISH_QUESTIONS.filter(
            c1q => !parsed.some((pq: QuestionRecord) => pq.id === c1q.id || (isClassMatch(pq.className, 'Class 1') && pq.subject?.toLowerCase() === 'english' && pq.questionText === c1q.questionText))
          )
          if (missingClass1English.length > 0) {
            initialQs = [...missingClass1English, ...parsed]
            localStorage.setItem('school_questions', JSON.stringify(initialQs))
          } else {
            initialQs = parsed
          }
        }
      } else {
        localStorage.setItem('school_questions', JSON.stringify(INITIAL_CURRICULUM_QUESTIONS))
      }
    } catch (e) {
      console.error(e)
    }

    setQuestions(initialQs)
    refreshClasses(initialQs)

    // Sync live when classes/subjects are edited in Masters
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'school_masters_classes' || e.key === 'school_masters_subjects') {
        refreshClasses(initialQs)
      }
    }
    const handleWindowFocus = () => {
      refreshClasses(initialQs)
    }

    window.addEventListener('storage', handleStorageChange)
    window.addEventListener('focus', handleWindowFocus)

    return () => {
      window.removeEventListener('storage', handleStorageChange)
      window.removeEventListener('focus', handleWindowFocus)
    }
  }, [])

  // Persist helper
  const persistQuestions = (newList: QuestionRecord[]) => {
    setQuestions(newList)
    try {
      localStorage.setItem('school_questions', JSON.stringify(newList))
    } catch (e) {
      console.error(e)
    }
  }

  // Add more option dynamically (Option E, F, G...)
  const handleAddMoreOption = () => {
    if (formOptions.length >= OPTION_LETTERS.length) {
      toast.error(`Maximum ${OPTION_LETTERS.length} options allowed.`)
      return
    }
    setFormOptions(prev => [...prev, ''])
  }

  // Remove option dynamically
  const handleRemoveOption = (indexToRemove: number) => {
    if (formOptions.length <= 2) {
      toast.error('An MCQ question must have at least 2 options.')
      return
    }
    const removedLetter = OPTION_LETTERS[indexToRemove]
    const updated = formOptions.filter((_, idx) => idx !== indexToRemove)
    setFormOptions(updated)

    // Adjust selected answerKey if it pointed to the removed option or beyond
    if (formAnswerKey === removedLetter || OPTION_LETTERS.indexOf(formAnswerKey) >= updated.length) {
      setFormAnswerKey('A')
    }
  }

  // Update specific option text
  const handleUpdateOption = (index: number, text: string) => {
    setFormOptions(prev => {
      const copy = [...prev]
      copy[index] = text
      return copy
    })
  }

  // Open Edit Modal
  const handleOpenEdit = (q: QuestionRecord) => {
    setEditingQuestion(q)
    setFormClass(q.className)
    setFormSubject(q.subject)
    setFormTopic(q.topic || '')
    setFormBook(q.book || '')
    setFormType(q.type)
    setFormDifficulty(q.difficulty || 'Medium')
    setFormMarks(q.marks || 1)
    setFormQuestionText(q.questionText)
    
    const opts = getQuestionOptions(q)
    setFormOptions(opts.length >= 2 ? opts : ['', '', '', ''])
    setFormAnswerKey(q.answerKey || (q.type === 'T&F' ? 'True' : 'A'))
    setFormExplanation(q.explanation || '')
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

  // Save Add or Edit Form
  const handleSaveQuestion = (e: React.FormEvent, addAnother = false) => {
    e.preventDefault()
    if (!formQuestionText.trim()) {
      toast.error('Please enter the question statement.')
      return
    }

    let resolvedAnswer = ''
    let cleanedOptions: string[] = []

    if (formType === 'T&F') {
      resolvedAnswer = formAnswerKey === 'True' ? 'True' : 'False'
      cleanedOptions = ['True', 'False']
    } else {
      if (!formOptions[0]?.trim() || !formOptions[1]?.trim()) {
        toast.error('Option A and Option B are required.')
        return
      }
      cleanedOptions = formOptions.map(o => o.trim()).filter(Boolean)
      const correctIdx = OPTION_LETTERS.indexOf(formAnswerKey)
      if (correctIdx >= 0 && correctIdx < cleanedOptions.length) {
        resolvedAnswer = cleanedOptions[correctIdx]
      } else {
        resolvedAnswer = cleanedOptions[0]
        setFormAnswerKey('A')
      }
    }

    if (editingQuestion) {
      // Update existing
      const updated = questions.map(q => {
        if (q.id === editingQuestion.id) {
          return {
            ...q,
            className: formClass,
            subject: formSubject,
            topic: formTopic,
            book: formBook,
            type: formType,
            difficulty: formDifficulty,
            marks: formMarks,
            questionText: formQuestionText,
            options: cleanedOptions,
            option1: cleanedOptions[0] || '',
            option2: cleanedOptions[1] || '',
            option3: cleanedOptions[2] || undefined,
            option4: cleanedOptions[3] || undefined,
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
        subject: formSubject,
        topic: formTopic,
        book: formBook,
        type: formType,
        difficulty: formDifficulty,
        marks: formMarks,
        questionText: formQuestionText,
        options: cleanedOptions,
        option1: cleanedOptions[0] || '',
        option2: cleanedOptions[1] || '',
        option3: cleanedOptions[2] || undefined,
        option4: cleanedOptions[3] || undefined,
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
        setFormOptions(['', '', '', ''])
        setFormAnswerKey('A')
        setFormExplanation('')
      } else {
        if (formClass) setActiveFolderClass(formClass)
        if (formSubject) setActiveFolderSubject(formSubject)
        setView('list')
      }
    }
  }

  // Download Sample CSV Sheet Template
  const handleDownloadSampleSheet = () => {
    const headers = [
      'Class',
      'Subject',
      'Question',
      'Type',
      'Option A',
      'Option B',
      'Option C',
      'Option D',
      'Option E',
      'Correct Answer Key',
      'Difficulty',
      'Marks',
      'Topic',
      'Explanation'
    ]

    const sampleClass1 = formClass || instituteClasses[0] || 'Class X'
    const sampleClass2 = instituteClasses.find(c => !isClassMatch(c, sampleClass1)) || sampleClass1
    const sampleSubs1 = getInstituteSubjectsForClass(sampleClass1, questions)
    const sampleSubs2 = getInstituteSubjectsForClass(sampleClass2, questions)
    const sub1 = formSubject || sampleSubs1[0] || 'Mathematics'
    const sub2 = sampleSubs1[1] || sampleSubs2[0] || 'Science'

    const sampleRows = [
      [
        sampleClass1,
        sub1,
        'What is the discriminant of the quadratic equation ax^2 + bx + c = 0?',
        'MCQ',
        'b^2 - 4ac',
        'b^2 + 4ac',
        '2b - 4ac',
        'b^2 - 2ac',
        'None of the above',
        'A',
        'Medium',
        '2',
        'Quadratic Equations',
        'The discriminant D is defined as b^2 - 4ac.'
      ],
      [
        sampleClass1,
        sub2,
        'Which endocrine hormone is responsible for regulating blood glucose levels in humans?',
        'MCQ',
        'Insulin',
        'Thyroxine',
        'Adrenaline',
        'Growth Hormone',
        'Glucagon',
        'A',
        'Easy',
        '1',
        'Control and Coordination',
        'Insulin regulates blood sugar concentration.'
      ],
      [
        sampleClass2,
        sampleSubs2[0] || 'Science',
        'Sound waves can propagate through a complete vacuum.',
        'T&F',
        'True',
        'False',
        '',
        '',
        '',
        'False',
        'Easy',
        '1',
        'Sound Waves',
        'Sound is a mechanical wave that requires a material medium.'
      ]
    ]

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [
        headers.join(','),
        ...sampleRows.map(row => row.map(cell => `"${(cell || '').replace(/"/g, '""')}"`).join(','))
      ].join('\n')

    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', 'question_bank_template.csv')
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast.success('Sample question sheet template downloaded!')
  }

  // Parse Uploaded CSV File
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setSheetFileName(file.name)
    const reader = new FileReader()

    reader.onload = event => {
      try {
        const text = event.target?.result as string
        if (!text) {
          toast.error('The selected file is empty.')
          return
        }

        // Basic CSV Line Parser handling quotes
        const lines = text.split(/\r?\n/).filter(line => line.trim().length > 0)
        if (lines.length <= 1) {
          toast.error('No question rows found in the sheet.')
          return
        }

        // Helper to parse line into cells
        const parseCSVLine = (line: string): string[] => {
          const cells: string[] = []
          let cur = ''
          let inQuotes = false

          for (let i = 0; i < line.length; i++) {
            const char = line[i]
            if (char === '"') {
              if (inQuotes && line[i + 1] === '"') {
                cur += '"'
                i++
              } else {
                inQuotes = !inQuotes
              }
            } else if (char === ',' && !inQuotes) {
              cells.push(cur.trim())
              cur = ''
            } else {
              cur += char
            }
          }
          cells.push(cur.trim())
          return cells
        }

        const dataRows = lines.slice(1)
        const parsedList: QuestionRecord[] = []

        dataRows.forEach((rowStr, idx) => {
          const cells = parseCSVLine(rowStr)
          if (cells.length < 3 || !cells[2]) return // must have at least Class, Subject, Question

          const className = cells[0] || 'Class X'
          const subject = cells[1] || 'Mathematics'
          const qText = cells[2]
          const qType = (cells[3] || 'MCQ').toUpperCase().includes('T') ? 'T&F' : 'MCQ'

          // Collect options A through E (cells 4, 5, 6, 7, 8)
          const rawOpts = [cells[4], cells[5], cells[6], cells[7], cells[8]].filter(Boolean)
          const options = qType === 'T&F' ? ['True', 'False'] : (rawOpts.length >= 2 ? rawOpts : ['Option A', 'Option B', 'Option C', 'Option D'])

          const answerKey = (cells[9] || (qType === 'T&F' ? 'True' : 'A')).toUpperCase().trim()
          const difficulty = (cells[10] || 'Medium') as 'Easy' | 'Medium' | 'Hard'
          const marks = parseInt(cells[11]) || 1
          const topic = cells[12] || ''
          const explanation = cells[13] || ''

          let answer = options[0] || ''
          const keyIdx = OPTION_LETTERS.indexOf(answerKey)
          if (keyIdx >= 0 && keyIdx < options.length) {
            answer = options[keyIdx]
          } else if (qType === 'T&F') {
            answer = answerKey === 'FALSE' ? 'False' : 'True'
          }

          parsedList.push({
            id: Date.now() + idx + Math.floor(Math.random() * 1000),
            className,
            subject,
            topic,
            type: qType,
            difficulty,
            marks,
            questionText: qText,
            options,
            option1: options[0] || '',
            option2: options[1] || '',
            option3: options[2] || undefined,
            option4: options[3] || undefined,
            answer,
            answerKey,
            explanation,
            createdAt: new Date().toLocaleDateString('en-GB')
          })
        })

        if (parsedList.length === 0) {
          toast.error('Could not parse any valid questions from the sheet.')
          return
        }

        setParsedSheetQuestions(parsedList)
        toast.success(`Successfully parsed ${parsedList.length} questions from ${file.name}`)
      } catch (err) {
        console.error(err)
        toast.error('Failed to parse sheet. Please ensure CSV format matches the template.')
      }
    }

    reader.readAsText(file)
  }

  // Commit Parsed Questions to Bank
  const handleCommitImportSheet = () => {
    if (parsedSheetQuestions.length === 0) return

    const combined = [...parsedSheetQuestions, ...questions]
    persistQuestions(combined)
    toast.success(`Added ${parsedSheetQuestions.length} new questions into the Question Bank!`)
    setSheetUploadModalOpen(false)
    setParsedSheetQuestions([])
    setSheetFileName('')
    if (formClass) setActiveFolderClass(formClass)
    if (formSubject) setActiveFolderSubject(formSubject)
    setView('list')
  }

  // Pre-fill Class and Subject when user clicks "Add Question" inside a folder
  const handleOpenAddInFolder = (cName?: string, sName?: string) => {
    const resolvedClass = cName || (instituteClasses[0] || 'Class X')
    setFormClass(resolvedClass)
    if (sName) {
      setFormSubject(sName)
    } else {
      const list = getInstituteSubjectsForClass(resolvedClass, questions)
      if (list.length > 0) setFormSubject(list[0])
    }
    setFormQuestionText('')
    setFormOptions(['', '', '', ''])
    setFormAnswerKey('A')
    setFormExplanation('')
    setEditingQuestion(null)
    setBatchQuestions([createEmptyBatchQuestion(1), createEmptyBatchQuestion(2)])
    setView('add')
  }

  // Derived folder data: group questions by Class and Subject (only for institute added classes)
  const folderTree = useMemo(() => {
    const map: Record<string, Record<string, QuestionRecord[]>> = {}

    // Initialize only institute classes
    instituteClasses.forEach(cls => {
      if (!map[cls]) {
        map[cls] = {}
      }
    })

    // Populate questions into matching institute class folder
    questions.forEach(q => {
      const matchedClass = instituteClasses.find(c => isClassMatch(q.className, c)) || q.className
      if (!map[matchedClass]) {
        map[matchedClass] = {}
      }
      if (!map[matchedClass][q.subject]) {
        map[matchedClass][q.subject] = []
      }
      map[matchedClass][q.subject].push(q)
    })

    return map
  }, [questions, instituteClasses])

  // Questions displayed in current folder view or table view
  const currentFolderQuestions = useMemo(() => {
    return questions.filter(q => {
      if (activeFolderClass && !isClassMatch(q.className, activeFolderClass)) return false
      if (activeFolderSubject && q.subject !== activeFolderSubject) return false
      if (searchQuery) {
        const query = searchQuery.toLowerCase()
        const matchText = q.questionText.toLowerCase().includes(query)
        const matchSubject = q.subject.toLowerCase().includes(query)
        const matchClass = q.className.toLowerCase().includes(query)
        const matchTopic = (q.topic || '').toLowerCase().includes(query)
        if (!matchText && !matchSubject && !matchClass && !matchTopic) return false
      }
      if (filterType && q.type !== filterType) return false
      if (filterDifficulty && q.difficulty !== filterDifficulty) return false
      return true
    })
  }, [questions, activeFolderClass, activeFolderSubject, searchQuery, filterType, filterDifficulty])

  // Stats
  const totalCount = questions.length
  const mcqCount = questions.filter(q => q.type === 'MCQ').length
  const tfCount = questions.filter(q => q.type === 'T&F').length
  const classesCovered = Object.keys(folderTree).length
  const subjectsCovered = Array.from(new Set(questions.map(q => q.subject))).length

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(currentFolderQuestions.map(q => q.id))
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
    <div className="flex flex-col gap-6 w-full pb-20 animate-in fade-in duration-300">
      
      {/* ── TOP HEADER & ACTIONS ── */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-black text-teal-600 dark:text-teal-400 uppercase tracking-wider">
            <BookOpen className="w-4 h-4" />
            <span>Curriculum Question Bank</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-1 flex items-center gap-2">
            <span>Folder-Wise Question Bank</span>
            <span className="text-xs bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300 px-2.5 py-0.5 rounded-full font-black border border-teal-200 dark:border-teal-800">
              {totalCount} Questions
            </span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Organized hierarchically: <strong>Class &rarr; Subject &rarr; Questions</strong>. Upload spreadsheet sheets or create questions with dynamic options.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          {/* Download Sample Sheet Template */}
          <button
            type="button"
            onClick={handleDownloadSampleSheet}
            className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
            title="Download blank sample Excel/CSV spreadsheet format"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Sample Sheet</span>
          </button>

          {/* Upload Sheet Button */}
          <button
            type="button"
            onClick={() => setSheetUploadModalOpen(true)}
            className="px-3.5 py-2 rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50/60 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 hover:bg-teal-100 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
            title="Bulk import questions from CSV or spreadsheet"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-teal-600" />
            <span>Upload Sheet</span>
          </button>

          <Link
            href="/institute/online-quiz/quiz-test"
            className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
          >
            <Layers className="w-3.5 h-3.5 text-teal-600" />
            <span>View All Tests</span>
          </Link>

          <button
            type="button"
            onClick={() => {
              if (view === 'add') {
                setView('list')
              } else {
                handleOpenAddInFolder(activeFolderClass || 'Class X', activeFolderSubject || undefined)
              }
            }}
            className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-black transition flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-95"
          >
            {view === 'add' ? (
              <>
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Question Bank</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" />
                <span>Add Question</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* ── STATS SUMMARY CARDS ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
          <div className="text-[10.5px] font-bold text-slate-400 uppercase">Total Questions</div>
          <div className="text-2xl font-black text-slate-900 dark:text-white">{totalCount}</div>
          <div className="text-[10px] text-teal-600 font-bold flex items-center gap-1">
            <CheckCircle className="w-3 h-3" /> Question Bank Active
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
          <div className="text-[10.5px] font-bold text-slate-400 uppercase">Classes Organized</div>
          <div className="text-2xl font-black text-slate-900 dark:text-white">{classesCovered}</div>
          <div className="text-[10px] text-indigo-600 font-bold">Folder-Wise Groups</div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
          <div className="text-[10.5px] font-bold text-slate-400 uppercase">Subjects Covered</div>
          <div className="text-2xl font-black text-slate-900 dark:text-white">{subjectsCovered}</div>
          <div className="text-[10px] text-slate-500 font-bold">Curriculum Mapping</div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xs space-y-1">
          <div className="text-[10.5px] font-bold text-slate-400 uppercase">Question Types</div>
          <div className="text-base font-black text-slate-900 dark:text-white">
            <span className="text-teal-600">{mcqCount} MCQ</span> &bull; <span className="text-slate-500">{tfCount} T/F</span>
          </div>
          <div className="text-[10px] text-slate-400 font-bold">Multiple &amp; Dynamic Options</div>
        </div>
      </div>

      {/* ─── ADD / EDIT VIEW ─── */}
      {view === 'add' ? (
        <div className="space-y-6 animate-in slide-in-from-top-4 duration-300">
          <div className="bg-white dark:bg-slate-800 border-2 border-teal-500/30 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
            
            {/* Header: Title, Description, and Quick Actions */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-700">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-teal-50 dark:bg-teal-950 text-teal-600 flex items-center justify-center font-black shrink-0">
                  <Plus className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                      {editingQuestion ? 'Edit Question in Bank' : 'Add New Question to Question Bank'}
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                      Folder: {formClass} &rarr; {formSubject}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 font-medium mt-0.5">
                    Classified by Class &rarr; Subject without sections. Add unlimited dynamic options, create multiple questions at once, or upload a CSV sheet.
                  </p>
                </div>
              </div>

              {/* Close Button & Quick CSV Tools */}
              <div className="flex items-center gap-2 flex-wrap justify-between lg:justify-end">
                {/* Sample CSV Download */}
                <button
                  type="button"
                  onClick={handleDownloadSampleSheet}
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                  title="Download sample CSV format for this folder"
                >
                  <Download className="w-3.5 h-3.5 text-teal-600" />
                  <span>Sample CSV</span>
                </button>

                {/* CSV Upload Option */}
                <button
                  type="button"
                  onClick={() => setSheetUploadModalOpen(true)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                  title="Upload CSV questions sheet directly into this folder"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Upload CSV Sheet</span>
                </button>

                {/* Close View */}
                <button
                  type="button"
                  onClick={() => {
                    setEditingQuestion(null)
                    setView('list')
                  }}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer ml-1"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Mode Switcher Tabs (Single Question vs Add Multiple Questions at Once) */}
            {!editingQuestion && (
              <div className="p-1.5 bg-slate-100 dark:bg-slate-900 rounded-2xl flex items-center gap-2 border border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setAddMode('single')}
                  className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    addMode === 'single'
                      ? 'bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-300 shadow-xs border border-slate-200 dark:border-slate-700'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
                >
                  <FileText className="w-4 h-4 text-teal-600" />
                  <span>Single Question Entry</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAddMode('batch')}
                  className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    addMode === 'batch'
                      ? 'bg-teal-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                  }`}
                >
                  <Layers className="w-4 h-4" />
                  <span>Add Multiple Questions at Once</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                    addMode === 'batch' ? 'bg-teal-800 text-teal-100' : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                  }`}>
                    {batchQuestions.length} Questions
                  </span>
                </button>
              </div>
            )}

            {/* ─── SINGLE QUESTION FORM ─── */}
            {addMode === 'single' || editingQuestion ? (
              <form onSubmit={e => handleSaveQuestion(e, false)} className="space-y-6">
                {/* 1. Academic Classification (Class & Subject ONLY - No Section) */}
                <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 space-y-4">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-teal-600 text-white text-[11px] font-black flex items-center justify-center">1</span>
                    <span className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">
                      Folder Classification &amp; Parameters (Class &rarr; Subject)
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
                    {/* Class (Fixed / Not Changeable) */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="text-slate-600 dark:text-slate-300 font-bold block">Class Folder</label>
                        <span className="text-[10px] text-slate-400 font-bold bg-slate-200/60 dark:bg-slate-700 px-1.5 py-0.2 rounded border border-slate-200 dark:border-slate-600">
                          🔒 Fixed
                        </span>
                      </div>
                      <div className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/90 font-black text-slate-800 dark:text-slate-100 flex items-center justify-between shadow-2xs">
                        <span className="flex items-center gap-2">
                          <Folder className="w-4 h-4 text-teal-600" />
                          <span>{formClass}</span>
                        </span>
                        <span className="text-[10px] text-teal-700 dark:text-teal-300 font-bold bg-teal-50 dark:bg-teal-950/60 px-2 py-0.5 rounded border border-teal-200 dark:border-teal-800">
                          Folder Class
                        </span>
                      </div>
                      <input type="hidden" name="class" value={formClass} />
                    </div>

                    {/* Subject (Fixed / Not Changeable) */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <label className="text-slate-600 dark:text-slate-300 font-bold block">Subject Folder</label>
                        <span className="text-[10px] text-slate-400 font-bold bg-slate-200/60 dark:bg-slate-700 px-1.5 py-0.2 rounded border border-slate-200 dark:border-slate-600">
                          🔒 Fixed
                        </span>
                      </div>
                      <div className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/90 font-black text-slate-800 dark:text-slate-100 flex items-center justify-between shadow-2xs">
                        <span className="flex items-center gap-2">
                          <BookOpen className="w-4 h-4 text-indigo-600" />
                          <span>{formSubject}</span>
                        </span>
                        <span className="text-[10px] text-indigo-700 dark:text-indigo-300 font-bold bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 rounded border border-indigo-200 dark:border-indigo-800">
                          Folder Subject
                        </span>
                      </div>
                      <input type="hidden" name="subject" value={formSubject} />
                    </div>

                    {/* Question Type */}
                    <div className="space-y-1">
                      <label className="text-slate-600 dark:text-slate-300 font-bold block">Question Format *</label>
                      <select
                        value={formType}
                        onChange={e => {
                          const t = e.target.value as 'MCQ' | 'T&F'
                          setFormType(t)
                          setFormAnswerKey(t === 'T&F' ? 'True' : 'A')
                        }}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold text-slate-900 dark:text-white outline-none focus:border-teal-500 cursor-pointer"
                      >
                        <option value="MCQ">Multiple Choice Question (MCQ)</option>
                        <option value="T&F">True &amp; False (Binary)</option>
                      </select>
                    </div>

                    {/* Chapter / Topic */}
                    <div className="space-y-1">
                      <label className="text-slate-600 dark:text-slate-300 font-bold block">Chapter / Topic</label>
                      <input
                        type="text"
                        placeholder="e.g. Quadratic Equations, Optics"
                        value={formTopic}
                        onChange={e => setFormTopic(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold text-slate-900 dark:text-white outline-none focus:border-teal-500"
                      />
                    </div>

                    {/* Reference Book */}
                    <div className="space-y-1">
                      <label className="text-slate-600 dark:text-slate-300 font-bold block">Reference Book</label>
                      <input
                        type="text"
                        placeholder="e.g. NCERT Exemplar, Bal Bharati"
                        value={formBook}
                        onChange={e => setFormBook(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold text-slate-900 dark:text-white outline-none focus:border-teal-500"
                      />
                    </div>

                    {/* Difficulty & Marks */}
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <label className="text-slate-600 dark:text-slate-300 font-bold block">Difficulty</label>
                        <select
                          value={formDifficulty}
                          onChange={e => setFormDifficulty(e.target.value as any)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold text-slate-900 dark:text-white outline-none focus:border-teal-500 cursor-pointer"
                        >
                          <option value="Easy">Easy</option>
                          <option value="Medium">Medium</option>
                          <option value="Hard">Hard</option>
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="text-slate-600 dark:text-slate-300 font-bold block">Marks</label>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={formMarks}
                          onChange={e => setFormMarks(parseInt(e.target.value) || 1)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold text-slate-900 dark:text-white outline-none focus:border-teal-500 font-mono"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2. Question Prompt */}
                <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-teal-600 text-white text-[11px] font-black flex items-center justify-center">2</span>
                    <label className="text-xs font-black uppercase text-slate-800 dark:text-slate-100 block">
                      Question Statement / Prompt *
                    </label>
                  </div>
                  <textarea
                    rows={3}
                    placeholder="Enter complete question statement here..."
                    value={formQuestionText}
                    onChange={e => setFormQuestionText(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-teal-500 leading-relaxed"
                    required
                  />
                </div>

                {/* 3. Dynamic Answer Options & Add More Option Button */}
                <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-teal-600 text-white text-[11px] font-black flex items-center justify-center">3</span>
                      <span className="text-xs font-black uppercase text-slate-800 dark:text-slate-100 block">
                        Answer Options ({formType === 'MCQ' ? `${formOptions.length} Options` : 'Binary'})
                      </span>
                    </div>

                    {formType === 'MCQ' && (
                      <button
                        type="button"
                        onClick={handleAddMoreOption}
                        className="px-3 py-1.5 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 hover:bg-teal-100 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer self-start sm:self-auto"
                      >
                        <Plus className="w-3.5 h-3.5 text-teal-600" />
                        <span>+ Add More Option (Option {OPTION_LETTERS[formOptions.length] || 'Next'})</span>
                      </button>
                    )}
                  </div>

                  {formType === 'MCQ' ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {formOptions.map((optVal, idx) => {
                        const letter = OPTION_LETTERS[idx] || String.fromCharCode(65 + idx)
                        const isCorrect = formAnswerKey === letter

                        return (
                          <div
                            key={idx}
                            className={`p-3.5 rounded-2xl border transition-all ${
                              isCorrect
                                ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30 ring-2 ring-emerald-500/20 shadow-xs'
                                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-1.5">
                                <span className={`w-5 h-5 rounded-full text-[11px] font-black flex items-center justify-center ${
                                  isCorrect ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                                }`}>
                                  {letter}
                                </span>
                                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                                  Option {letter} {idx < 2 && '*'}
                                </span>
                              </div>

                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setFormAnswerKey(letter)}
                                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-black cursor-pointer flex items-center gap-1 transition-all ${
                                    isCorrect
                                      ? 'bg-emerald-600 text-white shadow-2xs'
                                      : 'bg-slate-100 dark:bg-slate-700 text-slate-500 hover:bg-slate-200'
                                  }`}
                                >
                                  {isCorrect && <Check className="w-3 h-3" />}
                                  <span>{isCorrect ? 'CORRECT ANSWER' : `Set Correct (${letter})`}</span>
                                </button>

                                {formOptions.length > 2 && (
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveOption(idx)}
                                    className="w-6 h-6 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 flex items-center justify-center cursor-pointer"
                                    title="Remove this option"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>

                            <input
                              type="text"
                              placeholder={`Enter text for Option ${letter}...`}
                              value={optVal}
                              onChange={e => handleUpdateOption(idx, e.target.value)}
                              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-teal-500"
                            />
                          </div>
                        )
                      })}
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

                {/* 4. Dedicated Separate Correct Answer Selector */}
                <div className="p-5 rounded-2xl bg-emerald-50/40 dark:bg-emerald-950/20 border-2 border-emerald-200 dark:border-emerald-800/60 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[11px] font-black flex items-center justify-center">4</span>
                      <label className="text-xs font-black uppercase text-emerald-900 dark:text-emerald-200 block">
                        Dedicated Correct Answer Selector
                      </label>
                    </div>
                    <span className="text-[10.5px] font-bold text-emerald-700 dark:text-emerald-300">
                      Currently Selected: Option {formAnswerKey}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    {formType === 'MCQ' ? (
                      formOptions.map((_, idx) => {
                        const letter = OPTION_LETTERS[idx] || String.fromCharCode(65 + idx)
                        const isSelected = formAnswerKey === letter
                        return (
                          <button
                            key={letter}
                            type="button"
                            onClick={() => setFormAnswerKey(letter)}
                            className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
                              isSelected
                                ? 'bg-emerald-600 text-white shadow-md ring-2 ring-emerald-600/30 scale-105'
                                : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            <span className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center ${
                              isSelected ? 'border-white bg-white' : 'border-slate-400'
                            }`}>
                              {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />}
                            </span>
                            <span>Option {letter}</span>
                          </button>
                        )
                      })
                    ) : (
                      ['True', 'False'].map(opt => {
                        const isSelected = formAnswerKey === opt
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setFormAnswerKey(opt)}
                            className={`px-5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
                              isSelected
                                ? 'bg-emerald-600 text-white shadow-md'
                                : 'bg-white dark:bg-slate-800 border border-slate-200 text-slate-700'
                            }`}
                          >
                            {isSelected ? '✓ ' : ''}{opt}
                          </button>
                        )
                      })
                    )}
                  </div>
                </div>

                {/* 5. Solution Explanation */}
                <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-teal-600 text-white text-[11px] font-black flex items-center justify-center">5</span>
                    <label className="text-xs font-black uppercase text-slate-800 dark:text-slate-100 block">
                      Solution Explanation &amp; Rationale (Shown after test result)
                    </label>
                  </div>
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
                    className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 font-bold text-xs cursor-pointer"
                  >
                    Cancel
                  </button>

                  {!editingQuestion && (
                    <button
                      type="button"
                      onClick={e => handleSaveQuestion(e, true)}
                      className="px-5 py-2.5 rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 hover:bg-teal-100 font-bold text-xs cursor-pointer"
                    >
                      Save &amp; Add Another
                    </button>
                  )}

                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-black text-xs shadow-xs cursor-pointer"
                  >
                    {editingQuestion ? 'Update Question' : 'Save Question to Bank'}
                  </button>
                </div>
              </form>
            ) : (
              /* ─── BATCH QUESTIONS BUILDER (MULTIPLE AT ONCE) ─── */
              <div className="space-y-6">
                {/* Batch Folder Target & Parameters Header */}
                <div className="p-5 rounded-2xl bg-teal-50/50 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800/60 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center font-black">
                      <Layers className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black uppercase text-teal-900 dark:text-teal-200">
                          Batch Question Entry
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-200/60 dark:bg-teal-800 text-teal-800 dark:text-teal-100">
                          {batchQuestions.length} Questions Drafted
                        </span>
                      </div>
                      <p className="text-[11px] text-teal-700/80 dark:text-teal-300 font-medium mt-0.5">
                        Target Folder: <strong className="font-bold">{formClass} &rarr; {formSubject}</strong> (Fixed). Add unlimited dynamic options and configure answer keys.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={handleAddBatchQuestion}
                      className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-2xs transition cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>+ Add Another Question</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSheetUploadModalOpen(true)}
                      className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-teal-300 dark:border-teal-700 hover:bg-teal-50 text-teal-700 dark:text-teal-300 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                      <span>Upload CSV Sheet</span>
                    </button>
                  </div>
                </div>

                {/* List of Batch Questions */}
                <div className="space-y-6">
                  {batchQuestions.map((bq, qIndex) => {
                    const isMcq = bq.type === 'MCQ'
                    return (
                      <div
                        key={bq.id}
                        className="p-5 sm:p-6 rounded-3xl bg-slate-50 dark:bg-slate-900/60 border-2 border-slate-200 dark:border-slate-700 space-y-5 relative transition shadow-xs hover:border-teal-400"
                      >
                        {/* Card Header: Question Number, Format, Difficulty, Marks, Duplicate, Delete */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                          <div className="flex items-center gap-2.5">
                            <span className="w-7 h-7 rounded-full bg-teal-600 text-white text-xs font-black flex items-center justify-center shadow-xs">
                              {qIndex + 1}
                            </span>
                            <span className="text-sm font-black text-slate-800 dark:text-slate-100">
                              Question #{qIndex + 1}
                            </span>
                            <span className="text-[10px] text-slate-400 font-bold bg-white dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                              {formClass} &bull; {formSubject}
                            </span>
                          </div>

                          {/* Top Controls inside Question Header */}
                          <div className="flex items-center gap-2 flex-wrap">
                            {/* Format Selector */}
                            <select
                              value={bq.type}
                              onChange={e => {
                                const newType = e.target.value as 'MCQ' | 'T&F'
                                handleUpdateBatchField(qIndex, 'type', newType)
                                handleUpdateBatchField(qIndex, 'answerKey', newType === 'T&F' ? 'True' : 'A')
                              }}
                              className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200 outline-none cursor-pointer"
                            >
                              <option value="MCQ">Multiple Choice (MCQ)</option>
                              <option value="T&F">True &amp; False</option>
                            </select>

                            {/* Difficulty Selector */}
                            <select
                              value={bq.difficulty}
                              onChange={e => handleUpdateBatchField(qIndex, 'difficulty', e.target.value)}
                              className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200 outline-none cursor-pointer"
                            >
                              <option value="Easy">Easy</option>
                              <option value="Medium">Medium</option>
                              <option value="Hard">Hard</option>
                            </select>

                            {/* Marks Input */}
                            <div className="flex items-center gap-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2 py-1 rounded-xl">
                              <span className="text-[10px] text-slate-400 font-bold uppercase">Marks:</span>
                              <input
                                type="number"
                                min={1}
                                max={20}
                                value={bq.marks}
                                onChange={e => handleUpdateBatchField(qIndex, 'marks', parseInt(e.target.value) || 1)}
                                className="w-10 text-xs font-black text-slate-900 dark:text-white outline-none bg-transparent"
                              />
                            </div>

                            {/* Duplicate Button */}
                            <button
                              type="button"
                              onClick={() => handleDuplicateBatchQuestion(qIndex)}
                              className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                              title="Duplicate this question"
                            >
                              <Copy className="w-3.5 h-3.5 text-indigo-500" />
                              <span className="hidden sm:inline">Duplicate</span>
                            </button>

                            {/* Remove Question Button */}
                            <button
                              type="button"
                              disabled={batchQuestions.length <= 1}
                              onClick={() => handleRemoveBatchQuestion(qIndex)}
                              className={`p-1.5 rounded-xl border transition cursor-pointer ${
                                batchQuestions.length > 1
                                  ? 'bg-white dark:bg-slate-800 border-red-200 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40'
                                  : 'bg-slate-100 text-slate-300 border-slate-200 cursor-not-allowed'
                              }`}
                              title={batchQuestions.length > 1 ? 'Delete question' : 'Batch must have at least one question'}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Topic & Reference Book Inputs */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                          <div>
                            <label className="text-[10.5px] font-bold text-slate-500 block mb-1">
                              Chapter / Topic (Optional)
                            </label>
                            <input
                              type="text"
                              placeholder="e.g. Chemical Reactions, Trigonometry"
                              value={bq.topic}
                              onChange={e => handleUpdateBatchField(qIndex, 'topic', e.target.value)}
                              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-medium text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
                            />
                          </div>
                          <div>
                            <label className="text-[10.5px] font-bold text-slate-500 block mb-1">
                              Reference Book (Optional)
                            </label>
                            <input
                              type="text"
                              placeholder="e.g. NCERT Exemplar, RD Sharma"
                              value={bq.book}
                              onChange={e => handleUpdateBatchField(qIndex, 'book', e.target.value)}
                              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-medium text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
                            />
                          </div>
                        </div>

                        {/* Question Statement */}
                        <div className="space-y-1.5">
                          <label className="text-xs font-black uppercase text-slate-800 dark:text-slate-100 block">
                            Question Statement / Prompt #{qIndex + 1} *
                          </label>
                          <textarea
                            rows={2}
                            placeholder={`Enter complete question statement #${qIndex + 1} here...`}
                            value={bq.questionText}
                            onChange={e => handleUpdateBatchField(qIndex, 'questionText', e.target.value)}
                            className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white outline-none focus:border-teal-500 leading-relaxed"
                            required
                          />
                        </div>

                        {/* Options Section */}
                        {isMcq ? (
                          <div className="space-y-3 p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                              <span className="text-xs font-black uppercase text-slate-700 dark:text-slate-200">
                                Options ({bq.options.length} Options) &bull; Select Correct Answer
                              </span>

                              <button
                                type="button"
                                onClick={() => handleAddOptionToBatchQuestion(qIndex)}
                                className="px-3 py-1 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 hover:bg-teal-100 text-xs font-bold flex items-center gap-1 transition cursor-pointer self-start sm:self-auto"
                              >
                                <Plus className="w-3.5 h-3.5 text-teal-600" />
                                <span>+ Add More Option (Option {OPTION_LETTERS[bq.options.length] || 'Next'})</span>
                              </button>
                            </div>

                            {/* Options Grid */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              {bq.options.map((optVal, optIdx) => {
                                const letter = OPTION_LETTERS[optIdx] || String.fromCharCode(65 + optIdx)
                                const isCorrect = bq.answerKey === letter

                                return (
                                  <div
                                    key={optIdx}
                                    className={`p-3 rounded-2xl border transition-all ${
                                      isCorrect
                                        ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30 ring-2 ring-emerald-500/20 shadow-xs'
                                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900'
                                    }`}
                                  >
                                    <div className="flex items-center justify-between mb-2">
                                      <div className="flex items-center gap-1.5">
                                        <span className={`w-5 h-5 rounded-full text-[10px] font-black flex items-center justify-center ${
                                          isCorrect ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                                        }`}>
                                          {letter}
                                        </span>
                                        <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                                          Option {letter} {optIdx < 2 && '*'}
                                        </span>
                                      </div>

                                      <div className="flex items-center gap-1">
                                        <button
                                          type="button"
                                          onClick={() => handleUpdateBatchField(qIndex, 'answerKey', letter)}
                                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-black cursor-pointer flex items-center gap-1 transition-all ${
                                            isCorrect
                                              ? 'bg-emerald-600 text-white shadow-2xs'
                                              : 'bg-white dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                                          }`}
                                        >
                                          {isCorrect && <Check className="w-3 h-3" />}
                                          <span>{isCorrect ? 'CORRECT ANSWER' : `Set Correct (${letter})`}</span>
                                        </button>

                                        {bq.options.length > 2 && (
                                          <button
                                            type="button"
                                            onClick={() => handleRemoveOptionFromBatchQuestion(qIndex, optIdx)}
                                            className="w-5 h-5 rounded-md text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 flex items-center justify-center cursor-pointer ml-1"
                                            title="Remove this option"
                                          >
                                            <X className="w-3 h-3" />
                                          </button>
                                        )}
                                      </div>
                                    </div>

                                    <input
                                      type="text"
                                      placeholder={`Enter text for Option ${letter}...`}
                                      value={optVal}
                                      onChange={e => handleUpdateBatchOption(qIndex, optIdx, e.target.value)}
                                      className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-900 dark:text-white outline-none focus:border-teal-500"
                                    />
                                  </div>
                                )
                              })}
                            </div>

                            {/* Dedicated Separate Correct Answer Selector Row */}
                            <div className="pt-2 border-t border-slate-100 dark:border-slate-700 flex items-center gap-2 flex-wrap">
                              <span className="text-[11px] font-bold text-slate-500">Correct Answer Key:</span>
                              {bq.options.map((_, optIdx) => {
                                const letter = OPTION_LETTERS[optIdx] || String.fromCharCode(65 + optIdx)
                                const isSelected = bq.answerKey === letter
                                return (
                                  <button
                                    key={letter}
                                    type="button"
                                    onClick={() => handleUpdateBatchField(qIndex, 'answerKey', letter)}
                                    className={`px-3 py-1 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${
                                      isSelected
                                        ? 'bg-emerald-600 text-white shadow-xs scale-105'
                                        : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                                    }`}
                                  >
                                    {isSelected && <Check className="w-3 h-3" />}
                                    <span>Option {letter}</span>
                                  </button>
                                )
                              })}
                            </div>
                          </div>
                        ) : (
                          /* True / False Section */
                          <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-3">
                            <span className="text-xs font-black uppercase text-slate-700 dark:text-slate-200 block">
                              Select Correct Binary Answer
                            </span>
                            <div className="grid grid-cols-2 gap-3 max-w-sm">
                              {[
                                { key: 'True', label: 'TRUE' },
                                { key: 'False', label: 'FALSE' },
                              ].map(tf => {
                                const isSelected = bq.answerKey === tf.key
                                return (
                                  <button
                                    key={tf.key}
                                    type="button"
                                    onClick={() => handleUpdateBatchField(qIndex, 'answerKey', tf.key)}
                                    className={`p-3 rounded-xl border-2 text-center cursor-pointer transition-all ${
                                      isSelected
                                        ? 'border-emerald-500 bg-emerald-50 text-emerald-800 font-black shadow-xs'
                                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300'
                                    }`}
                                  >
                                    <span className="text-sm font-black block">{tf.label}</span>
                                    <span className="text-[10px] text-slate-400 mt-0.5 block">
                                      {isSelected ? '✓ Correct Answer' : 'Click to select'}
                                    </span>
                                  </button>
                                )
                              })}
                            </div>
                          </div>
                        )}

                        {/* Explanation */}
                        <div>
                          <label className="text-[10.5px] font-bold text-slate-500 block mb-1">
                            Solution Explanation &amp; Rationale (Optional)
                          </label>
                          <input
                            type="text"
                            placeholder="Explain why this answer is correct..."
                            value={bq.explanation}
                            onChange={e => handleUpdateBatchField(qIndex, 'explanation', e.target.value)}
                            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-medium text-xs text-slate-900 dark:text-white outline-none focus:border-teal-500"
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* Large + Add Another Question Button */}
                <button
                  type="button"
                  onClick={handleAddBatchQuestion}
                  className="w-full py-4 rounded-3xl border-2 border-dashed border-teal-300 dark:border-teal-700 bg-teal-50/40 dark:bg-teal-950/20 hover:bg-teal-50 text-teal-700 dark:text-teal-300 font-black text-sm flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <Plus className="w-5 h-5 text-teal-600" />
                  <span>+ Add Another Question to Batch (Question #{batchQuestions.length + 1})</span>
                </button>

                {/* Batch Action Buttons Footer */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-700">
                  <div className="text-xs text-slate-500 font-medium">
                    Saving to folder: <strong className="text-teal-600 font-black">{formClass} &rarr; {formSubject}</strong> &bull; {batchQuestions.length} draft questions
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-auto">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingQuestion(null)
                        setView('list')
                      }}
                      className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 font-bold text-xs cursor-pointer"
                    >
                      Cancel
                    </button>

                    <button
                      type="button"
                      onClick={handleSaveAllBatchQuestions}
                      className="px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-black text-xs shadow-md transition flex items-center gap-2 cursor-pointer"
                    >
                      <CheckCircle className="w-4 h-4" />
                      <span>Save All {batchQuestions.length} Questions to Bank</span>
                    </button>
                  </div>
                </div>

              </div>
            )}

          </div>
        </div>
      ) : (
        /* ─── FOLDER EXPLORER & LIST VIEW ─── */
        <div className="space-y-6">

          {/* Breadcrumbs & View Toggle Bar */}
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
            
            {/* Folder Breadcrumbs */}
            <div className="flex items-center gap-1.5 text-xs flex-wrap">
              <button
                type="button"
                onClick={() => {
                  setActiveFolderClass(null)
                  setActiveFolderSubject(null)
                }}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                  !activeFolderClass ? 'bg-teal-50 text-teal-700 border border-teal-200' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Folder className="w-3.5 h-3.5 text-teal-600" />
                <span>All Classes</span>
              </button>

              {activeFolderClass && (
                <>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                  <button
                    type="button"
                    onClick={() => setActiveFolderSubject(null)}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                      activeFolderClass && !activeFolderSubject ? 'bg-teal-50 text-teal-700 border border-teal-200' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <FolderOpen className="w-3.5 h-3.5 text-indigo-600" />
                    <span>{activeFolderClass}</span>
                  </button>
                </>
              )}

              {activeFolderClass && activeFolderSubject && (
                <>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                  <span className="flex items-center gap-1 px-2.5 py-1 rounded-lg font-black bg-teal-50 text-teal-800 border border-teal-200">
                    <BookOpen className="w-3.5 h-3.5 text-teal-600" />
                    <span>{activeFolderSubject}</span>
                    <span className="ml-1 text-[10px] bg-teal-200/60 px-1.5 py-0.2 rounded-full">
                      {currentFolderQuestions.length}
                    </span>
                  </span>
                </>
              )}
            </div>

            {/* View Mode & Search Bar */}
            <div className="flex items-center gap-2 flex-wrap">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search questions, topics..."
                  className="pl-8.5 pr-3 py-1.5 w-52 sm:w-60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 focus:outline-teal-500 font-medium"
                />
              </div>

              {/* Toggle: Folder Explorer vs Flat Table */}
              <div className="flex items-center p-0.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => setDisplayMode('folders')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                    displayMode === 'folders' ? 'bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-300 shadow-2xs' : 'text-slate-500'
                  }`}
                >
                  Folder Tree
                </button>
                <button
                  type="button"
                  onClick={() => setDisplayMode('table')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                    displayMode === 'table' ? 'bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-300 shadow-2xs' : 'text-slate-500'
                  }`}
                >
                  All List
                </button>
              </div>
            </div>

          </div>

          {/* ─── DISPLAY MODE 1: FOLDER-WISE EXPLORER (Class -> Subject -> Questions) ─── */}
          {displayMode === 'folders' && (
            <div className="space-y-6">

              {/* LEVEL 1: ALL CLASS FOLDERS */}
              {!activeFolderClass && (
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                        <Folder className="w-4 h-4 text-teal-600" />
                        <span>Select Class Folder to Browse Questions</span>
                      </h2>
                      <p className="text-xs text-slate-400 font-medium">
                        Showing classes added in this institute ({instituteClasses.length} active classes)
                      </p>
                    </div>

                    <Link
                      href="/institute/masters/classes"
                      className="px-3 py-1.5 rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50/70 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 hover:bg-teal-100 text-xs font-bold flex items-center gap-1.5 self-start sm:self-auto transition shadow-2xs"
                      title="Add or edit classes in Masters > Classes"
                    >
                      <Plus className="w-3.5 h-3.5 text-teal-600" />
                      <span>Manage Institute Classes</span>
                    </Link>
                  </div>

                  {instituteClasses.length === 0 ? (
                    <div className="p-8 text-center bg-white dark:bg-slate-800 rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 space-y-3">
                      <Folder className="w-10 h-10 text-slate-300 mx-auto" />
                      <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">No classes configured for this institute</h3>
                      <p className="text-xs text-slate-400">Add classes in Masters to organize question bank by class and subject.</p>
                      <Link
                        href="/institute/masters/classes"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold hover:bg-teal-700"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Class in Masters</span>
                      </Link>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {instituteClasses.map(clsName => {
                        const subjectsMap = folderTree[clsName] || {}
                        const subjectKeys = Object.keys(subjectsMap)
                        const qCount = subjectKeys.reduce((sum, sKey) => sum + subjectsMap[sKey].length, 0)

                        return (
                          <div
                            key={clsName}
                            onClick={() => {
                              setActiveFolderClass(clsName)
                              setActiveFolderSubject(null)
                            }}
                            className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-teal-400 dark:hover:border-teal-600 rounded-3xl p-5 shadow-xs hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between"
                          >
                            <div className="space-y-3">
                              <div className="flex items-center justify-between">
                                <div className="w-10 h-10 rounded-2xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 flex items-center justify-center font-black text-sm group-hover:scale-105 transition-transform">
                                  <Folder className="w-5 h-5" />
                                </div>
                                <span className={`text-xs px-2.5 py-0.5 rounded-full font-black ${
                                  qCount > 0 
                                    ? 'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300 border border-teal-200 dark:border-teal-800'
                                    : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                                }`}>
                                  {qCount} Questions
                                </span>
                              </div>

                              <div>
                                <h3 className="text-base font-black text-slate-900 dark:text-white group-hover:text-teal-600 transition-colors">
                                  {clsName}
                                </h3>
                                <p className="text-xs text-slate-400 font-medium">
                                  {subjectKeys.length > 0 ? `${subjectKeys.length} subjects configured` : 'No questions yet'}
                                </p>
                              </div>

                              {/* Subject preview chips */}
                              {subjectKeys.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 pt-1">
                                  {subjectKeys.slice(0, 3).map(s => (
                                    <span key={s} className="px-2 py-0.5 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10.5px] font-bold text-slate-600 dark:text-slate-300 truncate max-w-[140px]">
                                      {s} ({subjectsMap[s].length})
                                    </span>
                                  ))}
                                  {subjectKeys.length > 3 && (
                                    <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-700 text-[10px] font-bold">
                                      +{subjectKeys.length - 3} more
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>

                            <div className="pt-4 border-t border-slate-100 dark:border-slate-700/60 mt-4 flex items-center justify-between text-xs font-bold text-teal-600 group-hover:underline">
                              <span>Open Subject Folders</span>
                              <ArrowRight className="w-3.5 h-3.5 transform group-hover:translate-x-1 transition-transform" />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* LEVEL 2: INSIDE A CLASS -> SHOW SUBJECT FOLDERS */}
              {activeFolderClass && !activeFolderSubject && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveFolderClass(null)}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 cursor-pointer"
                        title="Back to all classes"
                      >
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                      <h2 className="text-sm font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                        <FolderOpen className="w-4 h-4 text-indigo-600" />
                        <span>{activeFolderClass} &rarr; Choose Subject Folder</span>
                      </h2>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        href="/institute/masters/subjects"
                        className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 text-xs font-bold flex items-center gap-1"
                        title="Manage subjects in Masters"
                      >
                        <BookOpen className="w-3.5 h-3.5 text-slate-500" />
                        <span>Manage Subjects</span>
                      </Link>

                      <button
                        type="button"
                        onClick={() => handleOpenAddInFolder(activeFolderClass)}
                        className="px-3.5 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Question in {activeFolderClass}</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {getInstituteSubjectsForClass(activeFolderClass, questions).map(subj => {
                      const qList = (folderTree[activeFolderClass] && folderTree[activeFolderClass][subj]) || []
                      const count = qList.length

                      return (
                        <div
                          key={subj}
                          onClick={() => setActiveFolderSubject(subj)}
                          className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-teal-400 rounded-3xl p-5 shadow-xs hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between"
                        >
                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 flex items-center justify-center font-black group-hover:scale-105 transition-transform">
                                <BookOpen className="w-5 h-5" />
                              </div>
                              <span className={`text-xs px-2.5 py-0.5 rounded-full font-black ${
                                count > 0 ? 'bg-teal-50 text-teal-700 border border-teal-200' : 'bg-slate-100 text-slate-400'
                              }`}>
                                {count} Questions
                              </span>
                            </div>

                            <div>
                              <h3 className="text-base font-black text-slate-900 dark:text-white group-hover:text-teal-600 transition-colors">
                                {subj}
                              </h3>
                              <p className="text-xs text-slate-400 font-medium">
                                {activeFolderClass} &bull; Curriculum Unit
                              </p>
                            </div>
                          </div>

                          <div className="pt-4 border-t border-slate-100 dark:border-slate-700/60 mt-4 flex items-center justify-between text-xs font-bold text-teal-600 group-hover:underline">
                            <span>Browse Questions</span>
                            <ArrowRight className="w-3.5 h-3.5 transform group-hover:translate-x-1 transition-transform" />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* LEVEL 3: INSIDE A SUBJECT FOLDER -> SHOW QUESTIONS */}
              {activeFolderClass && activeFolderSubject && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveFolderSubject(null)}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 text-slate-500 cursor-pointer"
                        title="Back to subject folders"
                      >
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                      <div>
                        <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                          <span>{activeFolderSubject}</span>
                          <span className="text-xs bg-teal-50 text-teal-700 px-2 py-0.5 rounded-full font-bold">
                            {currentFolderQuestions.length} Questions
                          </span>
                        </h2>
                        <p className="text-xs text-slate-400 font-medium">
                          {activeFolderClass} &bull; Question Bank Folder
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenAddInFolder(activeFolderClass, activeFolderSubject)}
                        className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95"
                      >
                        <Plus className="w-4 h-4" />
                        <span>+ Add Question to {activeFolderSubject}</span>
                      </button>
                    </div>
                  </div>

                  {/* Question Cards List */}
                  {currentFolderQuestions.length === 0 ? (
                    <div className="bg-white dark:bg-slate-800 rounded-3xl p-12 text-center border border-slate-200 dark:border-slate-700 space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-700 text-slate-400 mx-auto flex items-center justify-center">
                        <BookOpen className="w-6 h-6" />
                      </div>
                      <h3 className="text-sm font-black text-slate-700 dark:text-slate-200">
                        No Questions in {activeFolderClass} &gt; {activeFolderSubject}
                      </h3>
                      <p className="text-xs text-slate-400 max-w-sm mx-auto">
                        Add verified curriculum questions or upload questions via sheet for this subject folder.
                      </p>
                      <button
                        type="button"
                        onClick={() => handleOpenAddInFolder(activeFolderClass, activeFolderSubject)}
                        className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add First Question</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {currentFolderQuestions.map((q, qIdx) => {
                        const opts = getQuestionOptions(q)
                        const isSelected = selectedIds.includes(q.id)

                        return (
                          <div
                            key={q.id}
                            className={`bg-white dark:bg-slate-800 rounded-2xl border transition-all p-4 sm:p-5 shadow-2xs space-y-3 ${
                              isSelected
                                ? 'border-teal-500 ring-2 ring-teal-500/10'
                                : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
                            }`}
                          >
                            {/* Card Header */}
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-start gap-3">
                                <span className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 font-black text-xs flex items-center justify-center shrink-0 mt-0.5">
                                  {qIdx + 1}
                                </span>
                                <div>
                                  <div className="flex items-center gap-2 flex-wrap mb-1">
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-teal-50 text-teal-700 border border-teal-200">
                                      {q.type}
                                    </span>
                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                      q.difficulty === 'Easy' ? 'bg-emerald-50 text-emerald-700' :
                                      q.difficulty === 'Medium' ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-700'
                                    }`}>
                                      {q.difficulty}
                                    </span>
                                    <span className="text-[10px] font-mono text-slate-400">
                                      {q.marks} {q.marks === 1 ? 'Mark' : 'Marks'}
                                    </span>
                                    {q.topic && (
                                      <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                                        Topic: {q.topic}
                                      </span>
                                    )}
                                  </div>
                                  <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-relaxed">
                                    {q.questionText}
                                  </h4>
                                </div>
                              </div>

                              {/* Action Buttons */}
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => setPreviewQuestion(q)}
                                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-teal-600 cursor-pointer"
                                  title="View Full Preview"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    handleOpenEdit(q)
                                    setView('add')
                                  }}
                                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-blue-600 cursor-pointer"
                                  title="Edit Question"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDelete(q.id)}
                                  className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600 cursor-pointer"
                                  title="Delete Question"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {/* Options Grid */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-9">
                              {opts.map((opt, oIdx) => {
                                const oLetter = OPTION_LETTERS[oIdx] || String.fromCharCode(65 + oIdx)
                                const isCorrect = q.type === 'T&F' 
                                  ? q.answerKey.toLowerCase() === opt.toLowerCase()
                                  : q.answerKey === oLetter

                                return (
                                  <div
                                    key={oIdx}
                                    className={`px-3 py-2 rounded-xl text-xs flex items-center justify-between gap-2 border ${
                                      isCorrect
                                        ? 'bg-emerald-50/70 text-emerald-900 border-emerald-300 font-black shadow-2xs'
                                        : 'bg-slate-50/70 text-slate-700 border-slate-200 font-medium'
                                    }`}
                                  >
                                    <div className="flex items-center gap-2 truncate">
                                      <span className={`w-4 h-4 rounded-full text-[10px] font-black flex items-center justify-center shrink-0 ${
                                        isCorrect ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700'
                                      }`}>
                                        {oLetter}
                                      </span>
                                      <span className="truncate">{opt}</span>
                                    </div>

                                    {isCorrect && (
                                      <span className="text-[9.5px] font-black px-1.5 py-0.2 bg-emerald-600 text-white rounded-md shrink-0">
                                        ✓ Answer
                                      </span>
                                    )}
                                  </div>
                                )
                              })}
                            </div>

                            {/* Solution Explanation if present */}
                            {q.explanation && (
                              <div className="ml-9 p-2.5 rounded-xl bg-slate-50 text-[11px] text-slate-600 border border-slate-200 flex items-start gap-1.5">
                                <HelpCircle className="w-3.5 h-3.5 text-teal-600 shrink-0 mt-0.5" />
                                <div>
                                  <strong className="text-slate-800">Explanation: </strong>
                                  <span>{q.explanation}</span>
                                </div>
                              </div>
                            )}

                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}

            </div>
          )}

          {/* ─── DISPLAY MODE 2: FLAT ALL QUESTIONS TABLE VIEW ─── */}
          {displayMode === 'table' && (
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-black text-slate-900 dark:text-white">
                    All Questions Table ({currentFolderQuestions.length})
                  </h2>
                  <p className="text-xs text-slate-400 font-medium">
                    Complete question list across all class and subject folders
                  </p>
                </div>

                {selectedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={handleBulkDelete}
                    className="px-3 py-1.5 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Selected ({selectedIds.length})</span>
                  </button>
                )}
              </div>

              <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700">
                <table className="w-full text-xs text-left border-collapse">
                  <thead className="bg-slate-50 dark:bg-slate-900 font-black text-slate-600 text-[11px] uppercase tracking-wider border-b border-slate-200">
                    <tr>
                      <th className="p-3 w-10">
                        <input
                          type="checkbox"
                          checked={selectedIds.length > 0 && selectedIds.length === currentFolderQuestions.length}
                          onChange={handleSelectAll}
                          className="w-3.5 h-3.5 rounded text-teal-600 cursor-pointer"
                        />
                      </th>
                      <th className="p-3">Class &amp; Subject</th>
                      <th className="p-3 min-w-[300px]">Question Statement</th>
                      <th className="p-3">Type</th>
                      <th className="p-3">Correct Answer</th>
                      <th className="p-3">Marks</th>
                      <th className="p-3 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {currentFolderQuestions.map(q => {
                      const isSelected = selectedIds.includes(q.id)

                      return (
                        <tr key={q.id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="p-3">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelect(q.id)}
                              className="w-3.5 h-3.5 rounded text-teal-600 cursor-pointer"
                            />
                          </td>
                          <td className="p-3 whitespace-nowrap">
                            <div className="font-bold text-slate-800">{q.className}</div>
                            <div className="text-[11px] text-teal-700 font-semibold">{q.subject}</div>
                          </td>
                          <td className="p-3">
                            <div className="font-bold text-slate-900 line-clamp-2">{q.questionText}</div>
                            {q.topic && (
                              <span className="text-[10px] text-slate-400">Topic: {q.topic}</span>
                            )}
                          </td>
                          <td className="p-3 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-teal-50 text-teal-700 border border-teal-200">
                              {q.type}
                            </span>
                          </td>
                          <td className="p-3 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded-md text-[11px] font-black bg-emerald-50 text-emerald-800 border border-emerald-200">
                              {q.answerKey} - {q.answer}
                            </span>
                          </td>
                          <td className="p-3 font-mono font-bold text-slate-700 whitespace-nowrap">
                            {q.marks}
                          </td>
                          <td className="p-3 text-center whitespace-nowrap">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() => setPreviewQuestion(q)}
                                className="p-1 rounded hover:bg-slate-100 text-slate-400 hover:text-teal-600 cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  handleOpenEdit(q)
                                  setView('add')
                                }}
                                className="p-1 rounded hover:bg-slate-100 text-slate-400 hover:text-blue-600 cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(q.id)}
                                className="p-1 rounded hover:bg-red-50 text-slate-400 hover:text-red-600 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </div>
      )}

      {/* ─── MODAL 1: SPREADSHEET / SHEET UPLOAD MODAL ─── */}
      {sheetUploadModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800">
            
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center font-black">
                  <FileSpreadsheet className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">
                    Bulk Upload Questions via Sheet (CSV / Excel)
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Import multiple curriculum questions directly mapped to Class &amp; Subject folders
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSheetUploadModalOpen(false)
                  setParsedSheetQuestions([])
                  setSheetFileName('')
                }}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-5 text-xs">
              
              {/* Step 1: Download Format */}
              <div className="p-4 rounded-2xl bg-teal-50/70 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 flex items-center justify-between gap-3">
                <div>
                  <div className="font-black text-teal-900 dark:text-teal-200">
                    1. Download the Standard Questions Sheet Template
                  </div>
                  <p className="text-[11px] text-teal-700 dark:text-teal-400 mt-0.5">
                    Pre-formatted columns: Class, Subject, Question, Type, Option A-E, Correct Key, Difficulty, Marks, Explanation
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleDownloadSampleSheet}
                  className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs flex items-center gap-1.5 shrink-0 cursor-pointer shadow-xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download .CSV</span>
                </button>
              </div>

              {/* Step 2: File Upload Dropzone */}
              <div className="space-y-2">
                <span className="font-bold text-slate-700 dark:text-slate-300 block">
                  2. Select your filled Questions Sheet (.csv)
                </span>

                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-teal-500 rounded-2xl p-6 text-center cursor-pointer bg-slate-50 dark:bg-slate-900/40 hover:bg-teal-50/20 transition-all space-y-2"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv, text/csv, .txt"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <div className="w-10 h-10 rounded-2xl bg-white dark:bg-slate-800 text-teal-600 mx-auto flex items-center justify-center shadow-xs">
                    <Upload className="w-5 h-5" />
                  </div>
                  <div className="font-bold text-slate-800 dark:text-slate-200">
                    {sheetFileName ? sheetFileName : 'Click to Browse or Drag & Drop Question Sheet'}
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Supports .CSV files exported from Excel, Google Sheets, or Numbers
                  </p>
                </div>
              </div>

              {/* Step 3: Parsed Questions Preview */}
              {parsedSheetQuestions.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-700 dark:text-slate-200">
                      3. Preview Parsed Questions ({parsedSheetQuestions.length})
                    </span>
                    <span className="text-[11px] text-emerald-600 font-bold">
                      ✓ Ready to Import
                    </span>
                  </div>

                  <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 divide-y divide-slate-100 text-[11px]">
                    {parsedSheetQuestions.map((pq, idx) => (
                      <div key={idx} className="p-2.5 flex items-start justify-between gap-2 bg-white dark:bg-slate-800">
                        <div>
                          <span className="font-black text-slate-800 dark:text-slate-100">
                            {idx + 1}. {pq.questionText}
                          </span>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            {pq.className} &bull; {pq.subject} &bull; Answer: <strong className="text-emerald-600 font-mono">{pq.answerKey}</strong>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded text-[9.5px] font-bold bg-teal-50 text-teal-700 shrink-0">
                          {pq.type}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setSheetUploadModalOpen(false)
                  setParsedSheetQuestions([])
                  setSheetFileName('')
                }}
                className="px-4 py-2 rounded-xl text-slate-500 hover:bg-slate-100 text-xs font-bold cursor-pointer"
              >
                Close
              </button>

              <button
                type="button"
                disabled={parsedSheetQuestions.length === 0}
                onClick={handleCommitImportSheet}
                className={`px-5 py-2 rounded-xl text-xs font-black transition flex items-center gap-1.5 cursor-pointer ${
                  parsedSheetQuestions.length > 0
                    ? 'bg-teal-600 hover:bg-teal-700 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                }`}
              >
                <Check className="w-4 h-4" />
                <span>Import {parsedSheetQuestions.length} Questions</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ─── MODAL 2: QUESTION FULL PREVIEW MODAL ─── */}
      {previewQuestion && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-xl w-full flex flex-col shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-teal-50 text-teal-700 border border-teal-200">
                  {previewQuestion.type}
                </span>
                <span className="text-xs font-bold text-slate-500">
                  {previewQuestion.className} &bull; {previewQuestion.subject}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPreviewQuestion(null)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-relaxed">
                {previewQuestion.questionText}
              </h3>

              <div className="space-y-2">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Options:</span>
                {getQuestionOptions(previewQuestion).map((opt, idx) => {
                  const letter = OPTION_LETTERS[idx] || String.fromCharCode(65 + idx)
                  const isCorrect = previewQuestion.type === 'T&F'
                    ? previewQuestion.answerKey.toLowerCase() === opt.toLowerCase()
                    : previewQuestion.answerKey === letter

                  return (
                    <div
                      key={idx}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                        isCorrect
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-900 font-bold shadow-2xs'
                          : 'border-slate-200 bg-slate-50 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className={`w-5 h-5 rounded-full text-[10px] font-black flex items-center justify-center ${
                          isCorrect ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
                        }`}>
                          {letter}
                        </span>
                        <span>{opt}</span>
                      </div>
                      {isCorrect && (
                        <span className="text-[10px] font-black px-2 py-0.5 rounded bg-emerald-600 text-white">
                          ✓ Correct Answer
                        </span>
                      )}
                    </div>
                  )
                })}
              </div>

              {previewQuestion.explanation && (
                <div className="p-3 rounded-xl bg-teal-50 border border-teal-200 text-[11px] text-teal-800">
                  <strong>Explanation: </strong>{previewQuestion.explanation}
                </div>
              )}
            </div>

            <div className="p-4 border-t border-slate-200 bg-white flex justify-end">
              <button
                type="button"
                onClick={() => setPreviewQuestion(null)}
                className="px-4 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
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
