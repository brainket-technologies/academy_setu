'use client'

import React, { useState, useEffect, useMemo } from 'react'
import {
  Lightbulb, Plus, Search, Calendar, X, Trash2, Eye,
  Upload, CheckCircle2, Clock, RefreshCw, FileText
} from 'lucide-react'
import {
  fetchSuggestions,
  createSuggestion,
  updateSuggestionStatus,
  deleteSuggestion,
  SuggestionItem,
} from './actions'

const SUGGESTION_CATEGORIES = [
  'Academic & Curriculum',
  'Co-Curricular / Eco Club',
  'Security & Administration',
  'Infrastructure & Facilities',
  'Student Welfare',
  'Technology & Digitalization',
]

export default function SuggestionsPage() {
  const [suggestions, setSuggestions] = useState<SuggestionItem[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null)

  const [statusTab, setStatusTab] = useState<'All' | 'Open' | 'In Progress' | 'Closed'>('All')
  const [search, setSearch] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')

  const [createOpen, setCreateOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [category, setCategory] = useState('Academic & Curriculum')
  const [title, setTitle] = useState('')
  const [details, setDetails] = useState('')
  const [attachmentName, setAttachmentName] = useState('')
  const [attachmentUrl, setAttachmentUrl] = useState('')

  const [viewItem, setViewItem] = useState<SuggestionItem | null>(null)
  const [resNotes, setResNotes] = useState('')

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 2800)
  }

  const loadData = async () => {
    setLoading(true)
    const res = await fetchSuggestions()
    if (res.success) setSuggestions(res.data)
    setLoading(false)
  }

  useEffect(() => {
    loadData()
  }, [])

  const counts = useMemo(() => ({
    all: suggestions.length,
    open: suggestions.filter(s => s.status === 'Open').length,
    inProgress: suggestions.filter(s => s.status === 'In Progress').length,
    closed: suggestions.filter(s => s.status === 'Closed').length,
  }), [suggestions])

  const filteredList = useMemo(() => {
    return suggestions.filter(s => {
      if (statusTab !== 'All' && s.status !== statusTab) return false
      if (fromDate && s.createdDate < fromDate) return false
      if (toDate && s.createdDate > toDate) return false
      if (search.trim()) {
        const q = search.toLowerCase()
        const hay = `${s.suggestionCode} ${s.category} ${s.title} ${s.details}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [suggestions, statusTab, fromDate, toDate, search])

  const resetForm = () => {
    setCategory('Academic & Curriculum')
    setTitle('')
    setDetails('')
    setAttachmentName('')
    setAttachmentUrl('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !details.trim()) {
      showToast('Please enter Idea / Proposal Title and Details.', 'error')
      return
    }
    setSaving(true)
    const res = await createSuggestion({
      category,
      title,
      details,
      attachmentName,
      attachmentUrl,
    })
    setSaving(false)
    if (res.success) {
      showToast(`Suggestion ${res.suggestionCode} submitted!`, 'success')
      setCreateOpen(false)
      resetForm()
      loadData()
    } else {
      showToast(res.error || 'Failed to submit suggestion', 'error')
    }
  }

  const handleStatusChange = async (id: string, status: 'Open' | 'In Progress' | 'Closed', notes?: string) => {
    const res = await updateSuggestionStatus(id, status, notes)
    if (res.success) {
      showToast(`Marked as ${status}`, 'success')
      setViewItem(prev => (prev && prev.id === id ? { ...prev, status, resolutionNotes: notes ?? prev.resolutionNotes } : prev))
      loadData()
    } else {
      showToast(res.error || 'Failed to update status', 'error')
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this suggestion permanently?')) return
    const res = await deleteSuggestion(id)
    if (res.success) {
      showToast('Suggestion deleted', 'success')
      if (viewItem?.id === id) setViewItem(null)
      loadData()
    } else {
      showToast(res.error || 'Failed to delete suggestion', 'error')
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
            <Lightbulb className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-black text-slate-800 dark:text-slate-100">Suggestions</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Suggest innovations, curriculum ideas, and campus improvements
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
            <Plus className="w-4 h-4" /> New Suggestion
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Total Suggestions', value: counts.all, icon: <Lightbulb className="w-4 h-4 text-slate-600" />, cls: 'bg-slate-50 border-slate-200 dark:bg-slate-800 dark:border-slate-700' },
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
              placeholder="Search suggestions by idea or category..."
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

      {/* Suggestions List */}
      <div className="space-y-3">
        <div className="text-xs font-bold text-slate-500 px-1">Showing {filteredList.length} suggestion(s)</div>

        {loading ? (
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-10 text-center text-xs font-semibold text-slate-400">
            Loading suggestions...
          </div>
        ) : filteredList.length === 0 ? (
          <div className="bg-white dark:bg-slate-800 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl p-10 text-center">
            <Lightbulb className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-500">No suggestions found</p>
            <p className="text-xs text-slate-400 mt-1">Click &ldquo;New Suggestion&rdquo; to submit an idea.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {filteredList.map(s => (
              <div key={s.id} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 shadow-sm hover:border-teal-400 transition-all">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/40 text-teal-600 flex items-center justify-center shrink-0">
                      <Lightbulb className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-mono font-bold text-slate-500">{s.suggestionCode}</span>
                        <span className="text-xs font-bold text-teal-600">{s.category}</span>
                      </div>
                      <h3 className="text-sm font-black text-slate-800 dark:text-slate-100">{s.title}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">{s.details}</p>
                      <div className="flex items-center gap-3 flex-wrap pt-1">
                        <span className="text-[10px] text-slate-400 flex items-center gap-1">
                          <Calendar className="w-3 h-3" /> {s.createdDate}
                        </span>
                        {s.attachmentName && (
                          <span className="text-[10px] font-bold text-teal-600 flex items-center gap-1">
                            <FileText className="w-3 h-3" /> {s.attachmentName}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0">
                    <span className={`text-[10px] font-bold px-3 py-1 rounded-full border ${statusBadge(s.status)}`}>
                      {s.status}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => { setViewItem(s); setResNotes(s.resolutionNotes || '') }}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" /> View
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(s.id)}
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

      {/* Add Suggestion Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
              <div>
                <h2 className="text-base font-black text-slate-800 dark:text-slate-100">Add Suggestion</h2>
                <p className="text-[11px] text-slate-400">Suggest an innovation or idea to help shape our school future.</p>
              </div>
              <button type="button" onClick={() => setCreateOpen(false)} className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs font-semibold">
              <div>
                <label className="block font-bold mb-1">Suggestion Domain / Category *</label>
                <select
                  value={category}
                  onChange={e => setCategory(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-900"
                >
                  {SUGGESTION_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              <div>
                <label className="block font-bold mb-1">Idea / Proposal Title *</label>
                <input
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="e.g. AI & Robotics Experiential Coding Lab"
                  className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-900"
                  required
                />
              </div>

              <div>
                <label className="block font-bold mb-1">Suggestion Details &amp; Proposed Execution *</label>
                <textarea
                  value={details}
                  onChange={e => setDetails(e.target.value)}
                  rows={4}
                  placeholder="Explain the proposed concept, how it benefits students or teachers, and recommended next steps..."
                  className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-900"
                  required
                />
              </div>

              <div>
                <label className="block font-bold mb-1 flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-teal-600" /> Attach Supporting Proposal / Reference (Optional)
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
                  {saving ? 'Submitting...' : 'Submit Suggestion'}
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
                <div className="text-[11px] font-mono font-bold text-slate-400">{viewItem.suggestionCode}</div>
                <h2 className="text-base font-black text-slate-800 dark:text-slate-100">{viewItem.title}</h2>
              </div>
              <button type="button" onClick={() => setViewItem(null)} className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="bg-slate-50 dark:bg-slate-900/60 p-3 rounded-xl space-y-1">
                <div className="font-bold text-teal-600">{viewItem.category}</div>
                <div className="text-slate-400 text-[11px]">Submitted by: {viewItem.submittedBy || 'Teacher'} · {viewItem.createdDate}</div>
              </div>

              <div>
                <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">Proposed Details</div>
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
                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Review / Action Notes</label>
                <textarea
                  value={resNotes}
                  onChange={e => setResNotes(e.target.value)}
                  rows={2}
                  placeholder="Add review notes..."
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
