'use server'

import pool from '@/lib/db'
import { getSession } from '@/lib/session'

export interface StaffOption {
  id: string
  name: string
  role: string
  type: 'Employee' | 'Teacher' | 'Staff'
  contact?: string
  email?: string
}

export interface BankAccountOption {
  id: string
  bankName: string
  accountNo: string
  ifscCode: string
  branchName: string
  accountHolderName: string
  upiId?: string
  openingBalance?: number
  status?: 'Active' | 'Inactive'
  createdAt?: string
  receiverCount?: number
  verifierCount?: number
  pendingTotal?: number
  verifiedTotal?: number
}

export interface CashReceiverRecord {
  id: string
  receiverName: string
  receiverRole: string
  staffId?: string
  bankName: string
  bankAccountNo: string
  bankIfsc?: string
  feeType: string
  walletBalance: number // Cash in hand pending verifier deposit
  status: 'Active' | 'Inactive'
  createdAt: string
  pendingCount?: number
}

export interface ReceiverDetailRecord extends CashReceiverRecord {
  totalPendingAmount: number
  totalVerifiedAmount: number
  totalLifetimeAmount: number
  pendingCount: number
  verifiedCount: number
  totalVouchersCount: number
  settlementRate: number
}

export interface CashVerificationItem {
  id: string
  receiverId?: string
  receiverName: string
  receiverRole: string
  studentName: string
  studentId?: string
  receiptNo: string
  feeType: string
  amount: number
  bankName: string
  bankAccountNo: string
  collectionDate: string
  status: 'Pending' | 'Verified & Deposited' | 'Rejected'
  verifiedAt?: string
  verifiedBy?: string
  depositRef?: string
  notes?: string
}

export interface VerifierRecord {
  id: string
  name: string
  employeeId?: string
  role: string
  email?: string
  contact?: string
  assignedBankName: string
  assignedAccountNo: string
  status: 'Active' | 'Inactive'
  createdAt: string
  totalVerifiedAmount: number
  totalPendingAmount: number
  verifiedCount: number
  pendingCount: number
}

export interface OnlineManualSettings {
  enabled: boolean
  receiverName: string
  bankName: string
  accountNo: string
  ifscCode: string
  branchName: string
  upiId: string
  instructions: string
  showToStudents: boolean
  qrCodeUrl?: string
}

const DEFAULT_BANKS: BankAccountOption[] = [
  {
    id: 'bank-1',
    bankName: 'HDFC Bank Ltd',
    accountNo: '50100492817263',
    ifscCode: 'HDFC0001824',
    branchName: 'Knowledge Park, New Delhi',
    accountHolderName: 'Cosmopolitan Institute Fee Account',
    upiId: 'cosmopolitan.inst@okhdfcbank'
  },
  {
    id: 'bank-2',
    bankName: 'State Bank of India',
    accountNo: '382910482910',
    ifscCode: 'SBIN0004821',
    branchName: 'Institutional Enclave, New Delhi',
    accountHolderName: 'Cosmopolitan Academic Collections',
    upiId: 'cosmopolitan.inst@sbi'
  },
  {
    id: 'bank-3',
    bankName: 'ICICI Bank Ltd',
    accountNo: '109205001948',
    ifscCode: 'ICIC0001092',
    branchName: 'Sector 62, Institutional Branch',
    accountHolderName: 'Cosmopolitan General Fund',
    upiId: 'cosmopolitan.gen@icici'
  },
  {
    id: 'bank-4',
    bankName: 'Punjab National Bank',
    accountNo: '0928000100281',
    ifscCode: 'PUNB0092800',
    branchName: 'Main Enclave, New Delhi',
    accountHolderName: 'Cosmopolitan Trust Operations',
    upiId: 'cosmopolitan.ops@okpnb'
  }
]

