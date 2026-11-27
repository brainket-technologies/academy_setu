'use client'

import React, { useState, useEffect } from 'react'
import {
  Search, Pencil, Trash2, CheckCircle2, Plus, Tag, RefreshCw,
  FolderPlus, Layers, AlertCircle, X, Check, BarChart3, ArrowRight
} from 'lucide-react'
import {
  fetchExpenseCategories,
  saveExpenseCategory,
  deleteExpenseCategory,
  ExpenseCategoryItem
} from '../actions'

export default function ExpensesCategoryPage() {
  const [categories, setCategories] = useState<ExpenseCategoryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')

  // Form input fields
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [editId, setEditId] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const [toastMsg, setToastMsg] = useState('')
  const [toastOpen, setToastOpen] = useState(false)

  const showToast = (msg: string) => {
    setToastMsg(msg)
    setToastOpen(true)
    setTimeout(() => setToastOpen(false), 3000)
  }

  const loadCategories = async () => {
    setLoading(true)
    try {
      const res = await fetchExpenseCategories()
      if (res.success && res.data) {
        setCategories(res.data)
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem('expense_categories', JSON.stringify(res.data))
          } catch {}
        }
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCategories()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      alert('Please enter a Category Name.')
      return
    }

    setSubmitting(true)
    try {
      const res = await saveExpenseCategory({
        id: editId || undefined,
        name: name.trim(),
        description: description.trim()
      })

      if (res.success) {
        showToast(editId ? 'Expense category updated successfully!' : 'Expense category created successfully!')
        setName('')
        setDescription('')
        setEditId(null)
        await loadCategories()
      } else {
        alert(res.error || 'Failed to save category')
      }
    } catch (err: any) {
      alert(err.message || 'Error saving category')
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = (c: ExpenseCategoryItem) => {
    setEditId(c.id)
    setName(c.name)
    setDescription(c.description || '')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleCancelEdit = () => {
    setEditId(null)
    setName('')
    setDescription('')
  }

  const handleDelete = async (id: string, catName: string) => {
    if (confirm(`Are you sure you want to delete the expense category "${catName}"?`)) {
      try {
        const res = await deleteExpenseCategory(id)
        if (res.success) {
          showToast('Category deleted successfully!')
          await loadCategories()
        } else {
          alert(res.error || 'Failed to delete category')
        }
      } catch (err: any) {
        alert(err.message || 'Error deleting category')
      }
    }
  }

  const filtered = categories.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    c.description.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const totalSpentAcrossAll = categories.reduce((sum, c) => sum + (c.totalAmount || 0), 0)
  const totalEntriesAcrossAll = categories.reduce((sum, c) => sum + (c.expenseCount || 0), 0)

  return (
    <div className="flex flex-col gap-6 w-full pb-10 animate-in fade-in duration-300">
      
      {/* Header */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-black text-slate-800 dark:text-slate-100">Expenses Category</h1>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-50 text-teal-700 border border-teal-200/60">
              {categories.length} Categories
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">Manage operational expense classifications, budgets, and reporting heads</p>
        </div>

        <button 
          onClick={loadCategories}
          disabled={loading}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-teal-600' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Reporting Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Categories</p>
            <h3 className="text-xl font-black text-slate-800 dark:text-slate-100 mt-0.5">{categories.length}</h3>
            <p className="text-[10px] text-slate-400 font-medium">Active expense heads</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <Layers className="w-5 h-5 text-blue-600" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Logged Entries</p>
            <h3 className="text-xl font-black text-teal-600 mt-0.5">{totalEntriesAcrossAll}</h3>
            <p className="text-[10px] text-slate-400 font-medium">Recorded expense vouchers</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center font-bold">
            <Tag className="w-5 h-5 text-teal-600" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Cumulative Expenditure</p>
            <h3 className="text-xl font-black text-purple-600 mt-0.5">₹{Math.round(totalSpentAcrossAll).toLocaleString('en-IN')}</h3>
            <p className="text-[10px] text-slate-400 font-medium">Total logged spending</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
            ₹
          </div>
        </div>
      </div>

      {/* Main Dual-Column Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left: Create / Edit Form */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 shadow-sm h-fit">
          <div className="flex items-center justify-between border-b pb-3 mb-4">
            <h2 className="text-sm font-black text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <FolderPlus className="w-4 h-4 text-teal-600" />
              <span>{editId ? 'Edit Category' : 'Create New Category'}</span>
            </h2>
            {editId && (
              <button 
                onClick={handleCancelEdit}
                className="text-[11px] font-bold text-slate-400 hover:text-slate-600 flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" /> Cancel
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 text-xs font-semibold text-slate-700">
            <div className="space-y-1">
              <label className="text-slate-600 font-bold">Category Name *</label>
              <input 
                type="text" 
                placeholder="e.g. Electricity, Lab Equipment, Fuel"
                value={name}
                onChange={e => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl outline-none focus:border-teal-500 font-semibold"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-slate-600 font-bold">Description / Purpose</label>
              <textarea 
                rows={4}
                placeholder="Brief explanation of items categorized under this head..."
                value={description}
                onChange={e => setDescription(e.target.value)}
                className="w-full px-3.5 py-2 border border-slate-200 rounded-xl outline-none focus:border-teal-500 font-normal resize-none"
              />
            </div>

            <div className="pt-2">
              <button 
                type="submit" 
                disabled={submitting}
                className="w-full py-2.5 bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {submitting ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : editId ? (
                  <Check className="w-4 h-4" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
                <span>{editId ? 'Update Category' : 'Save Category'}</span>
              </button>
            </div>
          </form>
        </div>

        {/* Right: Category Listing Table */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 shadow-sm flex flex-col gap-4">
          
          {/* Search Box */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-b pb-4">
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-3.5 h-3.5" />
              <input 
                type="text" 
                placeholder="Search category name or description..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-teal-500 font-semibold"
              />
            </div>
            <span className="text-xs text-slate-400 font-medium whitespace-nowrap">
              Showing <strong>{filtered.length}</strong> of {categories.length} categories
            </span>
          </div>

          {/* Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-100 font-semibold">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-slate-50 font-black text-slate-600 border-b">
                <tr>
                  <th className="px-4 py-3 w-12 text-center">S. No.</th>
                  <th className="px-4 py-3">Category Name</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-3 py-3 text-center">Logged Entries</th>
                  <th className="px-4 py-3 text-right">Total Spent</th>
                  <th className="px-4 py-3 text-center w-24">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((cat, idx) => (
                  <tr key={cat.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/60 transition-colors">
                    <td className="px-4 py-3.5 text-center text-slate-400 font-medium">{idx + 1}.</td>
                    <td className="px-4 py-3.5">
                      <div className="font-bold text-slate-800 flex items-center gap-1.5">
                        <Tag className="w-3.5 h-3.5 text-teal-600 flex-shrink-0" />
                        <span>{cat.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-500 font-normal max-w-xs truncate">
                      {cat.description || '—'}
                    </td>
                    <td className="px-3 py-3.5 text-center">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700">
                        {cat.expenseCount || 0}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right font-black text-slate-800">
                      ₹{Math.round(cat.totalAmount || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => handleEdit(cat)}
                          className="w-7 h-7 rounded-lg bg-teal-50 text-teal-600 hover:bg-teal-100 flex items-center justify-center transition-colors"
                          title="Edit Category"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(cat.id, cat.name)}
                          className="w-7 h-7 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 flex items-center justify-center transition-colors"
                          title="Delete Category"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400 font-bold">
                      No expense categories found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

        </div>

      </div>

      {/* Toast Alert */}
      {toastOpen && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 animate-in slide-in-from-bottom-5 duration-300">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span className="text-xs font-bold">{toastMsg}</span>
        </div>
      )}

    </div>
  )
}
