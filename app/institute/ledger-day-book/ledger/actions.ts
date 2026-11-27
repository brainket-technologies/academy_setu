'use server'

import pool from '@/lib/db'
import { getSession } from '@/lib/session'

export interface ServerLedgerRecord {
  id: string
  referenceId: string
  txnId: string
  amount: string
  rawAmount: number
  txnType: 'CR' | 'DR'
  entryType: 'Fee' | 'Payroll' | 'Expenses' | 'Income'
  paymentMode: string
  date: string
  bankName: string
  partyName: string
  notes?: string
}

export async function fetchServerLedgerSources(): Promise<{
  success: boolean
  payrolls: ServerLedgerRecord[]
  fees: ServerLedgerRecord[]
  error?: string
}> {
  try {
    const session = await getSession('institute_session')
    const instId = session?.userId || 'default-inst'

    const payrollRecords: ServerLedgerRecord[] = []
    const seenTxnIds = new Set<string>()

    // 1. Fetch real recorded Payroll Transactions from institute_payroll_transactions
    try {
      const txRes = await pool.query(`
        SELECT tx.id, tx.payroll_id, tx.staff_id, tx.staff_name, tx.month_year, tx.amount,
               tx.payment_method, tx.transaction_id,
               TO_CHAR(tx.payment_date, 'YYYY-MM-DD') as payment_date,
               tx.account_details, tx.notes, tx.created_at,
               p.employee_id, p.role, p.department
        FROM institute_payroll_transactions tx
        LEFT JOIN institute_payroll p ON tx.payroll_id = p.id
        ORDER BY tx.payment_date DESC NULLS LAST, tx.created_at DESC
      `)

      txRes.rows.forEach((tx: any, idx: number) => {
        const amt = parseFloat(tx.amount || '0')
        if (amt > 0) {
          const tId = tx.transaction_id || `TXN-PAY-${String(tx.id).slice(0, 8)}`
          seenTxnIds.add(tId)

          // Extract real bank from account_details
          let bank = 'State Bank of India'
          if (tx.account_details) {
            try {
              const details = typeof tx.account_details === 'string' 
                ? JSON.parse(tx.account_details) 
                : tx.account_details
              if (details?.bankName) bank = details.bankName
            } catch {}
          }

          const rawD = tx.payment_date || (tx.created_at ? new Date(tx.created_at).toISOString().split('T')[0] : '')
          const formattedDate = rawD 
            ? new Date(rawD).toLocaleDateString('en-GB') + ' 11:30 AM'
            : '18/11/2026 11:30 AM'

          const empRef = tx.employee_id || tx.staff_id ? String(tx.employee_id || tx.staff_id).slice(-4) : String(idx + 101)

          payrollRecords.push({
            id: `pay-tx-${tx.id}`,
            referenceId: `#PAY-${empRef}`,
            txnId: tId,
            amount: `₹${Math.round(amt).toLocaleString('en-IN')}/-`,
            rawAmount: amt,
            txnType: 'DR',
            entryType: 'Payroll',
            paymentMode: tx.payment_method || 'Bank Transfer',
            date: formattedDate,
            bankName: bank,
            partyName: `${tx.staff_name}${tx.role ? ` (${tx.role})` : ''}`,
            notes: tx.notes || `Processed salary disbursement for ${tx.staff_name} (${tx.month_year})`
          })
        }
      })
    } catch (txErr) {
      console.warn('Could not query institute_payroll_transactions:', txErr)
    }

    // 2. Fetch any additional Paid Payroll records from institute_payroll
    try {
      const payrollRes = await pool.query(`
        SELECT id, staff_id, staff_name, user_type, role, department, employee_id,
               month_year, basic_salary, gross_salary, net_salary, paid_amount, pending_amount,
               status, payment_method, TO_CHAR(payment_date, 'YYYY-MM-DD') as payment_date,
               transaction_id, created_at
        FROM institute_payroll
        WHERE status = 'Paid' OR (paid_amount IS NOT NULL AND paid_amount > 0)
        ORDER BY payment_date DESC NULLS LAST, created_at DESC
      `)

      payrollRes.rows.forEach((r: any, idx: number) => {
        const amt = parseFloat(r.paid_amount || r.net_salary || '0')
        const tId = r.transaction_id || `TXN-PAY-${(r.month_year || '202611').replace('-', '')}-${String(r.id).slice(0, 4)}`
        
        if (amt > 0 && !seenTxnIds.has(tId)) {
          seenTxnIds.add(tId)
          const empId = r.employee_id || (r.staff_id ? String(r.staff_id).slice(-4) : String(idx + 201))
          const rawD = r.payment_date || (r.created_at ? new Date(r.created_at).toISOString().split('T')[0] : '')
          const formattedDate = rawD 
            ? new Date(rawD).toLocaleDateString('en-GB') + ' 02:30 PM'
            : (r.month_year ? `${r.month_year}-20 02:30 PM` : '20/11/2026 02:30 PM')

          payrollRecords.push({
            id: `pay-${r.id}`,
            referenceId: `#PAY-${empId}`,
            txnId: tId,
            amount: `₹${Math.round(amt).toLocaleString('en-IN')}/-`,
            rawAmount: amt,
            txnType: 'DR',
            entryType: 'Payroll',
            paymentMode: r.payment_method || 'Bank Transfer',
            date: formattedDate,
            bankName: 'State Bank of India',
            partyName: `${r.staff_name} (${r.role || r.user_type || 'Staff'})`,
            notes: `Salary payout for ${r.staff_name} (${r.month_year})`
          })
        }
      })
    } catch (payErr) {
      console.warn('Could not query institute_payroll:', payErr)
    }

    // 3. Fetch real database fee payments if table exists
    const feeRecords: ServerLedgerRecord[] = []
    try {
      const feeRes = await pool.query(`
        SELECT table_name FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'institute_fees_collection'
      `)
      if (feeRes.rows.length > 0) {
        const fcRows = await pool.query(`
          SELECT * FROM institute_fees_collection 
          WHERE status = 'Paid' OR (paid_amount IS NOT NULL AND paid_amount > 0)
          ORDER BY created_at DESC
        `)
        fcRows.rows.forEach((fc: any, idx: number) => {
          const amt = parseFloat(fc.paid_amount || fc.amount || '0')
          if (amt > 0) {
            feeRecords.push({
              id: `fee-db-${fc.id || idx}`,
              referenceId: `#FEE-${fc.admission_no || (idx + 101)}`,
              txnId: fc.receipt_no || fc.transaction_id || `REC-${fc.id}`,
              amount: `₹${Math.round(amt).toLocaleString('en-IN')}/-`,
              rawAmount: amt,
              txnType: 'CR',
              entryType: 'Fee',
              paymentMode: fc.payment_mode || 'UPI',
              date: fc.payment_date || new Date().toLocaleDateString('en-GB'),
              bankName: fc.bank_name || 'HDFC Bank - Fee A/C',
              partyName: fc.student_name || 'Student Fee',
              notes: fc.remarks || 'Fee collection receipt'
            })
          }
        })
      }
    } catch (fErr) {
      console.warn('Database fee check:', fErr)
    }

    return {
      success: true,
      payrolls: payrollRecords,
      fees: feeRecords
    }
  } catch (err: any) {
    console.error('fetchServerLedgerSources error:', err)
    return {
      success: false,
      payrolls: [],
      fees: [],
      error: err.message || 'Failed to fetch ledger sources'
    }
  }
}
