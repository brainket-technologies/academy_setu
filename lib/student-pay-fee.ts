import pool from '@/lib/db'

export async function ensureStudentPayFeeTables() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS student_fee_structure_items (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id VARCHAR(255) NOT NULL,
      student_id VARCHAR(255) NOT NULL,
      session VARCHAR(30) NOT NULL DEFAULT '2026-27',
      category VARCHAR(30) NOT NULL DEFAULT 'monthly',
      month VARCHAR(10) DEFAULT '',
      title VARCHAR(255) NOT NULL,
      frequency VARCHAR(50) NOT NULL DEFAULT 'Monthly',
      due_date VARCHAR(50) DEFAULT '',
      base_fee NUMERIC(12,2) NOT NULL DEFAULT 0,
      discount NUMERIC(12,2) NOT NULL DEFAULT 0,
      net_payable NUMERIC(12,2) NOT NULL DEFAULT 0,
      paid_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
      due_balance NUMERIC(12,2) NOT NULL DEFAULT 0,
      status VARCHAR(30) NOT NULL DEFAULT 'DUE',
      concession_reason TEXT DEFAULT '',
      receipt_no VARCHAR(100) DEFAULT '',
      payment_info TEXT DEFAULT '',
      sort_order INT DEFAULT 0,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_sfs_student_session ON student_fee_structure_items(institution_id, student_id, session);

    CREATE TABLE IF NOT EXISTS student_manual_fee_payments (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id VARCHAR(255) NOT NULL,
      student_id VARCHAR(255) NOT NULL,
      session VARCHAR(30) NOT NULL DEFAULT '2026-27',
      receipt_no VARCHAR(100) NOT NULL,
      verification_queue_id VARCHAR(255) DEFAULT '',
      payment_channel VARCHAR(40) NOT NULL DEFAULT 'UPI',
      bank_account_id VARCHAR(255) DEFAULT '',
      bank_name VARCHAR(255) DEFAULT '',
      bank_account_no VARCHAR(100) DEFAULT '',
      upi_id VARCHAR(150) DEFAULT '',
      selected_item_ids JSONB DEFAULT '[]'::jsonb,
      fee_summary TEXT DEFAULT '',
      total_due_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
      paid_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
      remaining_due NUMERIC(12,2) NOT NULL DEFAULT 0,
      payments JSONB DEFAULT '[]'::jsonb,
      status VARCHAR(50) NOT NULL DEFAULT 'Pending Verification',
      remarks TEXT DEFAULT '',
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_smfp_student ON student_manual_fee_payments(institution_id, student_id, created_at DESC);

    CREATE TABLE IF NOT EXISTS student_gateway_orders (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id VARCHAR(255) NOT NULL,
      student_id VARCHAR(255) NOT NULL,
      session VARCHAR(30) NOT NULL DEFAULT '2026-27',
      order_id VARCHAR(100) NOT NULL UNIQUE,
      payment_id VARCHAR(100) DEFAULT '',
      transaction_id VARCHAR(100) DEFAULT '',
      receipt_no VARCHAR(100) DEFAULT '',
      gateway VARCHAR(50) NOT NULL DEFAULT 'TEST_GATEWAY',
      selected_item_ids JSONB DEFAULT '[]'::jsonb,
      fee_summary TEXT DEFAULT '',
      amount NUMERIC(12,2) NOT NULL DEFAULT 0,
      currency VARCHAR(10) NOT NULL DEFAULT 'INR',
      status VARCHAR(30) NOT NULL DEFAULT 'CREATED',
      test_mode BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      paid_at TIMESTAMPTZ
    );
    CREATE INDEX IF NOT EXISTS idx_sgo_student ON student_gateway_orders(institution_id, student_id, created_at DESC);

    CREATE TABLE IF NOT EXISTS student_payment_options (
      institution_id VARCHAR(255) PRIMARY KEY,
      payment_gateway_enabled BOOLEAN NOT NULL DEFAULT TRUE,
      online_manual_enabled BOOLEAN NOT NULL DEFAULT TRUE,
      gateway_provider VARCHAR(50) NOT NULL DEFAULT 'TEST_GATEWAY',
      gateway_test_mode BOOLEAN NOT NULL DEFAULT TRUE,
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );
  `)
}

export async function getStudentPaymentOptions(institutionId: string) {
  await ensureStudentPayFeeTables()
  const res = await pool.query(
    `SELECT
       payment_gateway_enabled AS "paymentGatewayEnabled",
       online_manual_enabled AS "onlineManualEnabled",
       gateway_provider AS "gatewayProvider",
       gateway_test_mode AS "gatewayTestMode",
       updated_at AS "updatedAt"
     FROM student_payment_options
     WHERE institution_id = $1
     LIMIT 1`,
    [institutionId]
  )

  if (res.rows.length > 0) {
    return res.rows[0]
  }

  // Fallback to institute_online_manual_settings if present
  let onlineManualEnabled = true
  try {
    const mRes = await pool.query(
      `SELECT enabled, show_to_students FROM institute_online_manual_settings WHERE institution_id::text = $1 LIMIT 1`,
      [institutionId]
    )
    if (mRes.rows.length > 0) {
      onlineManualEnabled = Boolean(mRes.rows[0].enabled) && Boolean(mRes.rows[0].show_to_students ?? true)
    }
  } catch {
    // ignore
  }

  await pool.query(
    `INSERT INTO student_payment_options (institution_id, payment_gateway_enabled, online_manual_enabled)
     VALUES ($1, TRUE, $2)
     ON CONFLICT (institution_id) DO NOTHING`,
    [institutionId, onlineManualEnabled]
  )

  return {
    paymentGatewayEnabled: true,
    onlineManualEnabled,
    gatewayProvider: 'TEST_GATEWAY',
    gatewayTestMode: true,
    updatedAt: new Date().toISOString(),
  }
}

export async function getInstituteManualBankAccounts(institutionId: string) {
  let instName = 'Academy Setu School'
  try {
    const instRes = await pool.query(
      `SELECT COALESCE(NULLIF(name, ''), 'Academy Setu School') AS name FROM institutions WHERE id::text = $1 LIMIT 1`,
      [institutionId]
    )
    if (instRes.rows.length > 0) instName = instRes.rows[0].name
  } catch {
    // ignore
  }

  let bankRows: any[] = []
  try {
    const bankRes = await pool.query(
      `SELECT
         id::text AS id,
         bank_name AS "bankName",
         account_holder_name AS "accountHolderName",
         account_no AS "accountNo",
         ifsc_code AS "ifscCode",
         COALESCE(branch_name, '') AS "branchName",
         COALESCE(upi_id, '') AS "upiId",
         COALESCE(status, 'Active') AS status
       FROM institute_bank_accounts
       WHERE institution_id::text = $1 AND LOWER(COALESCE(status, 'Active')) = 'active'
       ORDER BY created_at ASC`,
      [institutionId]
    )
    bankRows = bankRes.rows
  } catch {
    // table may not exist yet
  }

  // Prefer bank accounts assigned to active verifiers (from institute_verifiers)
  let verifierRows: any[] = []
  try {
    const vRes = await pool.query(
      `SELECT
         id::text AS "verifierId",
         name AS "verifierName",
         role AS "verifierRole",
         assigned_bank_name AS "assignedBankName",
         assigned_account_no AS "assignedAccountNo"
       FROM institute_verifiers
       WHERE institution_id::text = $1 AND LOWER(COALESCE(status, 'Active')) = 'active'
       ORDER BY created_at ASC`,
      [institutionId]
    )
    verifierRows = vRes.rows
  } catch {
    // table may not exist yet
  }

  let rows: any[] = []

  if (verifierRows.length > 0) {
    const seen = new Set<string>()
    for (const v of verifierRows) {
      const vBank = String(v.assignedBankName || '').trim()
      const vAcc = String(v.assignedAccountNo || '').trim()
      if (!vBank && !vAcc) continue

      const matched = bankRows.find(
        b =>
          String(b.accountNo || '').trim().toLowerCase() === vAcc.toLowerCase() ||
          String(b.bankName || '').trim().toLowerCase() === vBank.toLowerCase()
      )

      const key = `${(matched?.bankName || vBank).toLowerCase()}::${(matched?.accountNo || vAcc).toLowerCase()}`
      if (seen.has(key)) continue
      seen.add(key)

      rows.push({
        id: matched?.id || `verifier-bank-${v.verifierId}`,
        bankName: matched?.bankName || vBank,
        accountHolderName: matched?.accountHolderName || instName,
        accountNo: matched?.accountNo || vAcc,
        ifscCode: matched?.ifscCode || '',
        branchName: matched?.branchName || '',
        upiId: matched?.upiId || 'academysetu@okbic',
        status: 'Active',
        verifierId: v.verifierId,
        verifierName: v.verifierName,
        verifierRole: v.verifierRole,
      })
    }
  }

  if (rows.length === 0 && bankRows.length > 0) {
    rows = bankRows.map(r => ({
      ...r,
      upiId: r.upiId || 'academysetu@okbic',
    }))
  }

  if (rows.length === 0) {
    rows = [
      {
        id: `default-bank-${institutionId}`,
        bankName: 'State Bank of India',
        accountHolderName: instName,
        accountNo: '0341101990',
        ifscCode: 'SBIN0003411',
        branchName: 'Main Branch',
        upiId: 'academysetu@okbic',
        status: 'Active',
      },
    ]
  }

  return rows
}

export function buildUpiPayload(upiId: string, payeeName: string, amount: number, note = 'School Fee Payment') {
  const params = new URLSearchParams({
    pa: upiId,
    pn: payeeName,
    cu: 'INR',
    tn: note,
  })
  if (amount > 0) {
    params.set('am', amount.toFixed(2))
  }
  const upiUri = `upi://pay?${params.toString()}`
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(upiUri)}`
  return { upiUri, qrImageUrl }
}
