import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'
import { resolveStudentFromRequest } from '@/lib/student-homework'
import { ensureStudentPayFeeTables, getStudentPaymentOptions } from '@/lib/student-pay-fee'

function formatMonthLabel(ym: string) {
  if (!ym || !/^\d{4}-\d{2}$/.test(ym)) return ym
  const [y, m] = ym.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

export async function GET(req: NextRequest) {
  try {
    const resolved = await resolveStudentFromRequest(req)
    if (!resolved.student) {
      return NextResponse.json({ success: false, error: resolved.error }, { status: resolved.status || 401 })
    }

    const student = resolved.student
    const session = req.nextUrl.searchParams.get('session')?.trim() || '2026-27'

    await ensureStudentPayFeeTables()

    // Ensure student_fee_structure_items is populated if empty by checking existing count
    const cntRes = await pool.query(
      `SELECT COUNT(*)::int AS cnt FROM student_fee_structure_items WHERE institution_id = $1 AND student_id = $2 AND session = $3`,
      [student.institution_id, student.id, session]
    )

    if ((cntRes.rows[0]?.cnt ?? 0) === 0) {
      // Trigger seeding via fee-structure helper logic if needed
      const baseOrigin = req.nextUrl.origin
      await fetch(
        `${baseOrigin}/api/student/fee-structure?studentId=${encodeURIComponent(student.id)}&session=${encodeURIComponent(session)}`,
        { headers: req.headers.get('authorization') ? { authorization: req.headers.get('authorization')! } : {} }
      ).catch(() => {})
    }

    const res = await pool.query(
      `SELECT
         id,
         title,
         category,
         frequency,
         month,
         due_date,
         net_payable::float AS "netPayable",
         paid_amount::float AS "paidAmount",
         due_balance::float AS "dueBalance",
         status
       FROM student_fee_structure_items
       WHERE institution_id = $1
         AND student_id = $2
         AND session = $3
         AND UPPER(COALESCE(status, 'DUE')) <> 'PAID'
         AND due_balance > 0
       ORDER BY month ASC, sort_order ASC, created_at ASC`,
      [student.institution_id, student.id, session]
    )

    const dueItems = res.rows.map(r => ({
      id: r.id,
      title: r.title,
      category: r.category,
      frequency: r.frequency,
      month: r.month || '',
      monthLabel: r.month ? formatMonthLabel(r.month) : 'Annual / One-Time',
      dueDate: r.due_date || '',
      netPayable: Number(r.netPayable || 0),
      paidAmount: Number(r.paidAmount || 0),
      dueAmount: Number(r.dueBalance || 0),
      status: r.status || 'DUE',
    }))

    const monthMap = new Map<
      string,
      {
        month: string
        monthLabel: string
        dueDate: string
        isOverdue: boolean
        totalAmount: number
        itemsCount: number
        items: typeof dueItems
      }
    >()

    const otherDueItems: typeof dueItems = []

    for (const item of dueItems) {
      if (item.category === 'monthly' && item.month) {
        if (!monthMap.has(item.month)) {
          monthMap.set(item.month, {
            month: item.month,
            monthLabel: item.monthLabel,
            dueDate: item.dueDate,
            isOverdue: true,
            totalAmount: 0,
            itemsCount: 0,
            items: [],
          })
        }
        const grp = monthMap.get(item.month)!
        grp.items.push(item)
        grp.totalAmount += item.dueAmount
        grp.itemsCount += 1
      } else {
        otherDueItems.push(item)
      }
    }

    const months = Array.from(monthMap.values())
    const totalDue = dueItems.reduce((sum, i) => sum + i.dueAmount, 0)
    const firstOverdueDate = months[0]?.dueDate || otherDueItems[0]?.dueDate || ''

    const paymentOptions = await getStudentPaymentOptions(student.institution_id)

    return NextResponse.json({
      success: true,
      session,
      paymentOptions,
      student: {
        id: student.id,
        studentId: student.id,
        name: student.name,
        classId: student.class_id,
        sectionId: student.section_id,
        className: student.class_name || '',
        sectionName: student.section_name || '',
        rollNo: student.roll_no || '',
        admissionNo: student.admission_no || '',
        status: 'Active',
        avatar: null,
      },
      summary: {
        totalDue,
        monthsDue: months.length,
        totalItems: dueItems.length,
        fineIncluded: 0,
        overdueDate: firstOverdueDate,
      },
      months,
      otherDueItems,
      dueItems,
    })
  } catch (err: any) {
    console.error('GET /api/student/pay-fee error:', err)
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to load due fees' },
      { status: 500 }
    )
  }
}
