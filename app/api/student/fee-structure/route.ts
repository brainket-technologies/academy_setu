import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { resolveStudentFromRequest } from '@/lib/student-homework'

async function ensureStudentFeeStructureTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS student_fee_structure_items (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id VARCHAR(255) NOT NULL,
      student_id VARCHAR(255) NOT NULL,
      session VARCHAR(30) NOT NULL DEFAULT '2026-27',
      category VARCHAR(30) NOT NULL DEFAULT 'monthly', -- 'annual' | 'one_time' | 'monthly'
      month VARCHAR(10) DEFAULT '', -- 'YYYY-MM' for monthly items
      title VARCHAR(255) NOT NULL,
      frequency VARCHAR(50) NOT NULL DEFAULT 'Monthly',
      due_date VARCHAR(50) DEFAULT '',
      base_fee NUMERIC(12,2) NOT NULL DEFAULT 0,
      discount NUMERIC(12,2) NOT NULL DEFAULT 0,
      net_payable NUMERIC(12,2) NOT NULL DEFAULT 0,
      paid_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
      due_balance NUMERIC(12,2) NOT NULL DEFAULT 0,
      status VARCHAR(30) NOT NULL DEFAULT 'DUE', -- 'PAID' | 'DUE'
      concession_reason TEXT DEFAULT '',
      receipt_no VARCHAR(100) DEFAULT '',
      payment_info TEXT DEFAULT '',
      sort_order INT DEFAULT 0,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS idx_sfs_student_session ON student_fee_structure_items(institution_id, student_id, session);
  `)
}

function getSessionMonths(session: string) {
  const m = /^(\d{4})-(\d{2,4})$/.exec(session)
  const startYear = m ? Number(m[1]) : new Date().getFullYear()
  const months: Array<{ month: string; label: string }> = []
  for (let i = 0; i < 12; i++) {
    const d = new Date(Date.UTC(startYear, 3 + i, 1)) // April (3) to March (14)
    const ym = d.toISOString().slice(0, 7)
    const label = d.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })
    months.push({ month: ym, label })
  }
  return months
}

async function seedDefaultFeeStructureForStudent(institutionId: string, studentId: string, session: string) {
  const existing = await pool.query(
    `SELECT COUNT(*)::int AS cnt FROM student_fee_structure_items WHERE institution_id = $1 AND student_id = $2 AND session = $3`,
    [institutionId, studentId, session]
  )
  if ((existing.rows[0]?.cnt ?? 0) > 0) return

  const annualItems = [
    ['annual', '', 'Admission Fee', 'One-Time', '15 Apr 2026', 10000, 1500, 8500, 8500, 0, 'PAID', 'Merit / Early Bird Concession (15%)', 'REC-ADM-2026-081', 'Paid via Net Banking on 12 Apr 2026', 1],
    ['annual', '', 'Annual Development Charges', 'Annual', '15 Apr 2026', 5000, 500, 4500, 4500, 0, 'PAID', 'Sibling Fee Concession', 'REC-DEV-2026-082', 'Paid via UPI on 12 Apr 2026', 2],
    ['annual', '', 'Annual Examination & Activity Fee', 'Annual', '30 Apr 2026', 3500, 0, 3500, 3500, 0, 'PAID', '', 'REC-EXM-2026-104', 'Paid via Card on 25 Apr 2026', 3],
    ['annual', '', 'Smart Learning & Lab Fee', 'Annual', '31 Oct 2026', 2500, 250, 2250, 0, 2250, 'DUE', '10% Academic Scholarship', '', '', 4],
    ['one_time', '', 'Registration & Student ID Fee', 'One-Time', '10 Apr 2026', 1000, 0, 1000, 1000, 0, 'PAID', '', 'REC-REG-2026-019', 'Paid via Cash on 08 Apr 2026', 5],
  ]

  for (const row of annualItems) {
    await pool.query(
      `INSERT INTO student_fee_structure_items (
         institution_id, student_id, session, category, month, title, frequency, due_date,
         base_fee, discount, net_payable, paid_amount, due_balance, status,
         concession_reason, receipt_no, payment_info, sort_order
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)`,
      [institutionId, studentId, session, ...row]
    )
  }

  const sessionMonths = getSessionMonths(session)
  for (let idx = 0; idx < sessionMonths.length; idx++) {
    const m = sessionMonths[idx]
    // Apr..Sep (idx 0..5) paid, Oct..Mar (idx 6..11) due — matches ~59% cleared
    const isPaid = idx < 6
    const dueLabel = `10 ${m.label}`
    const comps = [
      ['Tuition Fee', 3500, 350, 3150, '10% Academic Scholarship', 1],
      ['Smart Class & Computer Lab', 800, 0, 800, '', 2],
      ['School Transport / Bus Fee', 1200, 100, 1100, 'Route Sibling Concession', 3],
      ['Library & Sports Activity Fee', 500, 50, 450, 'Activity Waiver', 4],
    ] as const

    for (const [title, base, disc, net, reason, order] of comps) {
      await pool.query(
        `INSERT INTO student_fee_structure_items (
           institution_id, student_id, session, category, month, title, frequency, due_date,
           base_fee, discount, net_payable, paid_amount, due_balance, status,
           concession_reason, receipt_no, payment_info, sort_order
         ) VALUES ($1,$2,$3,'monthly',$4,$5,'Monthly',$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`,
        [
          institutionId,
          studentId,
          session,
          m.month,
          title,
          dueLabel,
          base,
          disc,
          net,
          isPaid ? net : 0,
          isPaid ? 0 : net,
          isPaid ? 'PAID' : 'DUE',
          reason,
          isPaid ? `REC-${m.month.replace('-', '')}-0${order}` : '',
          isPaid ? `Paid via UPI on 08 ${m.label}` : '',
          order,
        ]
      )
    }
  }
}

function mapFeeItem(r: any) {
  return {
    id: r.id,
    title: r.title,
    category: r.category,
    frequency: r.frequency,
    month: r.month || null,
    dueDate: r.due_date || '',
    status: r.status || 'DUE',
    baseFee: Number(r.base_fee ?? 0),
    discount: Number(r.discount ?? 0),
    netPayable: Number(r.net_payable ?? 0),
    paid: Number(r.paid_amount ?? 0),
    dueBalance: Number(r.due_balance ?? 0),
    concessionReason: r.concession_reason || '',
    receiptNo: r.receipt_no || '',
    paymentInfo: r.payment_info || '',
  }
}

/**
 * GET /api/student/fee-structure
 * Student Fee Structure: Overview (Session), Annual & One-Time Fees, and Monthly Fee Structure
 */
export async function GET(req: NextRequest) {
  try {
    await ensureStudentFeeStructureTable()

    const resolved = await resolveStudentFromRequest(req)
    if (!resolved.student) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    const { searchParams } = new URL(req.url)
    const now = new Date()
    const nowYear = now.getFullYear()
    const defaultSession = `${nowYear}-${String((nowYear + 1) % 100).padStart(2, '0')}`
    const session = searchParams.get('session')?.trim() || defaultSession

    await seedDefaultFeeStructureForStudent(student.institution_id, student.id, session)

    const sessionMonths = getSessionMonths(session)
    const currentYm = now.toISOString().slice(0, 7)
    const requestedMonth = searchParams.get('month')?.trim() || ''
    const selectedMonth = sessionMonths.some((m) => m.month === requestedMonth)
      ? requestedMonth
      : sessionMonths.some((m) => m.month === currentYm)
        ? currentYm
        : sessionMonths[0].month
    const selectedMonthMeta = sessionMonths.find((m) => m.month === selectedMonth) || sessionMonths[0]

    const res = await pool.query(
      `SELECT *
       FROM student_fee_structure_items
       WHERE institution_id = $1 AND student_id = $2 AND session = $3
       ORDER BY sort_order ASC, created_at ASC`,
      [student.institution_id, student.id, session]
    )

    const allItems = res.rows.map(mapFeeItem)
    const annualItems = allItems.filter((i) => i.category === 'annual' || i.category === 'one_time')
    const monthlyAll = allItems.filter((i) => i.category === 'monthly')
    const monthComponents = monthlyAll.filter((i) => i.month === selectedMonth)

    const sumFields = (list: ReturnType<typeof mapFeeItem>[]) => ({
      grossFee: list.reduce((a, b) => a + b.baseFee, 0),
      discount: list.reduce((a, b) => a + b.discount, 0),
      netPayable: list.reduce((a, b) => a + b.netPayable, 0),
      paid: list.reduce((a, b) => a + b.paid, 0),
      due: list.reduce((a, b) => a + b.dueBalance, 0),
    })

    const overallTotals = sumFields(allItems)
    const annualTotals = sumFields(annualItems)
    const monthTotals = sumFields(monthComponents)

    const clearedPercentage =
      overallTotals.netPayable > 0
        ? Math.round((overallTotals.paid / overallTotals.netPayable) * 100)
        : 0

    const monthDueDate = monthComponents[0]?.dueDate || `10 ${selectedMonthMeta.label}`
    const monthStatus =
      monthComponents.length === 0
        ? 'PAID'
        : monthTotals.due === 0
          ? 'PAID'
          : monthTotals.paid > 0
            ? 'PARTIAL'
            : 'PENDING'

    const availableMonths = sessionMonths.map((m) => {
      const comps = monthlyAll.filter((i) => i.month === m.month)
      const due = comps.reduce((a, b) => a + b.dueBalance, 0)
      return {
        month: m.month,
        label: m.label,
        hasPending: due > 0,
        status: due > 0 ? 'PENDING' : 'PAID',
      }
    })

    return NextResponse.json({
      success: true,
      session,
      sessions: [defaultSession],
      student: {
        id: student.id,
        studentId: student.id,
        name: student.name,
        classId: student.class_id,
        sectionId: student.section_id,
        rollNo: student.roll_no,
        admissionNo: student.admission_no,
        institutionId: student.institution_id,
      },
      overview: {
        session,
        netPayableAmount: overallTotals.netPayable,
        balanceDue: overallTotals.due,
        grossFee: overallTotals.grossFee,
        discount: overallTotals.discount,
        totalPaid: overallTotals.paid,
        totalDue: overallTotals.due,
        clearedPercentage,
      },
      annualAndOneTime: {
        summary: {
          totalItems: annualItems.length,
          totalFee: annualTotals.grossFee,
          discount: annualTotals.discount,
          netPayable: annualTotals.netPayable,
          paid: annualTotals.paid,
          due: annualTotals.due,
        },
        items: annualItems,
      },
      monthly: {
        selectedMonth,
        selectedMonthLabel: selectedMonthMeta.label,
        availableMonths,
        summary: {
          month: selectedMonth,
          monthLabel: selectedMonthMeta.label,
          dueDate: monthDueDate,
          status: monthStatus,
          baseFee: monthTotals.grossFee,
          discount: monthTotals.discount,
          netPayable: monthTotals.netPayable,
          paid: monthTotals.paid,
          dueBalance: monthTotals.due,
        },
        components: monthComponents,
      },
    })
  } catch (err: any) {
    console.error('GET /api/student/fee-structure error:', err)
    return NextResponse.json({ error: err?.message || 'Failed to load student fee structure' }, { status: 500 })
  }
}