export async function ensurePaymentSettingsTables() {
  try {
    // 1. Table for Cash Receivers
    await pool.query(`
      CREATE TABLE IF NOT EXISTS institute_cash_receivers (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        institution_id VARCHAR(255) NOT NULL DEFAULT 'default-inst',
        receiver_name VARCHAR(255) NOT NULL,
        receiver_role VARCHAR(100) NOT NULL,
        staff_id VARCHAR(100),
        bank_name VARCHAR(255) NOT NULL,
        bank_account_no VARCHAR(100) NOT NULL,
        bank_ifsc VARCHAR(50),
        fee_type VARCHAR(100) DEFAULT 'All Fee',
        wallet_balance NUMERIC DEFAULT 0,
        status VARCHAR(50) DEFAULT 'Active',
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `)

    // 2. Table for Cash Verification Queue
    await pool.query(`
      CREATE TABLE IF NOT EXISTS institute_cash_verification_queue (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        institution_id VARCHAR(255) NOT NULL DEFAULT 'default-inst',
        receiver_id VARCHAR(255),
        receiver_name VARCHAR(255) NOT NULL,
        receiver_role VARCHAR(100),
        student_name VARCHAR(255) NOT NULL,
        student_id VARCHAR(100),
        receipt_no VARCHAR(100) NOT NULL,
        fee_type VARCHAR(100) DEFAULT 'Monthly Fee',
        amount NUMERIC NOT NULL,
        bank_name VARCHAR(255) NOT NULL,
        bank_account_no VARCHAR(100),
        collection_date TIMESTAMPTZ DEFAULT NOW(),
        status VARCHAR(50) DEFAULT 'Pending',
        verified_at TIMESTAMPTZ,
        verified_by VARCHAR(255),
        deposit_ref VARCHAR(100),
        notes TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `)

    // 3. Table for Verifiers (Authorized staff who verify transactions on the basis of bank account)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS institute_verifiers (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        institution_id VARCHAR(255) NOT NULL DEFAULT 'default-inst',
        name VARCHAR(255) NOT NULL,
        employee_id VARCHAR(100),
        role VARCHAR(100) NOT NULL,
        email VARCHAR(255),
        contact VARCHAR(100),
        assigned_bank_name VARCHAR(255) NOT NULL,
        assigned_account_no VARCHAR(100) NOT NULL,
        status VARCHAR(50) DEFAULT 'Active',
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `)

    // 4. Table for Online Manual Settings
    await pool.query(`
      CREATE TABLE IF NOT EXISTS institute_online_manual_settings (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        institution_id VARCHAR(255) NOT NULL DEFAULT 'default-inst',
        enabled BOOLEAN DEFAULT true,
        receiver_name VARCHAR(255) DEFAULT 'Cosmopolitan Institute Fee Desk',
        bank_name VARCHAR(255) DEFAULT 'HDFC Bank Ltd',
        account_no VARCHAR(100) DEFAULT '50100492817263',
        ifsc_code VARCHAR(50) DEFAULT 'HDFC0001824',
        branch_name VARCHAR(255) DEFAULT 'Knowledge Park, New Delhi',
        upi_id VARCHAR(100) DEFAULT 'cosmopolitan.inst@okhdfcbank',
        instructions TEXT DEFAULT 'Transfer the exact fee amount via UPI or NetBanking and upload the transaction screenshot with UTR reference.',
        show_to_students BOOLEAN DEFAULT true,
        qr_code_url TEXT,
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `)

    // 5. Table for Institute Bank Accounts
    await pool.query(`
      CREATE TABLE IF NOT EXISTS institute_bank_accounts (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        institution_id VARCHAR(255) NOT NULL DEFAULT 'default-inst',
        bank_name VARCHAR(255) NOT NULL,
        account_holder_name VARCHAR(255) NOT NULL,
        account_no VARCHAR(100) NOT NULL,
        ifsc_code VARCHAR(50) NOT NULL,
        branch_name VARCHAR(255),
        upi_id VARCHAR(100),
        opening_balance NUMERIC DEFAULT 0,
        status VARCHAR(50) DEFAULT 'Active',
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `)

    // Seed default bank accounts if empty
    const bankCount = await pool.query(`SELECT COUNT(*) FROM institute_bank_accounts`)
    if (parseInt(bankCount.rows[0].count) === 0) {
      await pool.query(`
        INSERT INTO institute_bank_accounts 
          (bank_name, account_holder_name, account_no, ifsc_code, branch_name, upi_id, opening_balance, status)
        VALUES
          ('HDFC Bank Ltd', 'Cosmopolitan Institute Fee Account', '50100492817263', 'HDFC0001824', 'Knowledge Park, New Delhi', 'cosmopolitan.inst@okhdfcbank', 50000, 'Active'),
          ('State Bank of India', 'Cosmopolitan Academic Collections', '382910482910', 'SBIN0004821', 'Institutional Enclave, New Delhi', 'cosmopolitan.inst@sbi', 25000, 'Active'),
          ('ICICI Bank Ltd', 'Cosmopolitan General Fund', '109205001948', 'ICIC0001092', 'Sector 62, Institutional Branch', 'cosmopolitan.gen@icici', 10000, 'Active'),
          ('Punjab National Bank', 'Cosmopolitan Trust Operations', '0928000100281', 'PUNB0092800', 'Main Enclave, New Delhi', 'cosmopolitan.ops@okpnb', 15000, 'Active')
      `)
    }

    // Seed default receivers if empty
    const recCount = await pool.query(`SELECT COUNT(*) FROM institute_cash_receivers`)
    if (parseInt(recCount.rows[0].count) === 0) {
      await pool.query(`
        INSERT INTO institute_cash_receivers (receiver_name, receiver_role, staff_id, bank_name, bank_account_no, bank_ifsc, fee_type, wallet_balance, status)
        VALUES 
          ('Aman Kuar', 'Senior Accountant', 'EMP-001', 'HDFC Bank Ltd', '50100492817263', 'HDFC0001824', 'All Fee', 32000, 'Active'),
          ('SK Verma', 'Chief Cashier', 'EMP-002', 'State Bank of India', '382910482910', 'SBIN0004821', 'Class Fee', 16500, 'Active'),
          ('Kamlesh Kumar', 'Accounts Executive', 'EMP-003', 'ICICI Bank Ltd', '109205001948', 'ICIC0001092', 'Admission Fee', 0, 'Active')
      `)
    }

    // Seed default verifiers if empty
    const verCount = await pool.query(`SELECT COUNT(*) FROM institute_verifiers`)
    if (parseInt(verCount.rows[0].count) === 0) {
      await pool.query(`
        INSERT INTO institute_verifiers (name, employee_id, role, email, contact, assigned_bank_name, assigned_account_no, status)
        VALUES
          ('Dr. Sarah Mukherjee', 'EMP-ADM-001', 'Principal / Chief Auditor', 'principal@cosmopolitan.edu.in', '+91 98765 43200', 'HDFC Bank Ltd', '50100492817263', 'Active'),
          ('SK Verma', 'EMP-FIN-002', 'Chief Bursar & Verifier', 'sk.verma@cosmopolitan.edu.in', '+91 98765 43211', 'State Bank of India', '382910482910', 'Active'),
          ('Kamlesh Kumar', 'EMP-ACC-003', 'Senior Reconciler', 'kamlesh.k@cosmopolitan.edu.in', '+91 98765 43212', 'ICICI Bank Ltd', '109205001948', 'Active')
      `)
    }

    // Seed sample pending verification entries if queue is empty
    const queueCount = await pool.query(`SELECT COUNT(*) FROM institute_cash_verification_queue`)
    if (parseInt(queueCount.rows[0].count) === 0) {
      await pool.query(`
        INSERT INTO institute_cash_verification_queue 
          (receiver_name, receiver_role, student_name, receipt_no, fee_type, amount, bank_name, bank_account_no, collection_date, status, notes)
        VALUES 
          ('Aman Kuar', 'Senior Accountant', 'Aarav Sharma', 'REC-2026-10482', 'Monthly Class Fee', 18000, 'HDFC Bank Ltd', '50100492817263', NOW() - INTERVAL '1 day', 'Pending', 'Cash received at desk counter 1 for November fee'),
          ('Aman Kuar', 'Senior Accountant', 'Rohan Gupta', 'REC-2026-10483', 'Admission Fee', 14000, 'HDFC Bank Ltd', '50100492817263', NOW() - INTERVAL '4 hours', 'Pending', 'New session admission cash receipt'),
          ('SK Verma', 'Chief Cashier', 'Ananya Patel', 'REC-2026-10484', 'Monthly Class Fee', 16500, 'State Bank of India', '382910482910', NOW() - INTERVAL '2 hours', 'Pending', 'Cash collected at main fee counter 2'),
          ('Aman Kuar', 'Senior Accountant', 'Ishaan Malhotra', 'REC-2026-10470', 'Monthly Class Fee', 22000, 'HDFC Bank Ltd', '50100492817263', NOW() - INTERVAL '3 days', 'Verified & Deposited', 'Cash banked via HDFC deposit slip')
      `)
      await pool.query(`
        UPDATE institute_cash_verification_queue
        SET verified_at = NOW() - INTERVAL '2 days', verified_by = 'Dr. Sarah Mukherjee (HDFC Verifier)', deposit_ref = 'DEP-HDFC-99182'
        WHERE receipt_no = 'REC-2026-10470'
      `)
    }

    // Seed default online manual settings row if empty
    const manualCount = await pool.query(`SELECT COUNT(*) FROM institute_online_manual_settings`)
    if (parseInt(manualCount.rows[0].count) === 0) {
      await pool.query(`
        INSERT INTO institute_online_manual_settings (enabled, receiver_name, bank_name, account_no, ifsc_code, branch_name, upi_id, instructions, show_to_students)
        VALUES (
          true,
          'Cosmopolitan Institute Fee Desk',
          'HDFC Bank Ltd',
          '50100492817263',
          'HDFC0001824',
          'Knowledge Park, New Delhi',
          'cosmopolitan.inst@okhdfcbank',
          'Transfer exact fee via UPI or NetBanking. Enter Transaction UTR / Ref ID and attach receipt screenshot.',
          true
        )
      `)
    }
  } catch (err) {
    console.error('ensurePaymentSettingsTables error:', err)
  }
}

// ── 1. FETCH EXISTING STAFF FOR RECEIVER & VERIFIER SELECTION ──
export async function fetchStaffForReceivers(): Promise<{ success: boolean; data: StaffOption[]; error?: string }> {
  try {
    const staffList: StaffOption[] = [
      { id: 'staff-aman', name: 'Aman Kuar', role: 'Senior Accountant', type: 'Employee', contact: '+91 98765 43210', email: 'aman.kuar@cosmopolitan.edu.in' },
      { id: 'staff-skverma', name: 'SK Verma', role: 'Chief Cashier', type: 'Employee', contact: '+91 98765 43211', email: 'sk.verma@cosmopolitan.edu.in' },
      { id: 'staff-kamlesh', name: 'Kamlesh Kumar', role: 'Accounts Executive', type: 'Employee', contact: '+91 98765 43212', email: 'kamlesh.k@cosmopolitan.edu.in' },
      { id: 'staff-sarah', name: 'Dr. Sarah Mukherjee', role: 'Principal / Admin', type: 'Staff', contact: '+91 98765 43200', email: 'principal@cosmopolitan.edu.in' },
      { id: 'staff-priya', name: 'Priya Sharma', role: 'Front Desk Cashier', type: 'Employee', contact: '+91 98765 43214', email: 'priya.s@cosmopolitan.edu.in' }
    ]

    try {
      const tRes = await pool.query(`SELECT id, name, username, contact, email, role FROM institute_teachers WHERE name IS NOT NULL`)
      tRes.rows.forEach(r => {
        if (!staffList.some(s => s.name.toLowerCase() === String(r.name).toLowerCase())) {
          staffList.push({
            id: String(r.id),
            name: String(r.name),
            role: r.role || 'Senior Faculty',
            type: 'Teacher',
            contact: r.contact || undefined,
            email: r.email || undefined
          })
        }
      })
    } catch (e) {
      console.warn('fetchStaffForReceivers: teachers query notice:', e)
    }

    try {
      const eRes = await pool.query(`SELECT id, name, role, contact FROM institute_employees WHERE name IS NOT NULL`)
      eRes.rows.forEach(r => {
        if (!staffList.some(s => s.name.toLowerCase() === String(r.name).toLowerCase())) {
          staffList.push({
            id: String(r.id),
            name: String(r.name),
            role: r.role || 'Staff',
            type: 'Employee',
            contact: r.contact || undefined
          })
        }
      })
    } catch (e) {
      console.warn('fetchStaffForReceivers: employees query notice:', e)
    }

    return { success: true, data: staffList }
  } catch (err: any) {
    console.error('fetchStaffForReceivers error:', err)
    return { success: false, data: [], error: err.message || 'Failed to fetch staff members' }
  }
}

// ── 2. INSTITUTE BANK ACCOUNTS CRUD ──
export async function fetchBankAccounts(): Promise<{ success: boolean; data: BankAccountOption[]; error?: string }> {
  try {
    await ensurePaymentSettingsTables()
    const res = await pool.query(`
      SELECT 
        b.id, b.bank_name, b.account_holder_name, b.account_no, b.ifsc_code,
        b.branch_name, b.upi_id, b.opening_balance, b.status, b.created_at,
        COALESCE(COUNT(DISTINCT r.id), 0) AS receiver_count,
        COALESCE(COUNT(DISTINCT v.id), 0) AS verifier_count,
        COALESCE(SUM(CASE WHEN q.status = 'Pending' AND q.bank_name = b.bank_name THEN q.amount ELSE 0 END), 0) AS pending_total,
        COALESCE(SUM(CASE WHEN q.status = 'Verified & Deposited' AND q.bank_name = b.bank_name THEN q.amount ELSE 0 END), 0) AS verified_total
      FROM institute_bank_accounts b
      LEFT JOIN institute_cash_receivers r ON r.bank_name = b.bank_name
      LEFT JOIN institute_verifiers v ON v.assigned_bank_name = b.bank_name
      LEFT JOIN institute_cash_verification_queue q ON q.bank_name = b.bank_name
      GROUP BY b.id, b.bank_name, b.account_holder_name, b.account_no, b.ifsc_code, b.branch_name, b.upi_id, b.opening_balance, b.status, b.created_at
      ORDER BY b.created_at ASC
    `)

    if (res.rows.length === 0) {
      return { success: true, data: DEFAULT_BANKS }
    }

    const data: BankAccountOption[] = res.rows.map(r => ({
      id: String(r.id),
      bankName: r.bank_name,
      accountHolderName: r.account_holder_name,
      accountNo: r.account_no,
      ifscCode: r.ifsc_code,
      branchName: r.branch_name || '',
      upiId: r.upi_id || '',
      openingBalance: parseFloat(r.opening_balance || '0'),
      status: (r.status as any) || 'Active',
      createdAt: r.created_at ? new Date(r.created_at).toLocaleDateString('en-GB') : '',
      receiverCount: parseInt(r.receiver_count || '0', 10),
      verifierCount: parseInt(r.verifier_count || '0', 10),
      pendingTotal: parseFloat(r.pending_total || '0'),
      verifiedTotal: parseFloat(r.verified_total || '0')
    }))

    return { success: true, data }
  } catch (err: any) {
    console.error('fetchBankAccounts error:', err)
    return { success: true, data: DEFAULT_BANKS }
  }
}

export async function saveBankAccount(payload: {
  id?: string
  bankName: string
  accountHolderName: string
  accountNo: string
  ifscCode: string
  branchName?: string
  upiId?: string
  openingBalance?: number
  status?: 'Active' | 'Inactive'
}): Promise<{ success: boolean; id?: string; error?: string }> {
  try {
    await ensurePaymentSettingsTables()

    if (payload.id && !payload.id.startsWith('temp-')) {
      await pool.query(
        `UPDATE institute_bank_accounts
         SET bank_name = $1, account_holder_name = $2, account_no = $3,
             ifsc_code = $4, branch_name = $5, upi_id = $6,
             opening_balance = $7, status = $8, updated_at = NOW()
         WHERE id = $9`,
        [
          payload.bankName,
          payload.accountHolderName,
          payload.accountNo,
          payload.ifscCode,
          payload.branchName || '',
          payload.upiId || '',
          payload.openingBalance || 0,
          payload.status || 'Active',
          payload.id
        ]
      )
      return { success: true, id: payload.id }
    } else {
      const insRes = await pool.query(
        `INSERT INTO institute_bank_accounts
          (bank_name, account_holder_name, account_no, ifsc_code, branch_name, upi_id, opening_balance, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING id`,
        [
          payload.bankName,
          payload.accountHolderName,
          payload.accountNo,
          payload.ifscCode,
          payload.branchName || '',
          payload.upiId || '',
          payload.openingBalance || 0,
          payload.status || 'Active'
        ]
      )
      return { success: true, id: String(insRes.rows[0].id) }
    }
  } catch (err: any) {
    console.error('saveBankAccount error:', err)
    return { success: false, error: err.message || 'Failed to save bank account' }
  }
}

export async function deleteBankAccount(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    await ensurePaymentSettingsTables()
    await pool.query(`DELETE FROM institute_bank_accounts WHERE id = $1`, [id])
    return { success: true }
  } catch (err: any) {
    console.error('deleteBankAccount error:', err)
    return { success: false, error: err.message || 'Failed to delete bank account' }
  }
}

// ── 3. CASH RECEIVERS CRUD ──
export async function fetchCashReceivers(): Promise<{ success: boolean; data: CashReceiverRecord[]; error?: string }> {
  try {
    await ensurePaymentSettingsTables()

    const res = await pool.query(`
      SELECT 
        r.id, r.receiver_name, r.receiver_role, r.staff_id, 
        r.bank_name, r.bank_account_no, r.bank_ifsc, r.fee_type, 
        r.wallet_balance, r.status, r.created_at,
        COALESCE(SUM(CASE WHEN q.status = 'Pending' THEN q.amount ELSE 0 END), 0) AS calculated_pending,
        COALESCE(COUNT(CASE WHEN q.status = 'Pending' THEN 1 END), 0) AS pending_count
      FROM institute_cash_receivers r
      LEFT JOIN institute_cash_verification_queue q ON q.receiver_name = r.receiver_name
      GROUP BY r.id, r.receiver_name, r.receiver_role, r.staff_id, r.bank_name, r.bank_account_no, r.bank_ifsc, r.fee_type, r.wallet_balance, r.status, r.created_at
      ORDER BY r.created_at DESC
    `)

    const data: CashReceiverRecord[] = res.rows.map(r => ({
      id: String(r.id),
      receiverName: r.receiver_name,
      receiverRole: r.receiver_role,
      staffId: r.staff_id || '',
      bankName: r.bank_name,
      bankAccountNo: r.bank_account_no,
      bankIfsc: r.bank_ifsc || '',
      feeType: r.fee_type || 'All Fee',
      walletBalance: parseFloat(r.calculated_pending) > 0 ? parseFloat(r.calculated_pending) : parseFloat(r.wallet_balance || '0'),
      status: (r.status as any) || 'Active',
      createdAt: r.created_at ? new Date(r.created_at).toLocaleDateString('en-GB') : new Date().toLocaleDateString('en-GB'),
      pendingCount: parseInt(r.pending_count || '0', 10)
    }))

    return { success: true, data }
  } catch (err: any) {
    console.error('fetchCashReceivers error:', err)
    return { success: false, data: [], error: err.message || 'Failed to fetch cash receivers' }
  }
}

export async function saveCashReceiver(payload: {
  id?: string
  receiverName: string
  receiverRole: string
  staffId?: string
  bankName: string
  bankAccountNo: string
  bankIfsc?: string
  feeType: string
  status?: 'Active' | 'Inactive'
}): Promise<{ success: boolean; id?: string; error?: string }> {
  try {
    await ensurePaymentSettingsTables()

    if (payload.id && !payload.id.startsWith('temp-')) {
      await pool.query(
        `UPDATE institute_cash_receivers
         SET receiver_name = $1, receiver_role = $2, staff_id = $3,
             bank_name = $4, bank_account_no = $5, bank_ifsc = $6,
             fee_type = $7, status = $8, updated_at = NOW()
         WHERE id = $9`,
        [
          payload.receiverName,
          payload.receiverRole,
          payload.staffId || '',
          payload.bankName,
          payload.bankAccountNo,
          payload.bankIfsc || '',
          payload.feeType,
          payload.status || 'Active',
          payload.id
        ]
      )
      return { success: true, id: payload.id }
    } else {
      const insRes = await pool.query(
        `INSERT INTO institute_cash_receivers 
          (receiver_name, receiver_role, staff_id, bank_name, bank_account_no, bank_ifsc, fee_type, wallet_balance, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 0, $8)
         RETURNING id`,
        [
          payload.receiverName,
          payload.receiverRole,
          payload.staffId || '',
          payload.bankName,
          payload.bankAccountNo,
          payload.bankIfsc || '',
          payload.feeType,
          payload.status || 'Active'
        ]
      )
      return { success: true, id: String(insRes.rows[0].id) }
    }
  } catch (err: any) {
    console.error('saveCashReceiver error:', err)
    return { success: false, error: err.message || 'Failed to save cash receiver' }
  }
}

export async function deleteCashReceiver(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    await ensurePaymentSettingsTables()
    await pool.query(`DELETE FROM institute_cash_receivers WHERE id = $1`, [id])
    return { success: true }
  } catch (err: any) {
    console.error('deleteCashReceiver error:', err)
    return { success: false, error: err.message || 'Failed to delete receiver' }
  }
}

export async function fetchReceiverById(id: string): Promise<{
  success: boolean
  receiver?: ReceiverDetailRecord
  transactions?: CashVerificationItem[]
  error?: string
}> {
  try {
    await ensurePaymentSettingsTables()

    // 1. Fetch receiver row
    let recRes = await pool.query(`SELECT * FROM institute_cash_receivers WHERE id::text = $1`, [id])
    if (recRes.rows.length === 0) {
      recRes = await pool.query(
        `SELECT * FROM institute_cash_receivers WHERE staff_id = $1 OR LOWER(receiver_name) = LOWER($1)`,
        [id]
      )
    }
    if (recRes.rows.length === 0) {
      return { success: false, error: 'Cash receiver not found' }
    }

    const r = recRes.rows[0]

    // 2. Fetch all transactions collected by this receiver for their assigned deposit bank
    const txRes = await pool.query(
      `SELECT * FROM institute_cash_verification_queue
       WHERE (receiver_id = $1 OR LOWER(receiver_name) = LOWER($2))
         AND (bank_name = $3 OR $3 IS NULL OR $3 = '')
       ORDER BY collection_date DESC, created_at DESC`,
      [String(r.id), r.receiver_name, r.bank_name || '']
    )

    let totalVerified = 0
    let totalPending = 0
    let verifiedCount = 0
    let pendingCount = 0

    const transactions: CashVerificationItem[] = txRes.rows.map(q => {
      const amt = parseFloat(q.amount || '0')
      if (q.status === 'Verified & Deposited') {
        totalVerified += amt
        verifiedCount++
      } else if (q.status === 'Pending') {
        totalPending += amt
        pendingCount++
      }

      return {
        id: String(q.id),
        receiverId: q.receiver_id || String(r.id),
        receiverName: q.receiver_name || r.receiver_name,
        receiverRole: q.receiver_role || r.receiver_role,
        studentName: q.student_name,
        studentId: q.student_id || '',
        receiptNo: q.receipt_no,
        feeType: q.fee_type || 'Monthly Fee',
        amount: amt,
        bankName: q.bank_name || r.bank_name,
        bankAccountNo: q.bank_account_no || r.bank_account_no,
        collectionDate: q.collection_date ? new Date(q.collection_date).toLocaleDateString('en-GB') : '',
        status: (q.status as any) || 'Pending',
        verifiedAt: q.verified_at ? new Date(q.verified_at).toLocaleDateString('en-GB') : undefined,
        verifiedBy: q.verified_by || undefined,
        depositRef: q.deposit_ref || undefined,
        notes: q.notes || ''
      }
    })

    const totalLifetime = totalPending + totalVerified
    const totalCount = pendingCount + verifiedCount

    const receiver: ReceiverDetailRecord = {
      id: String(r.id),
      receiverName: r.receiver_name,
      receiverRole: r.receiver_role,
      staffId: r.staff_id || '',
      bankName: r.bank_name,
      bankAccountNo: r.bank_account_no,
      bankIfsc: r.bank_ifsc || '',
      feeType: r.fee_type || 'All Fee',
      walletBalance: totalPending > 0 ? totalPending : parseFloat(r.wallet_balance || '0'),
      status: (r.status as any) || 'Active',
      createdAt: r.created_at ? new Date(r.created_at).toLocaleDateString('en-GB') : '',
      totalPendingAmount: totalPending,
      totalVerifiedAmount: totalVerified,
      totalLifetimeAmount: totalLifetime,
      pendingCount,
      verifiedCount,
      totalVouchersCount: totalCount,
      settlementRate: totalCount > 0 ? Math.round((verifiedCount / totalCount) * 100) : 0
    }

    return { success: true, receiver, transactions }
  } catch (err: any) {
    console.error('fetchReceiverById error:', err)
    return { success: false, error: err.message || 'Failed to fetch receiver profile' }
  }
}

// ── 4. VERIFIERS MANAGEMENT CRUD (STAFF ASSIGNED TO BANK ACCOUNTS) ──

export async function fetchVerifiers(): Promise<{ success: boolean; data: VerifierRecord[]; error?: string }> {
  try {
    await ensurePaymentSettingsTables()

    const res = await pool.query(`
      SELECT 
        v.id, v.name, v.employee_id, v.role, v.email, v.contact,
        v.assigned_bank_name, v.assigned_account_no, v.status, v.created_at,
        COALESCE(SUM(CASE WHEN q.status = 'Verified & Deposited' AND q.bank_name = v.assigned_bank_name THEN q.amount ELSE 0 END), 0) AS total_verified,
        COALESCE(SUM(CASE WHEN q.status = 'Pending' AND q.bank_name = v.assigned_bank_name THEN q.amount ELSE 0 END), 0) AS total_pending,
        COALESCE(COUNT(CASE WHEN q.status = 'Verified & Deposited' AND q.bank_name = v.assigned_bank_name THEN 1 END), 0) AS verified_count,
        COALESCE(COUNT(CASE WHEN q.status = 'Pending' AND q.bank_name = v.assigned_bank_name THEN 1 END), 0) AS pending_count
      FROM institute_verifiers v
      LEFT JOIN institute_cash_verification_queue q ON q.bank_name = v.assigned_bank_name
      GROUP BY v.id, v.name, v.employee_id, v.role, v.email, v.contact, v.assigned_bank_name, v.assigned_account_no, v.status, v.created_at
      ORDER BY v.created_at ASC
    `)

    const data: VerifierRecord[] = res.rows.map(r => ({
      id: String(r.id),
      name: r.name,
      employeeId: r.employee_id || '',
      role: r.role,
      email: r.email || '',
      contact: r.contact || '',
      assignedBankName: r.assigned_bank_name,
      assignedAccountNo: r.assigned_account_no,
      status: (r.status as any) || 'Active',
      createdAt: r.created_at ? new Date(r.created_at).toLocaleDateString('en-GB') : '',
      totalVerifiedAmount: parseFloat(r.total_verified || '0'),
      totalPendingAmount: parseFloat(r.total_pending || '0'),
      verifiedCount: parseInt(r.verified_count || '0', 10),
      pendingCount: parseInt(r.pending_count || '0', 10)
    }))

    return { success: true, data }
  } catch (err: any) {
    console.error('fetchVerifiers error:', err)
    return { success: false, data: [], error: err.message || 'Failed to fetch verifiers' }
  }
}

export async function fetchVerifierById(id: string): Promise<{
  success: boolean
  verifier?: VerifierRecord
  transactions?: CashVerificationItem[]
  error?: string
}> {
  try {
    await ensurePaymentSettingsTables()

    const verRes = await pool.query(`SELECT * FROM institute_verifiers WHERE id = $1`, [id])
    if (verRes.rows.length === 0) {
      return { success: false, error: 'Verifier not found' }
    }

    const r = verRes.rows[0]

    // Fetch all transactions assigned to this verifier's bank account
    const txRes = await pool.query(
      `SELECT * FROM institute_cash_verification_queue
       WHERE bank_name = $1
       ORDER BY collection_date DESC, created_at DESC`,
      [r.assigned_bank_name]
    )

    let totalVerified = 0
    let totalPending = 0
    let verifiedCount = 0
    let pendingCount = 0

    const transactions: CashVerificationItem[] = txRes.rows.map(q => {
      const amt = parseFloat(q.amount || '0')
      if (q.status === 'Verified & Deposited') {
        totalVerified += amt
        verifiedCount++
      } else if (q.status === 'Pending') {
        totalPending += amt
        pendingCount++
      }

      return {
        id: String(q.id),
        receiverId: q.receiver_id || '',
        receiverName: q.receiver_name,
        receiverRole: q.receiver_role || 'Cashier',
        studentName: q.student_name,
        studentId: q.student_id || '',
        receiptNo: q.receipt_no,
        feeType: q.fee_type || 'Monthly Fee',
        amount: amt,
        bankName: q.bank_name,
        bankAccountNo: q.bank_account_no || '',
        collectionDate: q.collection_date ? new Date(q.collection_date).toLocaleDateString('en-GB') : '',
        status: (q.status as any) || 'Pending',
        verifiedAt: q.verified_at ? new Date(q.verified_at).toLocaleDateString('en-GB') : undefined,
        verifiedBy: q.verified_by || undefined,
        depositRef: q.deposit_ref || undefined,
        notes: q.notes || ''
      }
    })

    const verifier: VerifierRecord = {
      id: String(r.id),
      name: r.name,
      employeeId: r.employee_id || '',
      role: r.role,
      email: r.email || '',
      contact: r.contact || '',
      assignedBankName: r.assigned_bank_name,
      assignedAccountNo: r.assigned_account_no,
      status: (r.status as any) || 'Active',
      createdAt: r.created_at ? new Date(r.created_at).toLocaleDateString('en-GB') : '',
      totalVerifiedAmount: totalVerified,
      totalPendingAmount: totalPending,
      verifiedCount,
      pendingCount
    }

    return { success: true, verifier, transactions }
  } catch (err: any) {
    console.error('fetchVerifierById error:', err)
    return { success: false, error: err.message || 'Failed to fetch verifier details' }
  }
}

export async function saveVerifier(payload: {
  id?: string
  name: string
  employeeId?: string
  role: string
  email?: string
  contact?: string
  assignedBankName: string
  assignedAccountNo: string
  status?: 'Active' | 'Inactive'
}): Promise<{ success: boolean; id?: string; error?: string }> {
  try {
    await ensurePaymentSettingsTables()

    if (payload.id && !payload.id.startsWith('temp-')) {
      await pool.query(
        `UPDATE institute_verifiers
         SET name = $1, employee_id = $2, role = $3, email = $4, contact = $5,
             assigned_bank_name = $6, assigned_account_no = $7, status = $8, updated_at = NOW()
         WHERE id = $9`,
        [
          payload.name,
          payload.employeeId || '',
          payload.role,
          payload.email || '',
          payload.contact || '',
          payload.assignedBankName,
          payload.assignedAccountNo,
          payload.status || 'Active',
          payload.id
        ]
      )
      return { success: true, id: payload.id }
    } else {
      const insRes = await pool.query(
        `INSERT INTO institute_verifiers
          (name, employee_id, role, email, contact, assigned_bank_name, assigned_account_no, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING id`,
        [
          payload.name,
          payload.employeeId || '',
          payload.role,
          payload.email || '',
          payload.contact || '',
          payload.assignedBankName,
          payload.assignedAccountNo,
          payload.status || 'Active'
        ]
      )
      return { success: true, id: String(insRes.rows[0].id) }
    }
  } catch (err: any) {
    console.error('saveVerifier error:', err)
    return { success: false, error: err.message || 'Failed to save verifier' }
  }
}

export async function deleteVerifier(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    await ensurePaymentSettingsTables()
    await pool.query(`DELETE FROM institute_verifiers WHERE id = $1`, [id])
    return { success: true }
  } catch (err: any) {
    console.error('deleteVerifier error:', err)
    return { success: false, error: err.message || 'Failed to delete verifier' }
  }
}

// ── 5. BANK TRANSFER VERIFICATION QUEUE ──

export async function fetchVerificationQueue(): Promise<{
  success: boolean
  data: CashVerificationItem[]
  pendingTotal: number
  verifiedTotal: number
  error?: string
}> {
  try {
    await ensurePaymentSettingsTables()
    const res = await pool.query(`
      SELECT id, receiver_id, receiver_name, receiver_role, student_name, student_id,
             receipt_no, fee_type, amount, bank_name, bank_account_no,
             collection_date, status, verified_at, verified_by, deposit_ref, notes
      FROM institute_cash_verification_queue
      ORDER BY collection_date DESC, created_at DESC
    `)

    let pendingTotal = 0
    let verifiedTotal = 0

    const data: CashVerificationItem[] = res.rows.map(r => {
      const amt = parseFloat(r.amount || '0')
      if (r.status === 'Pending') pendingTotal += amt
      if (r.status === 'Verified & Deposited') verifiedTotal += amt

      return {
        id: String(r.id),
        receiverId: r.receiver_id || '',
        receiverName: r.receiver_name,
        receiverRole: r.receiver_role || 'Cashier',
        studentName: r.student_name,
        studentId: r.student_id || '',
        receiptNo: r.receipt_no,
        feeType: r.fee_type || 'Monthly Fee',
        amount: amt,
        bankName: r.bank_name,
        bankAccountNo: r.bank_account_no || '',
        collectionDate: r.collection_date ? new Date(r.collection_date).toLocaleDateString('en-GB') : '',
        status: (r.status as any) || 'Pending',
        verifiedAt: r.verified_at ? new Date(r.verified_at).toLocaleDateString('en-GB') : undefined,
        verifiedBy: r.verified_by || undefined,
        depositRef: r.deposit_ref || undefined,
        notes: r.notes || ''
      }
    })

    return { success: true, data, pendingTotal, verifiedTotal }
  } catch (err: any) {
    console.error('fetchVerificationQueue error:', err)
    return { success: false, data: [], pendingTotal: 0, verifiedTotal: 0, error: err.message || 'Failed to fetch verification queue' }
  }
}

// Verifier action: deposit cash into designated bank account with authorization check
export async function depositCashToBank(payload: {
  queueId: string
  depositRef: string
  verifiedBy?: string
  verifierId?: string
  notes?: string
}): Promise<{ success: boolean; error?: string }> {
  try {
    await ensurePaymentSettingsTables()

    const itemRes = await pool.query(`SELECT * FROM institute_cash_verification_queue WHERE id = $1`, [payload.queueId])
    if (itemRes.rows.length === 0) {
      return { success: false, error: 'Queue record not found' }
    }

    const item = itemRes.rows[0]
    const amt = parseFloat(item.amount || '0')

    // Authorization verification: if verifierId provided, check if authorized for this bank
    if (payload.verifierId) {
      const verRes = await pool.query(`SELECT assigned_bank_name FROM institute_verifiers WHERE id = $1`, [payload.verifierId])
      if (verRes.rows.length > 0) {
        const assignedBank = verRes.rows[0].assigned_bank_name
        if (assignedBank && assignedBank !== item.bank_name) {
          return {
            success: false,
            error: `Authorization Blocked: Only the verifier assigned to ${item.bank_name} can verify this transaction.`
          }
        }
      }
    }

    // 1. Update queue status to Verified & Deposited
    await pool.query(
      `UPDATE institute_cash_verification_queue
       SET status = 'Verified & Deposited',
           verified_at = NOW(),
           verified_by = $1,
           deposit_ref = $2,
           notes = COALESCE(notes, '') || ' ' || $3
       WHERE id = $4`,
      [
        payload.verifiedBy || 'Authorized Bank Transfer Verifier',
        payload.depositRef,
        payload.notes ? `[Banked: ${payload.notes}]` : '[Verified & Banked]',
        payload.queueId
      ]
    )

    // 2. Reduce receiver's wallet balance (cash in hand deposited)
    await pool.query(
      `UPDATE institute_cash_receivers
       SET wallet_balance = GREATEST(0, wallet_balance - $1),
           updated_at = NOW()
       WHERE receiver_name = $2`,
      [amt, item.receiver_name]
    )

    // 3. Log a verified Bank Transfer entry in the Ledger system
    try {
      await pool.query(
        `INSERT INTO institute_expenses (reference_no, category, amount, payment_mode, expense_date, paid_by, paid_to, payment_account, status, notes)
         VALUES ($1, 'Cash-to-Bank Deposit', $2, 'Bank Transfer', CURRENT_DATE, $3, $4, $5, 'Paid', $6)
         ON CONFLICT DO NOTHING`,
        [
          payload.depositRef,
          amt,
          item.receiver_name,
          `${item.bank_name} (${item.bank_account_no})`,
          item.bank_name,
          `Desk cash collection verified & deposited by ${payload.verifiedBy || 'Verifier'} from ${item.receiver_name} for student ${item.student_name} (${item.receipt_no})`
        ]
      )
    } catch (e) {
      console.warn('Notice: ledger sync on cash deposit:', e)
    }

    return { success: true }
  } catch (err: any) {
    console.error('depositCashToBank error:', err)
    return { success: false, error: err.message || 'Failed to deposit cash to bank' }
  }
}

// Collector action: when receiver collects cash during fee collection
export async function recordCashCollection(payload: {
  receiverName: string
  receiverRole?: string
  studentName: string
  studentId?: string
  receiptNo: string
  feeType: string
  amount: number
  bankName?: string
  bankAccountNo?: string
  notes?: string
}): Promise<{ success: boolean; id?: string; error?: string }> {
  try {
    await ensurePaymentSettingsTables()

    let bName = payload.bankName || 'HDFC Bank Ltd'
    let bAcc = payload.bankAccountNo || '50100492817263'
    let rRole = payload.receiverRole || 'Cashier'

    const recRes = await pool.query(
      `SELECT bank_name, bank_account_no, receiver_role FROM institute_cash_receivers WHERE receiver_name = $1 LIMIT 1`,
      [payload.receiverName]
    )
    if (recRes.rows.length > 0) {
      bName = recRes.rows[0].bank_name || bName
      bAcc = recRes.rows[0].bank_account_no || bAcc
      rRole = recRes.rows[0].receiver_role || rRole
    }

    const insRes = await pool.query(
      `INSERT INTO institute_cash_verification_queue
        (receiver_name, receiver_role, student_name, student_id, receipt_no, fee_type, amount, bank_name, bank_account_no, collection_date, status, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), 'Pending', $10)
       RETURNING id`,
      [
        payload.receiverName,
        rRole,
        payload.studentName,
        payload.studentId || '',
        payload.receiptNo,
        payload.feeType,
        payload.amount,
        bName,
        bAcc,
        payload.notes || 'Desk counter cash collected'
      ]
    )

    await pool.query(
      `UPDATE institute_cash_receivers
       SET wallet_balance = wallet_balance + $1, updated_at = NOW()
       WHERE receiver_name = $2`,
      [payload.amount, payload.receiverName]
    )

    return { success: true, id: String(insRes.rows[0].id) }
  } catch (err: any) {
    console.error('recordCashCollection error:', err)
    return { success: false, error: err.message || 'Failed to record cash collection' }
  }
}

// ── 6. ONLINE MANUAL PAYMENT SETTINGS ──

export async function fetchOnlineManualSettings(): Promise<{ success: boolean; data: OnlineManualSettings }> {
  try {
    await ensurePaymentSettingsTables()
    const res = await pool.query(`SELECT * FROM institute_online_manual_settings LIMIT 1`)
    if (res.rows.length > 0) {
      const r = res.rows[0]
      return {
        success: true,
        data: {
          enabled: Boolean(r.enabled),
          receiverName: r.receiver_name || 'Cosmopolitan Institute Fee Desk',
          bankName: r.bank_name || 'HDFC Bank Ltd',
          accountNo: r.account_no || '50100492817263',
          ifscCode: r.ifsc_code || 'HDFC0001824',
          branchName: r.branch_name || 'Knowledge Park, New Delhi',
          upiId: r.upi_id || 'cosmopolitan.inst@okhdfcbank',
          instructions: r.instructions || '',
          showToStudents: Boolean(r.show_to_students),
          qrCodeUrl: r.qr_code_url || ''
        }
      }
    }
  } catch (err) {
    console.error('fetchOnlineManualSettings error:', err)
  }

  return {
    success: true,
    data: {
      enabled: true,
      receiverName: 'Cosmopolitan Institute Fee Desk',
      bankName: 'HDFC Bank Ltd',
      accountNo: '50100492817263',
      ifscCode: 'HDFC0001824',
      branchName: 'Knowledge Park, New Delhi',
      upiId: 'cosmopolitan.inst@okhdfcbank',
      instructions: 'Transfer exact fee via UPI or NetBanking. Enter Transaction UTR / Ref ID and attach receipt screenshot.',
      showToStudents: true
    }
  }
}

export async function saveOnlineManualSettings(payload: OnlineManualSettings): Promise<{ success: boolean; error?: string }> {
  try {
    await ensurePaymentSettingsTables()
    await pool.query(
      `UPDATE institute_online_manual_settings
       SET enabled = $1, receiver_name = $2, bank_name = $3, account_no = $4,
           ifsc_code = $5, branch_name = $6, upi_id = $7, instructions = $8,
           show_to_students = $9, qr_code_url = $10, updated_at = NOW()`,
      [
        payload.enabled,
        payload.receiverName,
        payload.bankName,
        payload.accountNo,
        payload.ifscCode,
        payload.branchName,
        payload.upiId,
        payload.instructions,
        payload.showToStudents,
        payload.qrCodeUrl || ''
      ]
    )
    return { success: true }
  } catch (err: any) {
    console.error('saveOnlineManualSettings error:', err)
    return { success: false, error: err.message || 'Failed to save online manual settings' }
  }
}
