import { Request, Response } from 'express';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import ExcelJS from 'exceljs';
import pool from '../utils/db';
import { writeLog } from '../utils/logger';
import { Student, StudentFilters, ValidationError, UploadResult } from '../types';

// ----------------------------------------------------------------
// GET /api/students  – paginated, filtered list
// ----------------------------------------------------------------
export async function listStudents(req: Request, res: Response): Promise<void> {
  try {
    const {
      keyword,
      curriculum_code,
      curriculum_type,
      student_status,
      gender,
      page     = '1',
      pageSize = '20',
      sortField = 'id',
      sortOrder = 'asc',
    } = req.query as Record<string, string>;

    const allowedSortFields = [
      'id', 'first_name_th', 'last_name_th',
      'first_name_en', 'last_name_en',
      'curriculum_code', 'student_status', 'created_at',
    ];
    const safeSort  = allowedSortFields.includes(sortField) ? sortField : 'id';
    const safeOrder = sortOrder === 'desc' ? 'DESC' : 'ASC';

    const conditions: string[] = [];
    const params: unknown[]    = [];

    if (keyword) {
      conditions.push(
        `(s.id LIKE ? OR s.first_name_th LIKE ? OR s.last_name_th LIKE ?
           OR s.first_name_en LIKE ? OR s.last_name_en LIKE ?
           OR s.mu_email LIKE ?)`
      );
      const kw = `%${keyword}%`;
      params.push(kw, kw, kw, kw, kw, kw);
    }
    if (curriculum_code) { conditions.push('s.curriculum_code = ?'); params.push(curriculum_code); }
    if (curriculum_type) { conditions.push('s.curriculum_type = ?'); params.push(curriculum_type); }
    if (student_status)  { conditions.push('s.student_status = ?');  params.push(student_status);  }
    if (gender)          { conditions.push('s.gender = ?');           params.push(gender);          }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const [[{ total }]] = await pool.execute<RowDataPacket[]>(
      `SELECT COUNT(*) AS total FROM students s ${where}`,
      params as any[]
    );

    const pageNum  = Math.max(1, parseInt(page, 10));
    const pageSz   = Math.min(100, Math.max(1, parseInt(pageSize, 10)));
    const offset   = (pageNum - 1) * pageSz;

    // เปลี่ยนจาก pool.execute มาเป็น pool.query เพื่อแก้บั๊ก LIMIT ? OFFSET ? ที่มีปัญหากับ Prepared Statement
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT s.* FROM students s ${where}
       ORDER BY s.${safeSort} ${safeOrder}
       LIMIT ? OFFSET ?`,
      [...params, pageSz, offset]
    );

    res.json({
      data:       rows,
      total:      (total as number),
      page:       pageNum,
      pageSize:   pageSz,
      totalPages: Math.ceil((total as number) / pageSz),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
}

// ----------------------------------------------------------------
// GET /api/students/:id
// ----------------------------------------------------------------
export async function getStudent(req: Request, res: Response): Promise<void> {
  try {
    const [rows] = await pool.execute<RowDataPacket[]>(
      'SELECT * FROM students WHERE id = ?',
      [req.params.id]
    );
    if (!rows.length) { res.status(404).json({ message: 'Student not found' }); return; }
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
}

// ----------------------------------------------------------------
// POST /api/students
// ----------------------------------------------------------------
export async function createStudent(req: Request, res: Response): Promise<void> {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const s: Student = req.body;

    await conn.execute<ResultSetHeader>(
      `INSERT INTO students
         (id, title, first_name_th, middle_name_th, last_name_th,
          first_name_en, middle_name_en, last_name_en,
          gender, curriculum_code, curriculum_type,
          mu_email, non_mu_email, student_status, graduation_date, last_semester)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [
        s.id, s.title, s.first_name_th, s.middle_name_th ?? null,
        s.last_name_th, s.first_name_en, s.middle_name_en ?? null,
        s.last_name_en, s.gender, s.curriculum_code, s.curriculum_type,
        s.mu_email ?? null, s.non_mu_email ?? null,
        s.student_status || 'Active',
        s.graduation_date ?? null, s.last_semester ?? null,
      ]
    );

    await conn.commit();
    await writeLog(req.user!, 'INSERT', 'students', s.id, null, s as any);
    res.status(201).json({ message: 'Student created', id: s.id });
  } catch (err: any) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') {
      res.status(409).json({ message: `Student ID ${req.body.id} already exists` });
    } else {
      console.error(err);
      res.status(500).json({ message: 'Internal server error' });
    }
  } finally {
    conn.release();
  }
}

