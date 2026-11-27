'use server'

import pool from '@/lib/db'
import { getSession } from '@/lib/session'

export interface ExpenseItem {
  id: string
  referenceNo: string
  expenseType: string
  amount: string
  rawAmount: number
  paymentMode: 'Cash' | 'UPI' | 'RTGS' | 'Bank Transfer' | 'Cheque'
  expenseDate: string
  paidBy: string
  paidTo: string
  paymentAccount?: string
  status: 'Paid' | 'Unpaid'
  notes?: string
  invoiceUrl?: string
  createdAt?: string
}

export interface ExpenseCategoryItem {
  id: string
  name: string
  description: string
  expenseCount?: number
  totalAmount?: number
  createdAt: string
}

const DEFAULT_EXPENSE_CATEGORIES = [
  { name: 'Electricity & Utility Bills', description: 'Monthly electricity, water supply, and municipal utility bills' },
  { name: 'Stationery, Books & Printing', description: 'Exam sheets, office stationery, question papers, and registers' },
  { name: 'Campus Maintenance & Repairs', description: 'Building whitewash, plumbing, electrical repairs, and civil works' },
  { name: 'Internet & Telecom Services', description: 'High-speed broadband, SMS gateway packs, and telephone charges' },
  { name: 'Sports, Annual & Cultural Events', description: 'Sports equipment, cultural meet, prizes, stage and sound setups' },
  { name: 'Transportation Fuel & Fleet Care', description: 'Diesel for school buses, bus insurance, fitness and servicing' },
  { name: 'Science & Computer Lab Supplies', description: 'Lab chemicals, apparatus, computer hardware peripherals & repair' },
  { name: 'Security & Sanitation Services', description: 'Campus security agency fees, sanitization, and housekeeping' }
]

export async function ensureExpenseTables() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS institute_expense_categories (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        institution_id VARCHAR(255) NOT NULL DEFAULT 'default-inst',
        name VARCHAR(255) NOT NULL,
        description TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS institute_expenses (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        institution_id VARCHAR(255) NOT NULL DEFAULT 'default-inst',
        reference_no VARCHAR(100),
        category VARCHAR(255) NOT NULL,
        amount NUMERIC(12,2) NOT NULL DEFAULT 0,
        payment_mode VARCHAR(100) DEFAULT 'Bank Transfer',
        expense_date DATE DEFAULT CURRENT_DATE,
        paid_by VARCHAR(255),
        paid_to VARCHAR(255),
        payment_account VARCHAR(100) DEFAULT 'School Bank Account',
        status VARCHAR(50) DEFAULT 'Paid',
        notes TEXT,
        invoice_url TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );

      ALTER TABLE institute_expenses ADD COLUMN IF NOT EXISTS reference_no VARCHAR(100);
      ALTER TABLE institute_expenses ADD COLUMN IF NOT EXISTS payment_mode VARCHAR(100) DEFAULT 'Bank Transfer';
      ALTER TABLE institute_expenses ADD COLUMN IF NOT EXISTS paid_by VARCHAR(255);
      ALTER TABLE institute_expenses ADD COLUMN IF NOT EXISTS paid_to VARCHAR(255);
      ALTER TABLE institute_expenses ADD COLUMN IF NOT EXISTS payment_account VARCHAR(100) DEFAULT 'School Bank Account';
      ALTER TABLE institute_expenses ADD COLUMN IF NOT EXISTS notes TEXT;
      ALTER TABLE institute_expenses ADD COLUMN IF NOT EXISTS invoice_url TEXT;
      ALTER TABLE institute_expenses ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();
    `)

    // Seed default categories if empty
    const catCheck = await pool.query(`SELECT COUNT(*) FROM institute_expense_categories`)
    if (parseInt(catCheck.rows[0].count, 10) === 0) {
      for (const cat of DEFAULT_EXPENSE_CATEGORIES) {
        await pool.query(
          `INSERT INTO institute_expense_categories (name, description) VALUES ($1, $2)`,
          [cat.name, cat.description]
        )
      }
    }

    // Seed sample expenses if empty
    const expCheck = await pool.query(`SELECT COUNT(*) FROM institute_expenses`)
    if (parseInt(expCheck.rows[0].count, 10) === 0) {
      const sampleExpenses = [
        {
          ref: 'EXP-2026-8810',
          cat: 'Electricity & Utility Bills',
          amt: 18450,
          mode: 'Bank Transfer',
          date: '2026-11-20',
          paidBy: 'Accounts Officer',
          paidTo: 'State Electricity Board',
          account: 'HDFC Bank Ltd',
          status: 'Paid',
          notes: 'Main campus electricity consumption bill cleared'
        },
        {
          ref: 'EXP-2026-8812',
          cat: 'Stationery, Books & Printing',
          amt: 12600,
          mode: 'UPI',
          date: '2026-11-22',
          paidBy: 'Store Incharge',
          paidTo: 'Vikas Printers & Book Depot',
          account: 'HDFC Bank Ltd',
          status: 'Paid',
          notes: 'Half-yearly examination question papers and answer booklets'
        },
        {
          ref: 'EXP-2026-8815',
          cat: 'Campus Maintenance & Repairs',
          amt: 7500,
          mode: 'Cash',
          date: '2026-11-24',
          paidBy: 'Admin Supervisor',
          paidTo: 'Ramesh Plumbing & Sanitary Works',
          account: 'Cash Counter',
          status: 'Paid',
          notes: 'Water pipeline overhaul in senior secondary block'
        }
      ]

      for (const item of sampleExpenses) {
        await pool.query(
          `INSERT INTO institute_expenses (reference_no, category, amount, payment_mode, expense_date, paid_by, paid_to, payment_account, status, notes)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
          [item.ref, item.cat, item.amt, item.mode, item.date, item.paidBy, item.paidTo, item.account, item.status, item.notes]
        )
      }
    }
  } catch (err) {
    console.error('ensureExpenseTables error:', err)
  }
}

