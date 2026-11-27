'use server'

import pool from '@/lib/db'
import { getSession } from '@/lib/session'

export interface IncomeItem {
  id: string
  transId: string
  incomeType: string
  amount: string
  rawAmount: number
  paymentMode: 'Cash' | 'UPI' | 'RTGS' | 'Bank Transfer' | 'Cheque'
  receivedDate: string
  receivedFrom: string
  paymentAccount?: string
  status: 'Paid' | 'Unpaid'
  notes?: string
  invoiceUrl?: string
  createdAt?: string
}

export interface IncomeCategoryItem {
  id: string
  name: string
  description: string
  incomeCount?: number
  totalAmount?: number
  createdAt: string
}

const DEFAULT_INCOME_CATEGORIES = [
  { name: 'Donations, Trusts & Endowments', description: 'Voluntary charitable donations, trust aid, and educational endowments' },
  { name: 'Canteen & Cafeteria Lease', description: 'Monthly lease rental received from campus cafeteria contractor' },
  { name: 'Uniform, Books & Merchandise', description: 'Proceeds from institutional student uniform, bags, and stationery sets' },
  { name: 'Event & Sports Sponsorships', description: 'Corporate sponsorships for annual athletic meet and academic festivals' },
  { name: 'Alumni Association Funds', description: 'Contributions and gifts received from alumni network members' },
  { name: 'Bank Savings Interest & Deposits', description: 'Quarterly bank interest received on institutional deposits and sweep accounts' },
  { name: 'Campus Hall & Auditorium Rental', description: 'External rental proceeds from hiring campus auditorium and sports grounds' }
]

export async function ensureIncomeTables() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS institute_income_categories (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        institution_id VARCHAR(255) NOT NULL DEFAULT 'default-inst',
        name VARCHAR(255) NOT NULL,
        description TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS institute_income (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        institution_id VARCHAR(255) NOT NULL DEFAULT 'default-inst',
        trans_id VARCHAR(100),
        category VARCHAR(255) NOT NULL,
        amount NUMERIC(12,2) NOT NULL DEFAULT 0,
        payment_mode VARCHAR(100) DEFAULT 'Bank Transfer',
        income_date DATE DEFAULT CURRENT_DATE,
        received_from VARCHAR(255),
        payment_account VARCHAR(100) DEFAULT 'School Bank Account',
        status VARCHAR(50) DEFAULT 'Paid',
        notes TEXT,
        invoice_url TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );

      ALTER TABLE institute_income ADD COLUMN IF NOT EXISTS trans_id VARCHAR(100);
      ALTER TABLE institute_income ADD COLUMN IF NOT EXISTS payment_mode VARCHAR(100) DEFAULT 'Bank Transfer';
      ALTER TABLE institute_income ADD COLUMN IF NOT EXISTS received_from VARCHAR(255);
      ALTER TABLE institute_income ADD COLUMN IF NOT EXISTS payment_account VARCHAR(100) DEFAULT 'School Bank Account';
      ALTER TABLE institute_income ADD COLUMN IF NOT EXISTS notes TEXT;
      ALTER TABLE institute_income ADD COLUMN IF NOT EXISTS invoice_url TEXT;
      ALTER TABLE institute_income ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();
    `)

    // Seed default categories if empty
    const catCheck = await pool.query(`SELECT COUNT(*) FROM institute_income_categories`)
    if (parseInt(catCheck.rows[0].count, 10) === 0) {
      for (const cat of DEFAULT_INCOME_CATEGORIES) {
        await pool.query(
          `INSERT INTO institute_income_categories (name, description) VALUES ($1, $2)`,
          [cat.name, cat.description]
        )
      }
    }

    // Seed sample income if empty
    const incCheck = await pool.query(`SELECT COUNT(*) FROM institute_income`)
    if (parseInt(incCheck.rows[0].count, 10) === 0) {
      const sampleIncomes = [
        {
          ref: 'INC-2026-9041',
          cat: 'Canteen & Cafeteria Lease',
          amt: 25000,
          mode: 'Bank Transfer',
          date: '2026-11-10',
          from: 'Shree Krishna Caterers (Canteen Operator)',
          account: 'HDFC Bank Ltd',
          status: 'Paid',
          notes: 'Monthly campus cafeteria lease rent for November 2026'
        },
        {
          ref: 'INC-2026-9045',
          cat: 'Event & Sports Sponsorships',
          amt: 50000,
          mode: 'RTGS',
          date: '2026-11-18',
          from: 'Apex Sports India Pvt Ltd',
          account: 'HDFC Bank Ltd',
          status: 'Paid',
          notes: 'Platinum sponsor contribution for Annual Inter-School Sports Meet'
        },
        {
          ref: 'INC-2026-9048',
          cat: 'Alumni Association Funds',
          amt: 15000,
          mode: 'UPI',
          date: '2026-11-23',
          from: 'Alumni Welfare Chapter (Batch of 2018)',
          account: 'HDFC Bank Ltd',
          status: 'Paid',
          notes: 'Student library digital reference books support grant'
        }
      ]

      for (const item of sampleIncomes) {
        await pool.query(
          `INSERT INTO institute_income (trans_id, category, amount, payment_mode, income_date, received_from, payment_account, status, notes)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [item.ref, item.cat, item.amt, item.mode, item.date, item.from, item.account, item.status, item.notes]
        )
      }
    }
  } catch (err) {
    console.error('ensureIncomeTables error:', err)
  }
}

