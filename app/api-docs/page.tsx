'use client'

import React, { useState } from 'react'
import { Copy, Check, Play, Code2, Server, ArrowRight } from 'lucide-react'

interface ApiEndpointDoc {
  id: string
  title: string
  method: 'POST' | 'GET' | 'PUT' | 'DELETE'
  path: string
  description: string
  requestBody: string
  successResponse: string
  errorResponse: string
}

const API_ENDPOINTS: ApiEndpointDoc[] = [
  {
    id: 'teacher-login',
    title: 'Teacher Login (Email / Username & Password)',
    method: 'POST',
    path: '/api/teacher/auth/login',
    description:
      'Authenticates an active teacher using email or username and password. Sets the teacher_session cookie and returns a JWT token.',
    requestBody: JSON.stringify(
      {
        email: 'teacher@institute.com',
        password: 'your_password',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
        teacher: {
          id: 'uuid-here',
          institutionId: 'inst-id',
          username: 'kamlesh.k',
          name: 'Kamlesh Kumar',
          email: 'teacher@institute.com',
          contact: '9876543210',
          assignedClasses: ['Class 10-A'],
          avatar: null,
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify(
      {
        success: false,
        error: 'Invalid email or password',
      },
      null,
      2
    ),
  },
  {
    id: 'teacher-send-otp',
    title: 'Teacher Send Phone OTP',
    method: 'POST',
    path: '/api/teacher/auth/send-otp',
    description:
      'Generates a 4-digit OTP valid for 10 minutes for an active teacher matching the phone number (last 10 digits).',
    requestBody: JSON.stringify(
      {
        phone: '9876543210',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'OTP sent successfully',
        phone: '9876543210',
        expiresInMinutes: 10,
        otp: '4821',
      },
      null,
      2
    ),
    errorResponse: JSON.stringify(
      {
        success: false,
        error: 'No teacher found with this phone number',
      },
      null,
      2
    ),
  },
  {
    id: 'teacher-verify-otp',
    title: 'Teacher Verify Phone OTP',
    method: 'POST',
    path: '/api/teacher/auth/verify-otp',
    description:
      'Verifies the 4-digit OTP, marks it as used, sets the teacher_session cookie, and returns a JWT token with teacher profile.',
    requestBody: JSON.stringify(
      {
        phone: '9876543210',
        otp: '4821',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
        teacher: {
          id: 'uuid-here',
          institutionId: 'inst-id',
          username: 'kamlesh.k',
          name: 'Kamlesh Kumar',
          email: 'teacher@institute.com',
          contact: '9876543210',
          assignedClasses: ['Class 10-A'],
          avatar: null,
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify(
      {
        success: false,
        error: 'Invalid or expired OTP',
      },
      null,
      2
    ),
  },
  {
    id: 'teacher-forgot-password',
    title: 'Teacher Forgot / Reset Password',
    method: 'POST',
    path: '/api/teacher/auth/forgot-password',
    description:
      'Step 1: Send { email } or { phone } to receive a 4-digit reset OTP. Step 2: Send { email/phone, otp, newPassword } to reset the password.',
    requestBody: JSON.stringify(
      {
        phone: '9876543210',
        registrationNo: 'REG-2026-001',
        otp: '4821',
        newPassword: 'new_secure_password',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'Password reset successfully. You can now login with your new password.',
      },
      null,
      2
    ),
    errorResponse: JSON.stringify(
      {
        success: false,
        error: 'Invalid or expired OTP',
      },
      null,
      2
    ),
  },
  {
    id: 'student-login',
    title: 'Student Login (Email / Admission No. & Password)',
    method: 'POST',
    path: '/api/student/auth/login',
    description:
      'Authenticates an active student using email or admission number and password. Sets the student_session cookie and returns a JWT token.',
    requestBody: JSON.stringify(
      {
        email: 'amanyadav@gmail.com',
        password: 'your_password',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
        student: {
          id: 'uuid-here',
          institutionId: 'inst-id',
          admissionNo: 'ADM-6666',
          rollNo: 1,
          name: 'Aman Yadav',
          email: 'amanyadav@gmail.com',
          contact: '9876543210',
          className: 'Class 1',
          sectionName: 'A',
          avatar: null,
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify(
      {
        success: false,
        error: 'Invalid credentials',
      },
      null,
      2
    ),
  },
  {
    id: 'student-send-otp',
    title: 'Student Send Phone OTP',
    method: 'POST',
    path: '/api/student/auth/send-otp',
    description:
      'Generates a 4-digit OTP valid for 10 minutes for an active student matching the phone number (last 10 digits).',
    requestBody: JSON.stringify(
      {
        phone: '9876543210',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'OTP sent successfully',
        phone: '9876543210',
        expiresInMinutes: 10,
        otp: '4821',
      },
      null,
      2
    ),
    errorResponse: JSON.stringify(
      {
        success: false,
        error: 'No student found with this phone number',
      },
      null,
      2
    ),
  },
  {
    id: 'student-verify-otp',
    title: 'Student Verify Phone OTP',
    method: 'POST',
    path: '/api/student/auth/verify-otp',
    description:
      'Verifies the 4-digit OTP, marks it as used, sets the student_session cookie, and returns a JWT token with student profile.',
    requestBody: JSON.stringify(
      {
        phone: '9876543210',
        otp: '4821',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
        student: {
          id: 'uuid-here',
          institutionId: 'inst-id',
          admissionNo: 'ADM-6666',
          rollNo: 1,
          name: 'Aman Yadav',
          email: 'amanyadav@gmail.com',
          contact: '9876543210',
          className: 'Class 1',
          sectionName: 'A',
          avatar: null,
        },
      },
      null,
      2
    ),
    errorResponse: JSON.stringify(
      {
        success: false,
        error: 'Invalid or expired OTP',
      },
      null,
      2
    ),
  },
  {
    id: 'student-forgot-password',
    title: 'Student Forgot / Reset Password',
    method: 'POST',
    path: '/api/student/auth/forgot-password',
    description:
      'Step 1: Send { phone, registrationNo } to receive a 4-digit reset OTP. Step 2: Send { phone, registrationNo, otp, newPassword } to reset the password.',
    requestBody: JSON.stringify(
      {
        phone: '9876543210',
        registrationNo: 'ADM-6666',
        otp: '4821',
        newPassword: 'new_secure_password',
      },
      null,
      2
    ),
    successResponse: JSON.stringify(
      {
        success: true,
        message: 'Password reset successfully. You can now login with your new password.',
      },
      null,
      2
    ),
    errorResponse: JSON.stringify(
      {
        success: false,
        error: 'Invalid or expired OTP',
      },
      null,
      2
    ),
  },
]

export default function ApiDocsPage() {
  const [activeTab, setActiveTab] = useState<'teacher' | 'student'>('teacher')
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [tryBodies, setTryBodies] = useState<Record<string, string>>(() =>
    Object.fromEntries(API_ENDPOINTS.map(ep => [ep.id, ep.requestBody]))
  )
  const [liveResponses, setLiveResponses] = useState<Record<string, string>>({})
  const [loadingId, setLoadingId] = useState<string | null>(null)

  const copyText = (key: string, text: string) => {
    navigator.clipboard.writeText(text)
    setCopiedKey(key)
    setTimeout(() => setCopiedKey(null), 1800)
  }

  const handleTryIt = async (ep: ApiEndpointDoc) => {
    setLoadingId(ep.id)
    try {
      const res = await fetch(ep.path, {
        method: ep.method,
        headers: { 'Content-Type': 'application/json' },
        body: tryBodies[ep.id],
      })
      const data = await res.json()
      setLiveResponses(prev => ({
        ...prev,
        [ep.id]: JSON.stringify(data, null, 2),
      }))
    } catch (err: any) {
      setLiveResponses(prev => ({
        ...prev,
        [ep.id]: JSON.stringify({ error: err?.message || 'Request failed' }, null, 2),
      }))
    } finally {
      setLoadingId(null)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 p-6 md:p-10">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 flex items-center justify-center">
              <Server className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight">Auth API Reference</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                All created API endpoints with Request, Response, Copy, and Live Testing
              </p>
            </div>
          </div>
          <span className="text-[11px] font-bold px-3 py-1.5 rounded-xl bg-teal-50 text-teal-700 border border-teal-200 self-start sm:self-auto">
            {API_ENDPOINTS.length} Endpoints
          </span>
        </div>

        {/* TABS: Teacher API | Student API */}
        <div className="flex items-center gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-2 shadow-sm w-fit">
          <button
            type="button"
            onClick={() => setActiveTab('teacher')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              activeTab === 'teacher'
                ? 'bg-teal-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Teacher API ({API_ENDPOINTS.filter(e => e.path.startsWith('/api/teacher')).length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('student')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              activeTab === 'student'
                ? 'bg-teal-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Student API ({API_ENDPOINTS.filter(e => e.path.startsWith('/api/student')).length})
          </button>
        </div>

        {API_ENDPOINTS.filter(ep =>
          activeTab === 'teacher' ? ep.path.startsWith('/api/teacher') : ep.path.startsWith('/api/student')
        ).map(ep => {
          const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'
          const fullUrl = `${origin}${ep.path}`
          const curlCmd = `curl -X ${ep.method} "${fullUrl}" -H "Content-Type: application/json" -d '${tryBodies[ep.id].replace(/\s+/g, ' ')}'`

          return (
            <div
              key={ep.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-5"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-black bg-emerald-100 text-emerald-800">
                      {ep.method}
                    </span>
                    <code className="text-sm font-mono font-bold text-slate-800 dark:text-slate-100">
                      {ep.path}
                    </code>
                  </div>
                  <h2 className="text-base font-bold">{ep.title}</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{ep.description}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => copyText(`${ep.id}-url`, fullUrl)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    {copiedKey === `${ep.id}-url` ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    Copy URL
                  </button>
                  <button
                    type="button"
                    onClick={() => copyText(`${ep.id}-curl`, curlCmd)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    {copiedKey === `${ep.id}-curl` ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Code2 className="w-3.5 h-3.5" />}
                    Copy cURL
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Request */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                      Request Body (JSON)
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => copyText(`${ep.id}-req`, tryBodies[ep.id])}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-600 hover:underline cursor-pointer"
                      >
                        {copiedKey === `${ep.id}-req` ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        Copy Request
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTryIt(ep)}
                        disabled={loadingId === ep.id}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-teal-600 hover:bg-teal-700 text-white cursor-pointer disabled:opacity-50"
                      >
                        <Play className="w-3 h-3" />
                        {loadingId === ep.id ? 'Sending...' : 'Test API'}
                      </button>
                    </div>
                  </div>
                  <textarea
                    value={tryBodies[ep.id]}
                    onChange={e => setTryBodies(prev => ({ ...prev, [ep.id]: e.target.value }))}
                    rows={7}
                    className="w-full font-mono text-xs bg-slate-900 text-emerald-300 p-3.5 rounded-xl border border-slate-800 outline-none focus:border-teal-500"
                  />
                </div>

                {/* Response */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-1">
                      <ArrowRight className="w-3 h-3 text-teal-600" />
                      {liveResponses[ep.id] ? 'Live Response' : 'Example Success Response'}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        copyText(`${ep.id}-res`, liveResponses[ep.id] || ep.successResponse)
                      }
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-600 hover:underline cursor-pointer"
                    >
                      {copiedKey === `${ep.id}-res` ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      Copy Response
                    </button>
                  </div>
                  <pre className="font-mono text-xs bg-slate-900 text-sky-300 p-3.5 rounded-xl border border-slate-800 overflow-x-auto max-h-48">
                    {liveResponses[ep.id] || ep.successResponse}
                  </pre>
                </div>
              </div>

              <div className="bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900 rounded-xl p-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-wider text-rose-700 dark:text-rose-400">
                    Example Error Response
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(`${ep.id}-err`, ep.errorResponse)}
                    className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 hover:underline cursor-pointer"
                  >
                    {copiedKey === `${ep.id}-err` ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    Copy
                  </button>
                </div>
                <pre className="font-mono text-[11px] text-rose-800 dark:text-rose-300 overflow-x-auto">
                  {ep.errorResponse}
                </pre>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