// ── EXPENSES CRUD ──

export async function fetchExpenses(): Promise<{ success: boolean; data: ExpenseItem[]; error?: string }> {
  try {
    await ensureExpenseTables()
    const res = await pool.query(`
      SELECT id, reference_no, category, amount, payment_mode,
             TO_CHAR(expense_date, 'YYYY-MM-DD') as expense_date,
             paid_by, paid_to, payment_account, status, notes, invoice_url, created_at
      FROM institute_expenses
      ORDER BY expense_date DESC, created_at DESC
    `)

    const data: ExpenseItem[] = res.rows.map((r: any) => {
      const amt = parseFloat(r.amount || '0')
      return {
        id: String(r.id),
        referenceNo: r.reference_no || `EXP-${String(r.id).slice(0, 8)}`,
        expenseType: r.category || 'General Expense',
        amount: `₹${Math.round(amt).toLocaleString('en-IN')}/-`,
        rawAmount: amt,
        paymentMode: (r.payment_mode as any) || 'Bank Transfer',
        expenseDate: r.expense_date || new Date().toISOString().split('T')[0],
        paidBy: r.paid_by || 'Admin',
        paidTo: r.paid_to || 'Vendor',
        paymentAccount: r.payment_account || 'School Bank Account',
        status: (r.status as any) || 'Paid',
        notes: r.notes || '',
        invoiceUrl: r.invoice_url || '',
        createdAt: r.created_at ? new Date(r.created_at).toISOString() : ''
      }
    })

    return { success: true, data }
  } catch (err: any) {
    console.error('fetchExpenses error:', err)
    return { success: false, data: [], error: err.message || 'Failed to fetch expenses' }
  }
}