// ── INCOME CRUD ──

export async function fetchIncomes(): Promise<{ success: boolean; data: IncomeItem[]; error?: string }> {
  try {
    await ensureIncomeTables()
    const res = await pool.query(`
      SELECT id, trans_id, category, amount, payment_mode,
             TO_CHAR(income_date, 'YYYY-MM-DD') as income_date,
             received_from, payment_account, status, notes, invoice_url, created_at
      FROM institute_income
      ORDER BY income_date DESC, created_at DESC
    `)

    const data: IncomeItem[] = res.rows.map((r: any) => {
      const amt = parseFloat(r.amount || '0')
      return {
        id: String(r.id),
        transId: r.trans_id || `INC-${String(r.id).slice(0, 8)}`,
        incomeType: r.category || 'General Income',
        amount: `₹${Math.round(amt).toLocaleString('en-IN')}/-`,
        rawAmount: amt,
        paymentMode: (r.payment_mode as any) || 'Bank Transfer',
        receivedDate: r.income_date || new Date().toISOString().split('T')[0],
        receivedFrom: r.received_from || 'External Party',
        paymentAccount: r.payment_account || 'School Bank Account',
        status: (r.status as any) || 'Paid',
        notes: r.notes || '',
        invoiceUrl: r.invoice_url || '',
        createdAt: r.created_at ? new Date(r.created_at).toISOString() : ''
      }
    })

    return { success: true, data }
  } catch (err: any) {
    console.error('fetchIncomes error:', err)
    return { success: false, data: [], error: err.message || 'Failed to fetch incomes' }
  }
}