// ----------------------------------------------------------------
// PUT /api/students/:id
// ----------------------------------------------------------------
export async function updateStudent(req: Request, res: Response): Promise<void> {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [existing] = await conn.execute<RowDataPacket[]>(
      'SELECT * FROM students WHERE id = ?',
      [req.params.id]
    );
    if (!existing.length) {
      await conn.rollback();
      res.status(404).json({ message: 'Student not found' });
      return;
    }

    const before = existing[0];
    const s: Partial<Student> = req.body;

    await conn.execute(
      `UPDATE students SET
         title = ?, first_name_th = ?, middle_name_th = ?,
         last_name_th = ?, first_name_en = ?, middle_name_en = ?,
         last_name_en = ?, gender = ?, curriculum_code = ?,
         curriculum_type = ?, mu_email = ?, non_mu_email = ?,
         student_status = ?, graduation_date = ?, last_semester = ?
       WHERE id = ?`,
      [
        s.title          ?? before.title,
        s.first_name_th  ?? before.first_name_th,
        s.middle_name_th ?? before.middle_name_th,
        s.last_name_th   ?? before.last_name_th,
        s.first_name_en  ?? before.first_name_en,
        s.middle_name_en ?? before.middle_name_en,
        s.last_name_en   ?? before.last_name_en,
        s.gender         ?? before.gender,
        s.curriculum_code ?? before.curriculum_code,
        s.curriculum_type ?? before.curriculum_type,
        s.mu_email       ?? before.mu_email,
        s.non_mu_email   ?? before.non_mu_email,
        s.student_status ?? before.student_status,
        s.graduation_date ?? before.graduation_date,
        s.last_semester  ?? before.last_semester,
        req.params.id,
      ]
    );

    const [after] = await conn.execute<RowDataPacket[]>(
      'SELECT * FROM students WHERE id = ?', [req.params.id]
    );

    await conn.commit();
    await writeLog(req.user!, 'UPDATE', 'students', req.params.id, before, after[0]);
    res.json({ message: 'Student updated', data: after[0] });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  } finally {
    conn.release();
  }
}

