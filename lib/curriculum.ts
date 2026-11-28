export interface CurriculumQuestion {
  id: number
  className: string
  section?: string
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

export interface StudentProfile {
  admissionNo: string
  rollNo?: string
  name: string
  fatherName?: string
  dob?: string
  className?: string
  section?: string
  gender?: string
  avatar?: string
}

// ── CLASS TO SUBJECTS MAPPINGS ──
export const CLASS_SUBJECTS_MAP: Record<string, string[]> = {
  'Class I': ['Hindi', 'English', 'Mathematics', 'Environmental Studies (EVS)', 'Drawing / Art', 'General Knowledge'],
  'Class II': ['Hindi', 'English', 'Mathematics', 'Environmental Studies (EVS)', 'Drawing / Art', 'General Knowledge'],
  'Class III': ['Hindi', 'English', 'Mathematics', 'Environmental Studies (EVS)', 'Computer Science', 'General Knowledge'],
  'Class IV': ['Hindi', 'English', 'Mathematics', 'Environmental Studies (EVS)', 'Computer Science', 'General Knowledge'],
  'Class V': ['Hindi', 'English', 'Mathematics', 'General Science', 'Social Studies', 'Computer Science', 'Moral Science'],
  'Class VI': ['Hindi', 'English', 'Mathematics', 'Science', 'Social Science', 'Sanskrit', 'Computer Science'],
  'Class VII': ['Hindi', 'English', 'Mathematics', 'Science', 'Social Science', 'Sanskrit', 'Computer Science'],
  'Class VIII': ['Hindi', 'English', 'Mathematics', 'Science', 'Social Science', 'Sanskrit', 'Computer Science'],
  'Class IX': ['Mathematics', 'Science', 'Social Science', 'English Language & Literature', 'Hindi Course A', 'Information Technology (IT)'],
  'Class X': ['Mathematics', 'Science', 'Social Science', 'English Language & Literature', 'Hindi Course A', 'Information Technology (IT)'],
  'Class XI': ['Physics', 'Chemistry', 'Mathematics', 'Biology', 'English Core', 'Accountancy', 'Business Studies', 'Economics', 'Computer Science'],
  'Class XII': ['Physics', 'Chemistry', 'Mathematics', 'Biology', 'English Core', 'Accountancy', 'Business Studies', 'Economics', 'Computer Science']
}

export const ALL_CLASSES = Object.keys(CLASS_SUBJECTS_MAP)

export function getSubjectsForClass(className: string): string[] {
  if (!className) return ['Hindi', 'English', 'Mathematics', 'Science']
  if (CLASS_SUBJECTS_MAP[className]) return CLASS_SUBJECTS_MAP[className]
  
  // Fuzzy match (e.g. "Class 10" -> "Class X", "Class 5" -> "Class V")
  const num = className.replace(/[^0-9]/g, '')
  if (num) {
    const numMap: Record<string, string> = {
      '1': 'Class I', '2': 'Class II', '3': 'Class III', '4': 'Class IV',
      '5': 'Class V', '6': 'Class VI', '7': 'Class VII', '8': 'Class VIII',
      '9': 'Class IX', '10': 'Class X', '11': 'Class XI', '12': 'Class XII'
    }
    if (numMap[num] && CLASS_SUBJECTS_MAP[numMap[num]]) {
      return CLASS_SUBJECTS_MAP[numMap[num]]
    }
  }

  const normalized = className.trim().toLowerCase()
  for (const [key, list] of Object.entries(CLASS_SUBJECTS_MAP)) {
    if (key.toLowerCase() === normalized) return list
  }

  return ['Hindi', 'English', 'Mathematics', 'Science', 'Social Science', 'Computer Science']
}

export function isClassMatch(a?: string, b?: string): boolean {
  if (!a || !b) return false
  const strA = a.trim().toLowerCase()
  const strB = b.trim().toLowerCase()
  if (strA === strB) return true
  const numA = strA.replace(/[^0-9]/g, '')
  const numB = strB.replace(/[^0-9]/g, '')
  if (numA && numB && numA === numB) return true
  const romanMap: Record<string, string> = {
    '1': 'i', '2': 'ii', '3': 'iii', '4': 'iv', '5': 'v',
    '6': 'vi', '7': 'vii', '8': 'viii', '9': 'ix', '10': 'x',
    '11': 'xi', '12': 'xii'
  }
  if (numA && romanMap[numA] && (strB === `class ${romanMap[numA]}` || strB === romanMap[numA] || strB.endsWith(` ${romanMap[numA]}`))) return true
  if (numB && romanMap[numB] && (strA === `class ${romanMap[numB]}` || strA === romanMap[numB] || strA.endsWith(` ${romanMap[numB]}`))) return true
  return false
}

// ── COMPREHENSIVE INITIAL QUESTIONS ALIGNED BY CLASS & SUBJECT ──
export const INITIAL_CURRICULUM_QUESTIONS: CurriculumQuestion[] = [
  // Class 1 English Questions (15 Questions)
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
    option1: 'True',
    option2: 'False',
    answer: 'True',
    answerKey: 'True',
    explanation: 'There are exactly 26 letters in the English alphabet, from A to Z.',
    createdAt: '28/11/2026\n11:10 AM'
  },
  // Class X Questions
  {
    id: 101,
    className: 'Class X',
    section: 'Section A',
    subject: 'Mathematics',
    book: 'NCERT Exemplar',
    topic: 'Quadratic Equations',
    type: 'MCQ',
    difficulty: 'Medium',
    marks: 4,
    questionText: 'If a quadratic equation ax² + bx + c = 0 has two equal real roots, what is the value of the discriminant (D = b² - 4ac)?',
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
    book: 'NCERT Science',
    topic: 'Control and Coordination',
    type: 'MCQ',
    difficulty: 'Easy',
    marks: 4,
    questionText: 'Which endocrine hormone is responsible for regulating blood glucose levels in humans?',
    option1: 'Insulin',
    option2: 'Thyroxine',
    option3: 'Adrenaline',
    option4: 'Growth Hormone',
    answer: 'Insulin',
    answerKey: 'A',
    explanation: 'Insulin is secreted by beta cells of the pancreas and facilitates cellular uptake of blood glucose.',
    createdAt: '25/11/2026\n11:15 AM'
  },
  {
    id: 103,
    className: 'Class X',
    section: 'Section A',
    subject: 'Social Science',
    book: 'Democratic Politics II',
    topic: 'Federalism',
    type: 'MCQ',
    difficulty: 'Medium',
    marks: 4,
    questionText: 'Which organ of the government is considered the guardian of the Indian Constitution and arbiter in federal disputes?',
    option1: 'Supreme Court of India',
    option2: 'Parliament of India',
    option3: 'Prime Minister Office',
    option4: 'President of India',
    answer: 'Supreme Court of India',
    answerKey: 'A',
    explanation: 'The Supreme Court of India exercises original jurisdiction to resolve inter-state and union-state federal disputes.',
    createdAt: '25/11/2026\n03:10 PM'
  },
  {
    id: 104,
    className: 'Class X',
    section: 'Section B',
    subject: 'English Language & Literature',
    book: 'First Flight',
    topic: 'A Letter to God',
    type: 'MCQ',
    difficulty: 'Easy',
    marks: 4,
    questionText: 'What destroyed Lencho’s corn fields in the chapter "A Letter to God"?',
    option1: 'A heavy downpour of hailstones',
    option2: 'A severe plague of locusts',
    option3: 'A devastating summer drought',
    option4: 'A flash flood from the valley river',
    answer: 'A heavy downpour of hailstones',
    answerKey: 'A',
    explanation: 'A destructive hailstorm lasted an hour and completely wiped out Lencho’s ripe corn crops.',
    createdAt: '25/11/2026\n01:45 PM'
  },
  {
    id: 105,
    className: 'Class X',
    section: 'Section A',
    subject: 'Hindi Course A',
    book: 'Kshitij Bhag 2',
    topic: 'Netaji Ka Chashma',
    type: 'MCQ',
    difficulty: 'Easy',
    marks: 4,
    questionText: 'नेताजी की मूर्ति पर चश्मा कौन बदलता था?',
    option1: 'कैप्टन चश्मेवाला',
    option2: 'हालदार साहब',
    option3: 'पानवाला',
    option4: 'मास्टर मोतीलाल',
    answer: 'कैप्टन चश्मेवाला',
    answerKey: 'A',
    explanation: 'देशभक्त कैप्टन चश्मेवाला नेताजी की बिना चश्मे वाली मूर्ति पर अपनी ओर से चश्मा पहना देता था।',
    createdAt: '26/11/2026\n09:30 AM'
  },
  {
    id: 106,
    className: 'Class X',
    section: 'Section A',
    subject: 'Information Technology (IT)',
    book: 'CBSE IT 402',
    topic: 'Relational Database (RDBMS)',
    type: 'MCQ',
    difficulty: 'Medium',
    marks: 4,
    questionText: 'Which key uniquely identifies each record in a relational database table?',
    option1: 'Primary Key',
    option2: 'Foreign Key',
    option3: 'Candidate Key',
    option4: 'Composite Key',
    answer: 'Primary Key',
    answerKey: 'A',
    explanation: 'A Primary Key uniquely identifies each row/record in a table and cannot contain NULL values.',
    createdAt: '26/11/2026\n10:15 AM'
  },

  // Class VIII Questions
  {
    id: 201,
    className: 'Class VIII',
    section: 'Section A',
    subject: 'Mathematics',
    book: 'NCERT Mathematics',
    topic: 'Squares and Square Roots',
    type: 'MCQ',
    difficulty: 'Easy',
    marks: 4,
    questionText: 'What is the square root of 576?',
    option1: '24',
    option2: '22',
    option3: '26',
    option4: '28',
    answer: '24',
    answerKey: 'A',
    explanation: '24 × 24 = 576. Therefore, the square root of 576 is 24.',
    createdAt: '25/11/2026\n02:00 PM'
  },
  {
    id: 202,
    className: 'Class VIII',
    section: 'Section A',
    subject: 'Science',
    book: 'NCERT Science',
    topic: 'Cell - Structure and Functions',
    type: 'MCQ',
    difficulty: 'Easy',
    marks: 4,
    questionText: 'Which organelle is universally known as the powerhouse of the cell?',
    option1: 'Mitochondria',
    option2: 'Ribosome',
    option3: 'Nucleus',
    option4: 'Endoplasmic Reticulum',
    answer: 'Mitochondria',
    answerKey: 'A',
    explanation: 'Mitochondria produce ATP through cellular respiration, powering the biological activities of the cell.',
    createdAt: '26/11/2026\n01:20 PM'
  },
  {
    id: 203,
    className: 'Class VIII',
    section: 'Section A',
    subject: 'Social Science',
    book: 'Our Pasts - III',
    topic: 'Revolt of 1857',
    type: 'MCQ',
    difficulty: 'Medium',
    marks: 4,
    questionText: 'Who was proclaimed the leader and Emperor of India during the Great Revolt of 1857?',
    option1: 'Bahadur Shah Zafar',
    option2: 'Nana Saheb',
    option3: 'Rani Lakshmibai',
    option4: 'Mangal Pandey',
    answer: 'Bahadur Shah Zafar',
    answerKey: 'A',
    explanation: 'The sepoys rallied at the Red Fort in Delhi and proclaimed the Mughal Emperor Bahadur Shah Zafar as the symbolic leader.',
    createdAt: '26/11/2026\n02:40 PM'
  },

  // Class V Questions
  {
    id: 301,
    className: 'Class V',
    section: 'Section A',
    subject: 'Mathematics',
    book: 'Math-Magic',
    topic: 'Fractions',
    type: 'MCQ',
    difficulty: 'Easy',
    marks: 4,
    questionText: 'What is the sum of 1/4 and 2/4?',
    option1: '3/4',
    option2: '3/8',
    option3: '1/2',
    option4: '1/4',
    answer: '3/4',
    answerKey: 'A',
    explanation: 'With identical denominators, add numerators: 1/4 + 2/4 = (1 + 2)/4 = 3/4.',
    createdAt: '26/11/2026\n11:30 AM'
  },
  {
    id: 302,
    className: 'Class V',
    section: 'Section A',
    subject: 'General Science',
    book: 'Looking Around',
    topic: 'Digestive System',
    type: 'T&F',
    difficulty: 'Easy',
    marks: 4,
    questionText: 'Digestion of food in the human body begins in the mouth with the help of saliva.',
    option1: 'True',
    option2: 'False',
    answer: 'True',
    answerKey: 'True',
    explanation: 'Salivary amylase begins breaking down complex starches into sugars right inside the oral cavity.',
    createdAt: '26/11/2026\n12:15 PM'
  },

  // Class I Questions
  {
    id: 401,
    className: 'Class I',
    section: 'Section A',
    subject: 'Mathematics',
    book: 'Joyful Mathematics',
    topic: 'Addition',
    type: 'MCQ',
    difficulty: 'Easy',
    marks: 4,
    questionText: 'What is 5 + 3?',
    option1: '8',
    option2: '7',
    option3: '9',
    option4: '6',
    answer: '8',
    answerKey: 'A',
    explanation: 'Counting forward 3 steps from 5 gives 8.',
    createdAt: '27/11/2026\n08:30 AM'
  },
  {
    id: 402,
    className: 'Class I',
    section: 'Section A',
    subject: 'Environmental Studies (EVS)',
    book: 'My Wonderful World',
    topic: 'Plants and Animals',
    type: 'MCQ',
    difficulty: 'Easy',
    marks: 4,
    questionText: 'Which animal gives us milk?',
    option1: 'Cow',
    option2: 'Dog',
    option3: 'Lion',
    option4: 'Cat',
    answer: 'Cow',
    answerKey: 'A',
    explanation: 'Cows are domestic dairy animals that give us wholesome milk.',
    createdAt: '27/11/2026\n09:00 AM'
  }
]

// ── DEFAULT STUDENT PROFILES FOR TEST LOGIN ──
export const MOCK_STUDENTS: StudentProfile[] = [
  {
    admissionNo: 'ADM-2026-101',
    rollNo: '12',
    name: 'Rohan Gupta',
    className: 'Class X',
    section: 'Section A',
    gender: 'Male',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Rohan'
  },
  {
    admissionNo: 'ADM-2026-102',
    rollNo: '15',
    name: 'Ananya Sharma',
    className: 'Class X',
    section: 'Section B',
    gender: 'Female',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Ananya'
  },
  {
    admissionNo: 'ADM-2026-201',
    rollNo: '07',
    name: 'Aarav Kumar',
    className: 'Class VIII',
    section: 'Section A',
    gender: 'Male',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Aarav'
  },
  {
    admissionNo: 'ADM-2026-301',
    rollNo: '03',
    name: 'Ishaan Malhotra',
    className: 'Class V',
    section: 'Section A',
    gender: 'Male',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Ishaan'
  },
  {
    admissionNo: 'ADM-2026-401',
    rollNo: '01',
    name: 'Kabir Singh',
    className: 'Class I',
    section: 'Section A',
    gender: 'Male',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Kabir'
  }
]
