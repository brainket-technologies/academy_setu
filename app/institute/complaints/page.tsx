'use client'

import React, { useState, useEffect, useMemo } from 'react'
import {
  AlertTriangle, Plus, Search, Calendar, X, Trash2, Eye,
  User, Building2, FileText, Upload, CheckCircle2, Clock, RefreshCw
} from 'lucide-react'
import {
  fetchComplaints,
  fetchComplaintFormOptions,
  createComplaint,
  updateComplaintStatus,
  deleteComplaint,
  ComplaintItem,
} from './actions'

const DEPARTMENT_ROLES = [
  'Maintenance Staff',
  'IT & Multimedia Support',
  'Transport Staff',
  'Security Staff',
  'Teaching Staff',
  'Admin / Office Staff',
  'Lab / Library Staff',
]

export default function ComplaintsPage() {
  const [complaints, setComplaints] = useState<ComplaintItem[]>([])
  const [students, setStudents] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null)

  const [statusTab, setStatusTab] = useState<'All' | 'Open' | 'In Progress' | 'Closed'>('All')
  const [search, setSearch] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')

  const [createOpen, setCreateOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [complaintAbout, setComplaintAbout] = useState<'Student' | 'Staff / Facility'>('Student')
  const [selectedClass, setSelectedClass] = useState('')
  const [selectedSection, setSelectedSection] = useState('')
  const [selectedStudentId, setSelectedStudentId] = useState('')
  const [departmentRole, setDepartmentRole] = useState('Maintenance Staff')
  const [involvedPerson, setInvolvedPerson] = useState('')
  const [subject, setSubject] = useState('')
  const [details, setDetails] = useState('')
  const [attachmentName, setAttachmentName] = useState('')
  const [attachmentUrl, setAttachmentUrl] = useState('')

  const [viewItem, setViewItem] = useState<ComplaintItem | null>(null)
  const [resNotes, setResNotes] = useState('')

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 2800)
  }

  const loadData = async () => {
    setLoading(true)
    const [cRes, optRes] = await Promise.all([fetchComplaints(), fetchComplaintFormOptions()])
    if (cRes.success) setComplaints(cRes.data)
    if (optRes.success) setStudents(optRes.students)
    setLoading(false)
  }

  useEffect(() => {
    loadData()
  }, [])

  const classOptions = useMemo(
    () => Array.from(new Set(students.map(s => s.className).filter(Boolean))).sort(),
    [students]
  )

  const sectionOptions = useMemo(() => {
    const filtered = selectedClass ? students.filter(s => s.className === selectedClass) : students
    return Array.from(new Set(filtered.map(s => s.sectionName).filter(Boolean))).sort()
  }, [students, selectedClass])

  const filteredStudentOptions = useMemo(() => {
    return students.filter(s => {
      if (selectedClass && s.className !== selectedClass) return false
      if (selectedSection && s.sectionName !== selectedSection) return false
      return true
    })
  }, [students, selectedClass, selectedSection])

  const counts = useMemo(() => ({
    all: complaints.length,
    open: complaints.filter(c => c.status === 'Open').length,
    inProgress: complaints.filter(c => c.status === 'In Progress').length,
    closed: complaints.filter(c => c.status === 'Closed').length,
  }), [complaints])

  const filteredList = useMemo(() => {
    return complaints.filter(c => {
      if (statusTab !== 'All' && c.status !== statusTab) return false
      if (fromDate && c.createdDate < fromDate) return false
      if (toDate && c.createdDate > toDate) return false
      if (search.trim()) {
        const q = search.toLowerCase()
        const hay = `${c.complaintCode} ${c.subject} ${c.details} ${c.studentName} ${c.involvedPerson} ${c.departmentRole}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [complaints, statusTab, fromDate, toDate, search])

  const resetForm = () => {
    setComplaintAbout('Student')
    setSelectedClass('')
    setSelectedSection('')
    setSelectedStudentId('')
    setDepartmentRole('Maintenance Staff')
    setInvolvedPerson('')
    setSubject('')
    setDetails('')
    setAttachmentName('')
    setAttachmentUrl('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!subject.trim() || !details.trim()) {
      showToast('Please enter Subject and Incident Details.', 'error')
      return
    }
    const chosenStu = students.find(s => s.id === selectedStudentId)
    setSaving(true)
    const res = await createComplaint({
      complaintAbout,
      className: complaintAbout === 'Student' ? (chosenStu?.className || selectedClass) : '',
      sectionName: complaintAbout === 'Student' ? (chosenStu?.sectionName || selectedSection) : '',
      studentId: complaintAbout === 'Student' ? (chosenStu?.id || '') : '',
      studentName: complaintAbout === 'Student' ? (chosenStu?.name || '') : '',
      rollNo: complaintAbout === 'Student' ? (chosenStu?.rollNo || '') : '',
      departmentRole: complaintAbout === 'Staff / Facility' ? departmentRole : '',
      involvedPerson: complaintAbout === 'Staff / Facility' ? involvedPerson : '',
      subject,
      details,
      attachmentName,
      attachmentUrl,
    })
    setSaving(false)
    if (res.success) {
      showToast(`Complaint ${res.complaintCode} submitted!`, 'success')
      setCreateOpen(false)
      resetForm()
      loadData()
    } else {
      showToast(res.error || 'Failed to submit complaint', 'error')
    }
  }

  const handleStatusChange = async (id: string, status: 'Open' | 'In Progress' | 'Closed', notes?: string) => {
    const res = await updateComplaintStatus(id, status, notes)
    if (res.success) {
      showToast(`Marked as ${status}`, 'success')
      setViewItem(prev => (prev && prev.id === id ? { ...prev, status, resolutionNotes: notes ?? prev.resolutionNotes } : prev))
      loadData()
    } else {
      showToast(res.error || 'Failed to update status', 'error')
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this complaint permanently?')) return
    const res = await deleteComplaint(id)
    if (res.success) {
      showToast('Complaint deleted', 'success')
      if (viewItem?.id === id) setViewItem(null)
      loadData()
    } else {
      showToast(res.error || 'Failed to delete complaint', 'error')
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
          <div className="w-11 h-11 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-black text-slate-800 dark:text-slate-100">Complaints</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Report and track student indiscipline, maintenance issues, or staff concerns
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
            <Plus className="w-4 h-4" /> New Complaint
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Total Complaints', value: counts.all, icon: <FileText className="w-4 h-4 text-slate-600" />, cls: 'bg-slate-50 border-slate-200 dark:bg-slate-800 dark:border-slate-700' },
          { label: 'Open', value: counts.open, icon: <AlertTriangle className="w-4 h-4 text-amber-600" />, cls: 'bg-amber-50 border-amber-200 dark:bg-amber-950/30 dark:border-amber-800' },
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
              placeholder="Search complaints by student, staff, or issue..."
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

      {/* Complaints List */}
      <div className="space-y-3">
        <div className="text-xs font-bold text-slate-500 px-1">Showing {filteredList.length} complaint(s)</div>

        {loading ? (
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-10 text-center text-xs font-semibold text-slate-400">
            Loading complaints...
          </div>
        ) : filteredList.length === 0 ? (
          <div className="bg-white dark:bg-slate-800 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl p-10 text-center">
            <AlertTriangle className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-500">No complaints found</p>
            <p className="text-xs text-slate-400 mt-1">Click &ldquo;New Complaint&rdquo; to report an issue.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {filteredList.map(c => (
              <div key={c.id} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 shadow-sm hover:border-teal-400 transition-all">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 flex items-center justify-center shrink-0">
                      <AlertTriangle className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-mono font-bold text-slate-500">{c.complaintCode}</span>
                        <span className="text-xs font-bold text-rose-600">
                          {c.complaintAbout === 'Student'
                            ? `${c.className}${c.sectionName ? ` - ${c.sectionName}` : ''} • ${c.studentName || 'Student'}`
                            : `${c.departmentRole}${c.involvedPerson ? ` • ${c.involvedPerson}` : ''}`}
                        </span>
                      </div>
                      <h3 className="text-sm font-black text-slate-800 dark:text-slate-100">{c.subject}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">{c.details}</p>
                      <div className="flex items-center gap-2 flex-wrap pt-1">
                        <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                          {c.complaintAbout === 'Student' ? 'Student Complaint' : 'Staff / Facility Complaint'}
                        </span>
                        <span className="text-[10px] text-slate-400 flex items-center gap-1">
                          <Calendar className="w-3 h-3" /> {c.createdDate}
                        </span>
                        {c.attachmentName && (
                          <span className="text-[10px] font-bold text-teal-600 flex items-center gap-1">
                            <FileText className="w-3 h-3" /> {c.attachmentName}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0">
                    <span className={`text-[10px] font-bold px-3 py-1 rounded-full border ${statusBadge(c.status)}`}>
                      {c.status}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => { setViewItem(c); setResNotes(c.resolutionNotes || '') }}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" /> View
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(c.id)}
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

      {/* Add Complaint Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-3">
              <div>
                <h2 className="text-base font-black text-slate-800 dark:text-slate-100">Add Complaint</h2>
                <p className="text-[11px] text-slate-400">Report student indiscipline, maintenance issues, or staff concerns.</p>
              </div>
              <button type="button" onClick={() => setCreateOpen(false)} className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs font-semibold">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">Complaint About *</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setComplaintAbout('Student')}
                    className={`py-2.5 rounded-xl border font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      complaintAbout === 'Student' ? 'border-rose-500 bg-rose-50 text-rose-700' : 'border-slate-200 text-slate-500'
                    }`}
                  >
                    <User className="w-4 h-4" /> Student
                  </button>
                  <button
                    type="button"
                    onClick={() => setComplaintAbout('Staff / Facility')}
                    className={`py-2.5 rounded-xl border font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      complaintAbout === 'Staff / Facility' ? 'border-rose-500 bg-rose-50 text-rose-700' : 'border-slate-200 text-slate-500'
                    }`}
                  >
                    <Building2 className="w-4 h-4" /> Staff / Facility
                  </button>
                </div>
              </div>

              {complaintAbout === 'Student' ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold mb-1">Class *</label>
                      <select
                        value={selectedClass}
                        onChange={e => { setSelectedClass(e.target.value); setSelectedSection(''); setSelectedStudentId('') }}
                        className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-900"
                      >
                        <option value="">All Classes</option>
                        {classOptions.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold mb-1">Section *</label>
                      <select
                        value={selectedSection}
                        onChange={e => { setSelectedSection(e.target.value); setSelectedStudentId('') }}
                        className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-900"
                      >
                        <option value="">All Sections</option>
                        {sectionOptions.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Student Name *</label>
                    <select
                      value={selectedStudentId}
                      onChange={e => setSelectedStudentId(e.target.value)}
                      className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-900"
                      required
                    >
                      <option value="">-- Select Student --</option>
                      {filteredStudentOptions.map(s => (
                        <option key={s.id} value={s.id}>
                          {s.name} {s.rollNo ? `(Roll #${s.rollNo})` : ''} — {s.className} {s.sectionName}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="block font-bold mb-1">Department / Staff Role *</label>
                    <select
                      value={departmentRole}
                      onChange={e => setDepartmentRole(e.target.value)}
                      className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-900"
                    >
                      {DEPARTMENT_ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Person / Section Involved *</label>
                    <input
                      value={involvedPerson}
                      onChange={e => setInvolvedPerson(e.target.value)}
                      placeholder="e.g. Sunil Kumar (Electrician) / Senior AV Room"
                      className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-900"
                      required
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block font-bold mb-1">Subject / Title *</label>
                <input
                  value={subject}
                  onChange={e => setSubject(e.target.value)}
                  placeholder="e.g. Projector cable loose in Senior AV Room"
                  className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-900"
                  required
                />
              </div>

              <div>
                <label className="block font-bold mb-1">Incident Details *</label>
                <textarea
                  value={details}
                  onChange={e => setDetails(e.target.value)}
                  rows={4}
                  placeholder="Describe the issue, location, timing, and any prior warnings given..."
                  className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-900"
                  required
                />
              </div>

              <div>
                <label className="block font-bold mb-1 flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-rose-500" /> Attach Photo Evidence / Document (Optional)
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
                  className="block w-full text-[11px] text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-rose-50 file:text-rose-700 file:font-bold cursor-pointer"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-700">
                <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 cursor-pointer">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Submitting...' : 'Submit Complaint'}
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
                <div className="text-[11px] font-mono font-bold text-slate-400">{viewItem.complaintCode}</div>
                <h2 className="text-base font-black text-slate-800 dark:text-slate-100">{viewItem.subject}</h2>
              </div>
              <button type="button" onClick={() => setViewItem(null)} className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="bg-slate-50 dark:bg-slate-900/60 p-3 rounded-xl space-y-1">
                <div className="font-bold text-slate-700 dark:text-slate-200">
                  {viewItem.complaintAbout === 'Student'
                    ? `Student: ${viewItem.studentName} (${viewItem.className} - ${viewItem.sectionName})`
                    : `${viewItem.departmentRole} • ${viewItem.involvedPerson}`}
                </div>
                <div className="text-slate-400 text-[11px]">Reported by: {viewItem.reportedBy || 'Teacher'} · {viewItem.createdDate}</div>
              </div>

              <div>
                <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">Incident Details</div>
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
                  placeholder="Add resolution or action taken notes..."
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