// ----------------------------------------------------------------
// GET /api/students/refs  – reference data for dropdowns
// ----------------------------------------------------------------
export async function getRefs(_req: Request, res: Response): Promise<void> {
  try {
    const [[curricula], [genders], [titles], [currTypes]] = await Promise.all([
      pool.execute<RowDataPacket[]>('SELECT * FROM ref_curricula'),
      pool.execute<RowDataPacket[]>('SELECT * FROM ref_genders'),
      pool.execute<RowDataPacket[]>('SELECT * FROM ref_titles'),
      pool.execute<RowDataPacket[]>('SELECT * FROM ref_curriculum_types'),
    ]);
    res.json({ curricula, genders, titles, curriculumTypes: currTypes });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
}

// ----------------------------------------------------------------
// POST /api/students/upload  – Excel import (Admin only)
// ----------------------------------------------------------------
const VALID_CURRICULA    = ['ITCSD', 'ITCSM', 'ITCYM', 'ITGTM'];
const VALID_GENDERS      = ['M', 'F'];
const VALID_TITLES       = ['นาย', 'นาง', 'นางสาว'];
const VALID_CURR_TYPES   = ['ภาคปกติ', 'ภาคพิเศษ'];
const MU_EMAIL_DOMAIN    = '@student.mahidol.ac.th';

function validateStudentRow(
  row: Record<string, string>,
  rowIndex: number,
  seenIds: Set<string>
): ValidationError[] {
  const errors: ValidationError[] = [];

  // VR-01: 7-digit numeric ID
  const id = String(row['ID'] || '').trim();
  if (!/^\d{7}$/.test(id)) {
    errors.push({ row: rowIndex, field: 'ID', message: `VR-01: ID "${id}" must be exactly 7 numeric digits` });
  }

  // VR-02: Duplicate within file
  if (id && seenIds.has(id)) {
    errors.push({ row: rowIndex, field: 'ID', message: `VR-02: Duplicate ID "${id}" found within uploaded file` });
  }

  // Required fields
  const requiredFields = [
    ['คำนำหน้าชื่อ', 'Title'],
    ['ชื่อ(TH)', 'First Name (TH)'],
    ['นามสกุล(TH)', 'Last Name (TH)'],
    ['ชื่อ(EN)', 'First Name (EN)'],
    ['นามสกุล(EN)', 'Last Name (EN)'],
    ['เพศ', 'Gender'],
    ['รหัสหลักสูตร', 'Curriculum Code'],
    ['ประเภทหลักสูตร', 'Curriculum Type'],
  ];

  for (const [key, label] of requiredFields) {
    if (!String(row[key] || '').trim()) {
      errors.push({ row: rowIndex, field: key, message: `${label} is required` });
    }
  }

  // Ref validations
  const title = String(row['คำนำหน้าชื่อ'] || '').trim();
  if (title && !VALID_TITLES.includes(title)) {
    errors.push({ row: rowIndex, field: 'คำนำหน้าชื่อ', message: `Title "${title}" is not valid. Must be one of: ${VALID_TITLES.join(', ')}` });
  }

  const gender = String(row['เพศ'] || '').trim();
  if (gender && !VALID_GENDERS.includes(gender)) {
    errors.push({ row: rowIndex, field: 'เพศ', message: `Gender "${gender}" must be M or F` });
  }

  const currCode = String(row['รหัสหลักสูตร'] || '').trim();
  if (currCode && !VALID_CURRICULA.includes(currCode)) {
    errors.push({ row: rowIndex, field: 'รหัสหลักสูตร', message: `Curriculum code "${currCode}" is not valid. Must be one of: ${VALID_CURRICULA.join(', ')}` });
  }

  const currType = String(row['ประเภทหลักสูตร'] || '').trim();
  if (currType && !VALID_CURR_TYPES.includes(currType)) {
    errors.push({ row: rowIndex, field: 'ประเภทหลักสูตร', message: `Curriculum type "${currType}" must be ภาคปกติ or ภาคพิเศษ` });
  }

  // VR-11: MU email domain
  const muEmail = String(row['MU email'] || '').trim();
  if (muEmail && !muEmail.endsWith(MU_EMAIL_DOMAIN)) {
    errors.push({ row: rowIndex, field: 'MU email', message: `VR-11: MU email must end with ${MU_EMAIL_DOMAIN}` });
  }

  // VR-12: Non-MU email must NOT be MU domain
  const nonMuEmail = String(row['Non-MU email'] || '').trim();
  if (nonMuEmail && nonMuEmail.endsWith(MU_EMAIL_DOMAIN)) {
    errors.push({ row: rowIndex, field: 'Non-MU email', message: `VR-12: Non-MU email must NOT use ${MU_EMAIL_DOMAIN}` });
  }

  return errors;
}

export async function uploadStudents(req: Request, res: Response): Promise<void> {
  if (!req.file) {
    res.status(400).json({ message: 'No file uploaded' });
    return;
  }

  try {
    const workbook = new ExcelJS.Workbook();
    // เพิ่มเทคนิคการหลบ Type compiler ของ Buffer เวอร์ชันใหม่
    await workbook.xlsx.load(req.file.buffer as any);

    const sheet = workbook.getWorksheet('Student');
    if (!sheet) {
      res.status(422).json({ message: 'Worksheet named "Student" not found in uploaded file' });
      return;
    }

    // Extract headers from row 1
    const headerRow = sheet.getRow(1);
    const headers: string[] = [];
    headerRow.eachCell({ includeEmpty: true }, (cell) => {
      headers.push(String(cell.value || '').trim());
    });

    const allErrors: ValidationError[]  = [];
    const validRows: Record<string, string>[] = [];
    const seenIds  = new Set<string>();

    sheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
      if (rowNumber === 1) return; // skip header

      const rowData: Record<string, string> = {};
      row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        const header = headers[colNumber - 1];
        if (header) rowData[header] = String(cell.value ?? '').trim();
      });

      const id = String(rowData['ID'] || '').trim();
      const rowErrors = validateStudentRow(rowData, rowNumber, seenIds);

      if (id) seenIds.add(id);

      if (rowErrors.length === 0) {
        validRows.push(rowData);
      } else {
        allErrors.push(...rowErrors);
      }
    });

    // VR-03: Check DB duplicates for valid rows
    if (validRows.length > 0) {
      const ids = validRows.map((r) => r['ID']);
      const placeholders = ids.map(() => '?').join(',');
      const [existing] = await pool.execute<RowDataPacket[]>(
        `SELECT id FROM students WHERE id IN (${placeholders})`,
        ids as any[]
      );
      const existingIds = new Set((existing as RowDataPacket[]).map((r) => r.id));

      for (const row of validRows) {
        if (existingIds.has(row['ID'])) {
          allErrors.push({
            row: 0,
            field: 'ID',
            message: `VR-03: Student ID "${row['ID']}" already exists in the database`,
          });
        }
      }
    }

    // Filter out rows that have DB duplicate errors
    const dbDupIds = allErrors
      .filter((e) => e.message.startsWith('VR-03'))
      .map((e) => e.message.match(/"([^"]+)"/)?.[1])
      .filter(Boolean) as string[];

    const insertableRows = validRows.filter((r) => !dbDupIds.includes(r['ID']));

    // Insert valid rows
    const inserted: string[] = [];
    if (insertableRows.length > 0) {
      const conn = await pool.getConnection();
      try {
        await conn.beginTransaction();
        for (const row of insertableRows) {
          const student: Student = {
            id:               row['ID'],
            title:            row['คำนำหน้าชื่อ'],
            first_name_th:    row['ชื่อ(TH)'],
            middle_name_th:   row['ชื่อกลาง(TH)'] || null,
            last_name_th:     row['นามสกุล(TH)'],
            first_name_en:    row['ชื่อ(EN)'],
            middle_name_en:   row['ชื่อกลาง(EN)'] || null,
            last_name_en:     row['นามสกุล(EN)'],
            gender:           row['เพศ'],
            curriculum_code:  row['รหัสหลักสูตร'],
            curriculum_type:  row['ประเภทหลักสูตร'],
            mu_email:         row['MU email'] || null,
            non_mu_email:     row['Non-MU email'] || null,
            student_status:   'Active',
          };

          // ปรับปรุงคำสั่ง SQL บรรทัดที่เคยพัง หยิบโควตาเดี่ยวออก และเช็กความสอดคล้องของอาร์กิวเมนต์
          await conn.execute(
            `INSERT INTO students
               (id, title, first_name_th, middle_name_th, last_name_th,
                first_name_en, middle_name_en, last_name_en,
                gender, curriculum_code, curriculum_type,
                mu_email, non_mu_email, student_status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              student.id, student.title, student.first_name_th, student.middle_name_th,
              student.last_name_th, student.first_name_en, student.middle_name_en,
              student.last_name_en, student.gender, student.curriculum_code,
              student.curriculum_type, student.mu_email, student.non_mu_email,
              student.student_status,
            ] as any[]
          );
          inserted.push(student.id);
        }
        await conn.commit();

        // Audit log for bulk upload
        await writeLog(
          req.user!,
          'UPLOAD',
          'students',
          'BULK',
          null,
          { inserted },
          { totalRows: seenIds.size, errorCount: allErrors.length } as any
        );
      } catch (err) {
        await conn.rollback();
        throw err;
      } finally {
        conn.release();
      }
    }

    const result: UploadResult = {
      totalRows:    seenIds.size,
      successCount: inserted.length,
      errorCount:   allErrors.length,
      errors:       allErrors,
      inserted,
    };

    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to process Excel file', error: String(err) });
  }
}