export async function saveExpense(payload: {
  id?: string
  referenceNo?: string
  category: string
  amount: number
  paymentMode: string
  expenseDate: string
  paidBy: string
  paidTo: string
  paymentAccount?: string
  status?: string
  notes?: string
}): Promise<{ success: boolean; id?: string; error?: string }> {
  try {
    await ensureExpenseTables()
    const refNo = payload.referenceNo || `EXP-2026-${Math.floor(1000 + Math.random() * 9000)}`
    const pAccount = payload.paymentAccount || 'School Bank Account'
    const statusVal = payload.status || 'Paid'

    if (payload.id && !payload.id.startsWith('exp-local-') && !payload.id.startsWith('temp-')) {
      // Update existing
      await pool.query(
        `UPDATE institute_expenses
         SET reference_no = $1, category = $2, amount = $3, payment_mode = $4,
             expense_date = $5, paid_by = $6, paid_to = $7, payment_account = $8,
             status = $9, notes = $10, updated_at = NOW()
         WHERE id = $11`,
        [refNo, payload.category, payload.amount, payload.paymentMode, payload.expenseDate, payload.paidBy, payload.paidTo, pAccount, statusVal, payload.notes || '', payload.id]
      )
      return { success: true, id: payload.id }
    } else {
      // Insert new
      const insRes = await pool.query(
        `INSERT INTO institute_expenses (reference_no, category, amount, payment_mode, expense_date, paid_by, paid_to, payment_account, status, notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING id`,
        [refNo, payload.category, payload.amount, payload.paymentMode, payload.expenseDate, payload.paidBy, payload.paidTo, pAccount, statusVal, payload.notes || '']
      )
      return { success: true, id: String(insRes.rows[0].id) }
    }
  } catch (err: any) {
    console.error('saveExpense error:', err)
    return { success: false, error: err.message || 'Failed to save expense' }
  }
}

export async function deleteExpense(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    await ensureExpenseTables()
    await pool.query(`DELETE FROM institute_expenses WHERE id = $1`, [id])
    return { success: true }
  } catch (err: any) {
    console.error('deleteExpense error:', err)
    return { success: false, error: err.message || 'Failed to delete expense' }
  }
}

// ── EXPENSE CATEGORIES CRUD ──

export async function fetchExpenseCategories(): Promise<{ success: boolean; data: ExpenseCategoryItem[]; error?: string }> {
  try {
    await ensureExpenseTables()
    const res = await pool.query(`
      SELECT c.id, c.name, c.description, TO_CHAR(c.created_at, 'YYYY-MM-DD HH12:MI AM') as created_at,
             COUNT(e.id) as expense_count,
             COALESCE(SUM(e.amount), 0) as total_amount
      FROM institute_expense_categories c
      LEFT JOIN institute_expenses e ON c.name = e.category
      GROUP BY c.id, c.name, c.description, c.created_at
      ORDER BY c.name ASC
    `)

    const data: ExpenseCategoryItem[] = res.rows.map((r: any) => ({
      id: String(r.id),
      name: r.name,
      description: r.description || '',
      expenseCount: parseInt(r.expense_count || '0', 10),
      totalAmount: parseFloat(r.total_amount || '0'),
      createdAt: r.created_at || ''
    }))

    return { success: true, data }
  } catch (err: any) {
    console.error('fetchExpenseCategories error:', err)
    return { success: false, data: [], error: err.message || 'Failed to fetch categories' }
  }
}

export async function saveExpenseCategory(payload: {
  id?: string
  name: string
  description?: string
}): Promise<{ success: boolean; id?: string; error?: string }> {
  try {
    await ensureExpenseTables()
    if (!payload.name.trim()) {
      return { success: false, error: 'Category name is required' }
    }

    if (payload.id && !payload.id.startsWith('cat-local-') && !payload.id.startsWith('temp-')) {
      await pool.query(
        `UPDATE institute_expense_categories
         SET name = $1, description = $2, updated_at = NOW()
         WHERE id = $3`,
        [payload.name.trim(), payload.description || '', payload.id]
      )
      return { success: true, id: payload.id }
    } else {
      const ins = await pool.query(
        `INSERT INTO institute_expense_categories (name, description)
         VALUES ($1, $2)
         RETURNING id`,
        [payload.name.trim(), payload.description || '']
      )
      return { success: true, id: String(ins.rows[0].id) }
    }
  } catch (err: any) {
    console.error('saveExpenseCategory error:', err)
    return { success: false, error: err.message || 'Failed to save category' }
  }
}

export async function deleteExpenseCategory(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    await ensureExpenseTables()
    await pool.query(`DELETE FROM institute_expense_categories WHERE id = $1`, [id])
    return { success: true }
  } catch (err: any) {
    console.error('deleteExpenseCategory error:', err)
    return { success: false, error: err.message || 'Failed to delete category' }
  }
}