export async function saveIncome(payload: {
  id?: string
  transId?: string
  category: string
  amount: number
  paymentMode: string
  incomeDate: string
  receivedFrom: string
  paymentAccount?: string
  status?: string
  notes?: string
}): Promise<{ success: boolean; id?: string; error?: string }> {
  try {
    await ensureIncomeTables()
    const tId = payload.transId || `INC-2026-${Math.floor(1000 + Math.random() * 9000)}`
    const pAccount = payload.paymentAccount || 'School Bank Account'
    const statusVal = payload.status || 'Paid'

    if (payload.id && !payload.id.startsWith('inc-local-') && !payload.id.startsWith('temp-')) {
      await pool.query(
        `UPDATE institute_income
         SET trans_id = $1, category = $2, amount = $3, payment_mode = $4,
             income_date = $5, received_from = $6, payment_account = $7,
             status = $8, notes = $9, updated_at = NOW()
         WHERE id = $10`,
        [tId, payload.category, payload.amount, payload.paymentMode, payload.incomeDate, payload.receivedFrom, pAccount, statusVal, payload.notes || '', payload.id]
      )
      return { success: true, id: payload.id }
    } else {
      const insRes = await pool.query(
        `INSERT INTO institute_income (trans_id, category, amount, payment_mode, income_date, received_from, payment_account, status, notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING id`,
        [tId, payload.category, payload.amount, payload.paymentMode, payload.incomeDate, payload.receivedFrom, pAccount, statusVal, payload.notes || '']
      )
      return { success: true, id: String(insRes.rows[0].id) }
    }
  } catch (err: any) {
    console.error('saveIncome error:', err)
    return { success: false, error: err.message || 'Failed to save income' }
  }
}

export async function deleteIncome(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    await ensureIncomeTables()
    await pool.query(`DELETE FROM institute_income WHERE id = $1`, [id])
    return { success: true }
  } catch (err: any) {
    console.error('deleteIncome error:', err)
    return { success: false, error: err.message || 'Failed to delete income' }
  }
}

// ── INCOME CATEGORIES CRUD ──

export async function fetchIncomeCategories(): Promise<{ success: boolean; data: IncomeCategoryItem[]; error?: string }> {
  try {
    await ensureIncomeTables()
    const res = await pool.query(`
      SELECT c.id, c.name, c.description, TO_CHAR(c.created_at, 'YYYY-MM-DD HH12:MI AM') as created_at,
             COUNT(i.id) as income_count,
             COALESCE(SUM(i.amount), 0) as total_amount
      FROM institute_income_categories c
      LEFT JOIN institute_income i ON c.name = i.category
      GROUP BY c.id, c.name, c.description, c.created_at
      ORDER BY c.name ASC
    `)

    const data: IncomeCategoryItem[] = res.rows.map((r: any) => ({
      id: String(r.id),
      name: r.name,
      description: r.description || '',
      incomeCount: parseInt(r.income_count || '0', 10),
      totalAmount: parseFloat(r.total_amount || '0'),
      createdAt: r.created_at || ''
    }))

    return { success: true, data }
  } catch (err: any) {
    console.error('fetchIncomeCategories error:', err)
    return { success: false, data: [], error: err.message || 'Failed to fetch income categories' }
  }
}

export async function saveIncomeCategory(payload: {
  id?: string
  name: string
  description?: string
}): Promise<{ success: boolean; id?: string; error?: string }> {
  try {
    await ensureIncomeTables()
    if (!payload.name.trim()) {
      return { success: false, error: 'Category name is required' }
    }

    if (payload.id && !payload.id.startsWith('cat-local-') && !payload.id.startsWith('temp-')) {
      await pool.query(
        `UPDATE institute_income_categories
         SET name = $1, description = $2, updated_at = NOW()
         WHERE id = $3`,
        [payload.name.trim(), payload.description || '', payload.id]
      )
      return { success: true, id: payload.id }
    } else {
      const ins = await pool.query(
        `INSERT INTO institute_income_categories (name, description)
         VALUES ($1, $2)
         RETURNING id`,
        [payload.name.trim(), payload.description || '']
      )
      return { success: true, id: String(ins.rows[0].id) }
    }
  } catch (err: any) {
    console.error('saveIncomeCategory error:', err)
    return { success: false, error: err.message || 'Failed to save income category' }
  }
}

export async function deleteIncomeCategory(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    await ensureIncomeTables()
    await pool.query(`DELETE FROM institute_income_categories WHERE id = $1`, [id])
    return { success: true }
  } catch (err: any) {
    console.error('deleteIncomeCategory error:', err)
    return { success: false, error: err.message || 'Failed to delete income category' }
  }
}
