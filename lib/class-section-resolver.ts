import pool from '@/lib/db'

export async function ensureClassSectionMasterTables(institutionId?: string) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS institute_classes (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id VARCHAR(255) NOT NULL,
      name VARCHAR(100) NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE (institution_id, name)
    );

    CREATE TABLE IF NOT EXISTS institute_sections (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id VARCHAR(255) NOT NULL,
      class_id UUID NOT NULL,
      name VARCHAR(50) NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE (institution_id, class_id, name)
    );
  `)

  if (institutionId) {
    // Sync distinct classes & sections from institute_students for this institution
    await pool.query(
      `INSERT INTO institute_classes (institution_id, name)
       SELECT DISTINCT institution_id::text, TRIM(class_name)
       FROM institute_students
       WHERE institution_id::text = $1
         AND COALESCE(TRIM(class_name), '') <> ''
       ON CONFLICT (institution_id, name) DO NOTHING`,
      [institutionId]
    )

    await pool.query(
      `INSERT INTO institute_sections (institution_id, class_id, name)
       SELECT DISTINCT s.institution_id::text, c.id, COALESCE(NULLIF(TRIM(s.section_name), ''), 'A')
       FROM institute_students s
       JOIN institute_classes c
         ON c.institution_id = s.institution_id::text
        AND LOWER(TRIM(c.name)) = LOWER(TRIM(s.class_name))
       WHERE s.institution_id::text = $1
         AND COALESCE(TRIM(s.class_name), '') <> ''
       ON CONFLICT (institution_id, class_id, name) DO NOTHING`,
      [institutionId]
    )
  }
}

export async function resolveClassAndSection(
  institutionId: string,
  input: {
    classId?: string | null
    sectionId?: string | null
    className?: string | null
    sectionName?: string | null
  }
): Promise<{
  classId: string
  className: string
  sectionId: string
  sectionName: string
}> {
  if (!institutionId) {
    return {
      classId: input.classId?.trim() || '',
      className: input.className?.trim() || '',
      sectionId: input.sectionId?.trim() || '',
      sectionName: input.sectionName?.trim() || '',
    }
  }

  await ensureClassSectionMasterTables(institutionId)

  let classId = (input.classId || '').trim()
  let className = (input.className || '').trim()
  let sectionId = (input.sectionId || '').trim()
  let sectionName = (input.sectionName || '').trim()

  if (classId && !className) {
    const cRes = await pool.query(
      `SELECT id::text AS id, name FROM institute_classes WHERE id::text = $1 AND institution_id = $2 LIMIT 1`,
      [classId, institutionId]
    )
    if (cRes.rows.length > 0) {
      className = cRes.rows[0].name
    }
  } else if (className && !classId && className.toLowerCase() !== 'all classes') {
    const cRes = await pool.query(
      `SELECT id::text AS id, name FROM institute_classes WHERE institution_id = $1 AND LOWER(TRIM(name)) = LOWER(TRIM($2)) LIMIT 1`,
      [institutionId, className]
    )
    if (cRes.rows.length > 0) {
      classId = cRes.rows[0].id
      className = cRes.rows[0].name
    } else {
      const ins = await pool.query(
        `INSERT INTO institute_classes (institution_id, name) VALUES ($1, $2)
         ON CONFLICT (institution_id, name) DO UPDATE SET name = EXCLUDED.name
         RETURNING id::text AS id, name`,
        [institutionId, className]
      )
      classId = ins.rows[0].id
    }
  }

  if (sectionId && !sectionName) {
    const sRes = await pool.query(
      `SELECT id::text AS id, name, class_id::text AS class_id FROM institute_sections WHERE id::text = $1 AND institution_id = $2 LIMIT 1`,
      [sectionId, institutionId]
    )
    if (sRes.rows.length > 0) {
      sectionName = sRes.rows[0].name
      if (!classId && sRes.rows[0].class_id) {
        classId = sRes.rows[0].class_id
        const cRes = await pool.query(
          `SELECT name FROM institute_classes WHERE id::text = $1 LIMIT 1`,
          [classId]
        )
        if (cRes.rows.length > 0) className = cRes.rows[0].name
      }
    }
  } else if (sectionName && !sectionId && classId && sectionName.toLowerCase() !== 'all sections') {
    const sRes = await pool.query(
      `SELECT id::text AS id, name FROM institute_sections WHERE institution_id = $1 AND class_id::text = $2 AND LOWER(TRIM(name)) = LOWER(TRIM($3)) LIMIT 1`,
      [institutionId, classId, sectionName]
    )
    if (sRes.rows.length > 0) {
      sectionId = sRes.rows[0].id
      sectionName = sRes.rows[0].name
    } else {
      const ins = await pool.query(
        `INSERT INTO institute_sections (institution_id, class_id, name) VALUES ($1, $2::uuid, $3)
         ON CONFLICT (institution_id, class_id, name) DO UPDATE SET name = EXCLUDED.name
         RETURNING id::text AS id, name`,
        [institutionId, classId, sectionName]
      )
      sectionId = ins.rows[0].id
    }
  }

  return { classId, className, sectionId, sectionName }
}

export async function ensureSubjectMasterTable(institutionId: string) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS institute_subjects (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      institution_id VARCHAR(255) NOT NULL,
      name VARCHAR(150) NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE (institution_id, name)
    );
  `)

  if (!institutionId) return

  await pool.query(
    `INSERT INTO institute_subjects (institution_id, name)
     SELECT DISTINCT $1, TRIM(subject)
     FROM (
       SELECT subject FROM institute_homework_tasks WHERE institution_id::text = $1 AND COALESCE(TRIM(subject), '') <> ''
       UNION
       SELECT subject FROM institute_homeworks WHERE institution_id::text = $1 AND COALESCE(TRIM(subject), '') <> ''
       UNION
       SELECT subject FROM institute_timetable WHERE institution_id::text = $1 AND COALESCE(TRIM(subject), '') <> '' AND LOWER(TRIM(subject)) NOT LIKE '%lunch%'
     ) sub
     ON CONFLICT (institution_id, name) DO NOTHING`,
    [institutionId]
  )
}

