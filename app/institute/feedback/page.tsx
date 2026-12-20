'use client'

import React, { useState, useEffect, useMemo } from 'react'
import {
  MessageSquare, Plus, Search, Calendar, X, Trash2, Eye,
  User, Building2, Star, Upload, CheckCircle2, Clock, RefreshCw, FileText
} from 'lucide-react'
import {
  fetchFeedbacks,
  fetchFeedbackStaffOptions,
  createFeedback,
  updateFeedbackStatus,
  deleteFeedback,
  FeedbackItem,
} from './actions'

const DEPARTMENT_AREAS = [
  'Classroom Infrastructure',
  'Organization / Library',
  'Facilities / Senior Wing',
  'IT & Smart Boards',
  'Laboratories',
  'Transportation',
  'General Administration',
]

const RATING_LABELS: Record<number, string> = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very Good',
  5: 'Excellent',
}

export default function FeedbackPage() {
  const [feedbacks, setFeedbacks] = useState<FeedbackItem[]>([])
  const [staffList, setStaffList] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null)

  const [statusTab, setStatusTab] = useState<'All' | 'Open' | 'In Progress' | 'Closed'>('All')
  const [search, setSearch] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')

  const [createOpen, setCreateOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [feedbackAbout, setFeedbackAbout] = useState<'Staff Member' | 'Organization / Facility'>('Organization / Facility')
  const [employeeRole, setEmployeeRole] = useState('Teacher')
  const [selectedStaffId, setSelectedStaffId] = useState('')
  const [departmentArea, setDepartmentArea] = useState('Classroom Infrastructure')
  const [subject, setSubject] = useState('')
  const [details, setDetails] = useState('')
  const [rating, setRating] = useState(4)
  const [attachmentName, setAttachmentName] = useState('')
  const [attachmentUrl, setAttachmentUrl] = useState('')

  const [viewItem, setViewItem] = useState<FeedbackItem | null>(null)
  const [resNotes, setResNotes] = useState('')

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 2800)
  }

  const loadData = async () => {
    setLoading(true)
    const [fRes, sRes] = await Promise.all([fetchFeedbacks(), fetchFeedbackStaffOptions()])
    if (fRes.success) setFeedbacks(fRes.data)
    if (sRes.success) setStaffList(sRes.staff)
    setLoading(false)
  }

  useEffect(() => {
    loadData()
  }, [])

  const roleOptions = useMemo(
    () => Array.from(new Set(['Teacher', ...staffList.map(s => s.role).filter(Boolean)])),
    [staffList]
  )

  const filteredStaff = useMemo(() => {
    return staffList.filter(s => !employeeRole || String(s.role).toLowerCase() === employeeRole.toLowerCase())
  }, [staffList, employeeRole])

  const counts = useMemo(() => ({
    all: feedbacks.length,
    open: feedbacks.filter(f => f.status === 'Open').length,
    inProgress: feedbacks.filter(f => f.status === 'In Progress').length,
    closed: feedbacks.filter(f => f.status === 'Closed').length,
  }), [feedbacks])

  const filteredList = useMemo(() => {
    return feedbacks.filter(f => {
      if (statusTab !== 'All' && f.status !== statusTab) return false
      if (fromDate && f.createdDate < fromDate) return false
      if (toDate && f.createdDate > toDate) return false
      if (search.trim()) {
        const q = search.toLowerCase()
        const hay = `${f.feedbackCode} ${f.subject} ${f.details} ${f.staffName} ${f.departmentArea}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [feedbacks, statusTab, fromDate, toDate, search])

  const resetForm = () => {
    setFeedbackAbout('Organization / Facility')
    setEmployeeRole('Teacher')
    setSelectedStaffId('')
    setDepartmentArea('Classroom Infrastructure')
    setSubject('')
    setDetails('')
    setRating(4)
    setAttachmentName('')
    setAttachmentUrl('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!subject.trim() || !details.trim()) {
      showToast('Please enter Subject and Detailed Feedback.', 'error')
      return
    }
    const chosenStaff = staffList.find(s => s.id === selectedStaffId)
    setSaving(true)
    const res = await createFeedback({
      feedbackAbout,
      employeeRole: feedbackAbout === 'Staff Member' ? employeeRole : '',
      staffId: feedbackAbout === 'Staff Member' ? (chosenStaff?.id || '') : '',
      staffName: feedbackAbout === 'Staff Member' ? (chosenStaff?.name || '') : '',
      departmentArea: feedbackAbout === 'Organization / Facility' ? departmentArea : '',
      subject,
      details,
      rating,
      attachmentName,
      attachmentUrl,
    })
    setSaving(false)
    if (res.success) {
      showToast(`Feedback ${res.feedbackCode} submitted!`, 'success')
      setCreateOpen(false)
      resetForm()
      loadData()
    } else {
      showToast(res.error || 'Failed to submit feedback', 'error')
    }
  }

  const handleStatusChange = async (id: string, status: 'Open' | 'In Progress' | 'Closed', notes?: string) => {
    const res = await updateFeedbackStatus(id, status, notes)
    if (res.success) {
      showToast(`Marked as ${status}`, 'success')
      setViewItem(prev => (prev && prev.id === id ? { ...prev, status, resolutionNotes: notes ?? prev.resolutionNotes } : prev))
      loadData()
    } else {
      showToast(res.error || 'Failed to update status', 'error')
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this feedback item permanently?')) return
    const res = await deleteFeedback(id)
    if (res.success) {
      showToast('Feedback deleted', 'success')
      if (viewItem?.id === id) setViewItem(null)
      loadData()
    } else {
      showToast(res.error || 'Failed to delete feedback', 'error')
    }
  }

  const statusBadge = (status: string) => {
    if (status === 'Closed') return 'bg-emerald-50 text-emerald-700 border-emerald-200'
    if (status === 'In Progress') return 'bg-sky-50 text-sky-700 border-sky-200'
    return 'bg-amber-50 text-amber-700 border-amber-200'
  }

  return (
    <div className="p-4 md:p-6 space-y-6">
      {toast && (
        <div className={`fixed top-5 right-5 z-50 px-4 py-2.5 rounded-xl text-xs font-bold shadow-lg text-white ${toast.type === 'success' ? 'bg-emerald-600' : 'bg-rose-600'}`}>
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-teal-50 dark:bg-teal-950/40 text-teal-600 flex items-center justify-center shrink-0">
            <MessageSquare className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-black text-slate-800 dark:text-slate-100">Feedback</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Collect and track feedback on staff members, facilities, and academic operations
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadData}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <button
            type="button"
            onClick={() => { resetForm(); setCreateOpen(true) }}
            className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" /> New Feedback
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Total Feedback', value: counts.all, icon: <MessageSquare className="w-4 h-4 text-slate-600" />, cls: 'bg-slate-50 border-slate-200 dark:bg-slate-800 dark:border-slate-700' },
          { label: 'Open', value: counts.open, icon: <Clock className="w-4 h-4 text-amber-600" />, cls: 'bg-amber-50 border-amber-200 dark:bg-amber-950/30 dark:border-amber-800' },
          { label: 'In Progress', value: counts.inProgress, icon: <Clock className="w-4 h-4 text-sky-600" />, cls: 'bg-sky-50 border-sky-200 dark:bg-sky-950/30 dark:border-sky-800' },
          { label: 'Closed', value: counts.closed, icon: <CheckCircle2 className="w-4 h-4 text-emerald-600" />, cls: 'bg-emerald-50 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-800' },
        ].map((k, i) => (
          <div key={i} className={`rounded-2xl border p-4 flex items-center gap-3 ${k.cls}`}>
            <div className="w-9 h-9 rounded-xl bg-white/70 dark:bg-slate-900/50 flex items-center justify-center shrink-0">{k.icon}</div>
            <div>
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{k.label}</div>
              <div className="text-xl font-black text-slate-800 dark:text-slate-100">{k.value}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-3 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search feedback by title or topic..."
              className="w-full pl-9 pr-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 outline-none focus:border-teal-500"
            />
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="date"
              value={fromDate}
              onChange={e => setFromDate(e.target.value)}
              className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 outline-none"
            />
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="date"
              value={toDate}
              onChange={e => setToDate(e.target.value)}
              className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {([
            { key: 'All', label: `All (${counts.all})` },
            { key: 'Open', label: `Open (${counts.open})` },
            { key: 'In Progress', label: `In Progress (${counts.inProgress})` },
            { key: 'Closed', label: `Closed (${counts.closed})` },
          ] as const).map(t => (
            <button
              key={t.key}
              type="button"
              onClick={() => setStatusTab(t.key)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                statusTab === t.key
                  ? 'bg-teal-600 text-white border-teal-600'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Feedback List */}
      <div className="space-y-3">
        <div className="text-xs font-bold text-slate-500 px-1">Showing {filteredList.length} feedback item(s)</div>

        {loading ? (
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-10 text-center text-xs font-semibold text-slate-400">
            Loading feedback...
          </div>
        ) : filteredList.length === 0 ? (
          <div className="bg-white dark:bg-slate-800 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl p-10 text-center">
            <MessageSquare className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-500">No feedback items found</p>
            <p className="text-xs text-slate-400 mt-1">Click &ldquo;New Feedback&rdquo; to submit feedback.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {filteredList.map(f => (
              <div key={f.id} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 shadow-sm hover:border-teal-400 transition-all">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/40 text-teal-600 flex items-center justify-center shrink-0">
                      <MessageSquare className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-mono font-bold text-slate-500">{f.feedbackCode}</span>
                        <span className="text-xs font-bold text-teal-600">
                          {f.feedbackAbout === 'Staff Member'
                            ? `${f.employeeRole} • ${f.staffName || 'Staff'}`
                            : f.departmentArea || 'Organization / Facility'}
                        </span>
                      </div>
                      <h3 className="text-sm font-black text-slate-800 dark:text-slate-100">{f.subject}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">{f.details}</p>
                      <div className="flex items-center gap-3 flex-wrap pt-1">
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map(st => (
                            <Star
                              key={st}
                              className={`w-3.5 h-3.5 ${st <= f.rating ? 'text-amber-400 fill-amber-400' : 'text-slate-300'}`}
                            />
                          ))}
                        </div>
                        <span className="text-[10px] text-slate-400 flex items-center gap-1">
                          <Calendar className="w-3 h-3" /> {f.createdDate}
                        </span>
                        {f.attachmentName && (
                          <span className="text-[10px] font-bold text-teal-600 flex items-center gap-1">
                            <FileText className="w-3 h-3" /> {f.attachmentName}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0">
                    <span className={`text-[10px] font-bold px-3 py-1 rounded-full border ${statusBadge(f.status)}`}>
                      {f.status}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => { setViewItem(f); setResNotes(f.resolutionNotes || '') }}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" /> View
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(f.id)}
                        className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Feedback Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
              <div>
                <h2 className="text-base font-black text-slate-800 dark:text-slate-100">Add Feedback</h2>
                <p className="text-[11px] text-slate-400">Help improve school operations, facilities, and academic collaboration.</p>
              </div>
              <button type="button" onClick={() => setCreateOpen(false)} className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs font-semibold">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">Feedback About *</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFeedbackAbout('Staff Member')}
                    className={`py-2.5 rounded-xl border font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      feedbackAbout === 'Staff Member' ? 'border-teal-600 bg-teal-50 text-teal-700' : 'border-slate-200 text-slate-500'
                    }`}
                  >
                    <User className="w-4 h-4" /> Staff Member
                  </button>
                  <button
                    type="button"
                    onClick={() => setFeedbackAbout('Organization / Facility')}
                    className={`py-2.5 rounded-xl border font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      feedbackAbout === 'Organization / Facility' ? 'border-teal-600 bg-teal-50 text-teal-700' : 'border-slate-200 text-slate-500'
                    }`}
                  >
                    <Building2 className="w-4 h-4" /> Organization / Facility
                  </button>
                </div>
              </div>

              {feedbackAbout === 'Staff Member' ? (
                <div className="space-y-3">
                  <div>
                    <label className="block font-bold mb-1">Employee Role *</label>
                    <select
                      value={employeeRole}
                      onChange={e => { setEmployeeRole(e.target.value); setSelectedStaffId('') }}
                      className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-900"
                    >
                      {roleOptions.map(r => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Staff Member *</label>
                    <select
                      value={selectedStaffId}
                      onChange={e => setSelectedStaffId(e.target.value)}
                      className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-900"
                      required
                    >
                      <option value="">-- Select Staff Member --</option>
                      {filteredStaff.map(s => (
                        <option key={s.id} value={s.id}>{s.name} ({s.role})</option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block font-bold mb-1">Department / Facility Area *</label>
                  <select
                    value={departmentArea}
                    onChange={e => setDepartmentArea(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-900"
                  >
                    {DEPARTMENT_AREAS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
              )}

              <div>
                <label className="block font-bold mb-1">Subject / Title *</label>
                <input
                  value={subject}
                  onChange={e => setSubject(e.target.value)}
                  placeholder="e.g. Smart Board Touch Calibration in Room 102"
                  className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-900"
                  required
                />
              </div>

              <div>
                <label className="block font-bold mb-1">Detailed Feedback *</label>
                <textarea
                  value={details}
                  onChange={e => setDetails(e.target.value)}
                  rows={4}
                  placeholder="Describe your feedback, observations, or suggestions in detail..."
                  className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-900"
                  required
                />
              </div>

              <div>
                <label className="block font-bold mb-1.5">Rating Experience</label>
                <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5">
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map(st => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setRating(st)}
                        className="cursor-pointer"
                      >
                        <Star className={`w-6 h-6 ${st <= rating ? 'text-amber-400 fill-amber-400' : 'text-slate-300'}`} />
                      </button>
                    ))}
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                    {RATING_LABELS[rating]}
                  </span>
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1 flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-teal-600" /> Attach Supporting Photo / Document (Optional)
                </label>
                <input
                  type="file"
                  accept="image/*,.pdf,.doc,.docx"
                  onChange={e => {
                    const f = e.target.files?.[0]
                    if (!f) return
                    setAttachmentName(f.name)
                    const reader = new FileReader()
                    reader.onload = () => {
                      if (typeof reader.result === 'string') setAttachmentUrl(reader.result)
                    }
                    reader.readAsDataURL(f)
                  }}
                  className="block w-full text-[11px] text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-teal-50 file:text-teal-700 file:font-bold cursor-pointer"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-700">
                <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 cursor-pointer">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Submitting...' : 'Submit Feedback'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View & Update Status Modal */}
      {viewItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
              <div>
                <div className="text-[11px] font-mono font-bold text-slate-400">{viewItem.feedbackCode}</div>
                <h2 className="text-base font-black text-slate-800 dark:text-slate-100">{viewItem.subject}</h2>
              </div>
              <button type="button" onClick={() => setViewItem(null)} className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="bg-slate-50 dark:bg-slate-900/60 p-3 rounded-xl space-y-1">
                <div className="font-bold text-slate-700 dark:text-slate-200">
                  {viewItem.feedbackAbout === 'Staff Member'
                    ? `${viewItem.employeeRole} • ${viewItem.staffName}`
                    : viewItem.departmentArea}
                </div>
                <div className="text-slate-400 text-[11px]">Submitted by: {viewItem.submittedBy || 'Teacher'} · {viewItem.createdDate}</div>
              </div>

              <div>
                <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">Detailed Feedback</div>
                <p className="text-slate-700 dark:text-slate-200 whitespace-pre-wrap">{viewItem.details}</p>
              </div>

              {viewItem.attachmentUrl && (
                <div>
                  <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">Attachment</div>
                  {viewItem.attachmentUrl.startsWith('data:image') ? (
                    <img src={viewItem.attachmentUrl} alt={viewItem.attachmentName} className="w-full max-h-48 object-cover rounded-xl border" />
                  ) : (
                    <a href={viewItem.attachmentUrl} download={viewItem.attachmentName} className="text-teal-600 font-bold underline">
                      {viewItem.attachmentName || 'Download Attachment'}
                    </a>
                  )}
                </div>
              )}

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Resolution Notes</label>
                <textarea
                  value={resNotes}
                  onChange={e => setResNotes(e.target.value)}
                  rows={2}
                  placeholder="Add response or action taken notes..."
                  className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-900 text-xs"
                />
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 dark:border-slate-700">
                {(['Open', 'In Progress', 'Closed'] as const).map(st => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => handleStatusChange(viewItem.id, st, resNotes)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                      viewItem.status === st
                        ? 'bg-teal-600 text-white border-teal-600'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    Mark {st}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