export async function getSubjectMap(institutionId: string): Promise<Map<string, { id: string; name: string }>> {
  const map = new Map<string, { id: string; name: string }>()
  if (!institutionId) return map
  try {
    await ensureSubjectMasterTable(institutionId)
    const res = await pool.query(
      `SELECT id::text AS id, name FROM institute_subjects WHERE institution_id = $1`,
      [institutionId]
    )
    for (const r of res.rows) {
      map.set(r.name.trim().toLowerCase(), { id: r.id, name: r.name.trim() })
    }
  } catch {
    // ignore if dependent tables don't exist yet
  }
  return map
}

export async function resolveSubjectByIdOrName(
  institutionId: string,
  input: { subjectId?: string | null; subject?: string | null }
): Promise<{ subjectId: string; subjectName: string }> {
  const subjectId = (input.subjectId || '').trim()
  const subject = (input.subject || '').trim()
  if (!institutionId) return { subjectId, subjectName: subject }

  await ensureSubjectMasterTable(institutionId)

  if (subjectId) {
    const res = await pool.query(
      `SELECT id::text AS id, name FROM institute_subjects WHERE id::text = $1 AND institution_id = $2 LIMIT 1`,
      [subjectId, institutionId]
    )
    if (res.rows.length > 0) {
      return { subjectId: res.rows[0].id, subjectName: res.rows[0].name }
    }
  }

  if (subject) {
    const res = await pool.query(
      `SELECT id::text AS id, name FROM institute_subjects WHERE institution_id = $1 AND LOWER(TRIM(name)) = LOWER(TRIM($2)) LIMIT 1`,
      [institutionId, subject]
    )
    if (res.rows.length > 0) {
      return { subjectId: res.rows[0].id, subjectName: res.rows[0].name }
    }
    const ins = await pool.query(
      `INSERT INTO institute_subjects (institution_id, name) VALUES ($1, $2)
       ON CONFLICT (institution_id, name) DO UPDATE SET name = EXCLUDED.name
       RETURNING id::text AS id, name`,
      [institutionId, subject]
    )
    return { subjectId: ins.rows[0].id, subjectName: ins.rows[0].name }
  }

  return { subjectId: '', subjectName: '' }
}
