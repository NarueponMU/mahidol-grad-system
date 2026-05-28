import { Request, Response } from 'express';
import { RowDataPacket } from 'mysql2';
import pool from '../utils/db';
import { writeLog } from '../utils/logger';
import { Thesis, ThesisExam } from '../types';

// ----------------------------------------------------------------
// GET /api/theses/:studentId
// ----------------------------------------------------------------
export async function getThesis(req: Request, res: Response): Promise<void> {
  try {
    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT t.*, s.first_name_th, s.last_name_th, s.first_name_en, s.last_name_en,
              s.curriculum_code, s.curriculum_type, s.student_status
       FROM theses t
       JOIN students s ON s.id = t.student_id
       WHERE t.student_id = ?`,
      [req.params.studentId]
    );
    if (!rows.length) { res.status(404).json({ message: 'Thesis record not found' }); return; }
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
}

// ----------------------------------------------------------------
// GET /api/theses  – list all with student info, pagination
// ----------------------------------------------------------------
export async function listTheses(req: Request, res: Response): Promise<void> {
  try {
    const { keyword, curriculum_code, page = '1', pageSize = '20' } = req.query as Record<string, string>;

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (keyword) {
      conditions.push(
        `(t.student_id LIKE ? OR t.thesis_title LIKE ?
           OR t.primary_advisor LIKE ? OR s.first_name_en LIKE ? OR s.last_name_en LIKE ?)`
      );
      const kw = `%${keyword}%`;
      params.push(kw, kw, kw, kw, kw);
    }
    if (curriculum_code) { conditions.push('s.curriculum_code = ?'); params.push(curriculum_code); }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const [[{ total }]] = await pool.execute<RowDataPacket[]>(
      `SELECT COUNT(*) AS total
       FROM theses t JOIN students s ON s.id = t.student_id ${where}`,
      params as any[]
    );

    const pageNum = Math.max(1, parseInt(page, 10));
    const pageSz  = Math.min(100, Math.max(1, parseInt(pageSize, 10)));
    const offset  = (pageNum - 1) * pageSz;

    // เปลี่ยนมาใช้ pool.query เพื่อแก้บั๊กเรื่อง String/Number ใน LIMIT OFFSET กับ MySQL
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT t.*, s.first_name_th, s.last_name_th, s.first_name_en, s.last_name_en,
              s.curriculum_code, s.curriculum_type, s.student_status
       FROM theses t
       JOIN students s ON s.id = t.student_id
       ${where}
       ORDER BY t.student_id ASC
       LIMIT ? OFFSET ?`,
      [...params, pageSz, offset]
    );

    res.json({
      data:       rows,
      total:      total as number,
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
// POST /api/theses
// ----------------------------------------------------------------
export async function createThesis(req: Request, res: Response): Promise<void> {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const t: Thesis = req.body;

    // Verify student exists
    const [stRows] = await conn.execute<RowDataPacket[]>(
      'SELECT id FROM students WHERE id = ?', [t.student_id]
    );
    if (!stRows.length) {
      await conn.rollback();
      res.status(404).json({ message: `Student ${t.student_id} not found` });
      return;
    }

    await conn.execute(
      `INSERT INTO theses
         (student_id, thesis_title, thesis_type, primary_advisor,
          co_advisor, order_number, order_date)
       VALUES (?,?,?,?,?,?,?)`,
      [
        t.student_id, t.thesis_title ?? null, t.thesis_type ?? null,
        t.primary_advisor ?? null, t.co_advisor ?? null,
        t.order_number ?? null, t.order_date ?? null,
      ]
    );

    await conn.commit();
    await writeLog(req.user!, 'INSERT', 'theses', t.student_id, null, t as any);
    res.status(201).json({ message: 'Thesis created', student_id: t.student_id });
  } catch (err: any) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') {
      res.status(409).json({ message: 'Thesis record already exists for this student' });
    } else {
      console.error(err);
      res.status(500).json({ message: 'Internal server error' });
    }
  } finally {
    conn.release();
  }
}

// ----------------------------------------------------------------
// PUT /api/theses/:studentId
// ----------------------------------------------------------------
export async function updateThesis(req: Request, res: Response): Promise<void> {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [existing] = await conn.execute<RowDataPacket[]>(
      'SELECT * FROM theses WHERE student_id = ?', [req.params.studentId]
    );
    if (!existing.length) {
      await conn.rollback();
      res.status(404).json({ message: 'Thesis record not found' });
      return;
    }

    const before = existing[0];
    const t: Partial<Thesis> = req.body;

    await conn.execute(
      `UPDATE theses SET
         thesis_title = ?, thesis_type = ?, primary_advisor = ?,
         co_advisor = ?, order_number = ?, order_date = ?
       WHERE student_id = ?`,
      [
        t.thesis_title    ?? before.thesis_title,
        t.thesis_type     ?? before.thesis_type,
        t.primary_advisor ?? before.primary_advisor,
        t.co_advisor      ?? before.co_advisor,
        t.order_number    ?? before.order_number,
        t.order_date      ?? before.order_date,
        req.params.studentId,
      ]
    );

    const [after] = await conn.execute<RowDataPacket[]>(
      'SELECT * FROM theses WHERE student_id = ?', [req.params.studentId]
    );

    await conn.commit();
    await writeLog(req.user!, 'UPDATE', 'theses', req.params.studentId, before, after[0]);
    res.json({ message: 'Thesis updated', data: after[0] });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  } finally {
    conn.release();
  }
}

// ----------------------------------------------------------------
// GET /api/theses/:studentId/exam
// ----------------------------------------------------------------
export async function getExam(req: Request, res: Response): Promise<void> {
  try {
    const [rows] = await pool.execute<RowDataPacket[]>(
      'SELECT * FROM thesis_exams WHERE student_id = ?',
      [req.params.studentId]
    );
    if (!rows.length) { res.status(404).json({ message: 'Exam record not found' }); return; }
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
}

// ----------------------------------------------------------------
// POST /api/theses/:studentId/exam
// ----------------------------------------------------------------
export async function createExam(req: Request, res: Response): Promise<void> {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const e: ThesisExam = { ...req.body, student_id: req.params.studentId };

    // Verify thesis exists
    const [thRows] = await conn.execute<RowDataPacket[]>(
      'SELECT student_id FROM theses WHERE student_id = ?', [e.student_id]
    );
    if (!thRows.length) {
      await conn.rollback();
      res.status(404).json({ message: `Thesis for student ${e.student_id} not found` });
      return;
    }

    await conn.execute(
      `INSERT INTO thesis_exams
         (student_id, order_number, order_date, proposal_date,
          defense_date, committee_members, exam_result)
       VALUES (?,?,?,?,?,?,?)`,
      [
        e.student_id, e.order_number ?? null, e.order_date ?? null,
        e.proposal_date ?? null, e.defense_date ?? null,
        JSON.stringify(e.committee_members ?? []),
        e.exam_result ?? null,
      ]
    );

    await conn.commit();
    await writeLog(req.user!, 'INSERT', 'thesis_exams', e.student_id, null, e as any);
    res.status(201).json({ message: 'Exam record created' });
  } catch (err: any) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') {
      res.status(409).json({ message: 'Exam record already exists for this student' });
    } else {
      console.error(err);
      res.status(500).json({ message: 'Internal server error' });
    }
  } finally {
    conn.release();
  }
}

// ----------------------------------------------------------------
// PUT /api/theses/:studentId/exam
// ----------------------------------------------------------------
export async function updateExam(req: Request, res: Response): Promise<void> {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [existing] = await conn.execute<RowDataPacket[]>(
      'SELECT * FROM thesis_exams WHERE student_id = ?', [req.params.studentId]
    );
    if (!existing.length) {
      await conn.rollback();
      res.status(404).json({ message: 'Exam record not found' });
      return;
    }

    const before = existing[0];
    const e: Partial<ThesisExam> = req.body;

    // จัดการแปลงโครงสร้าง Object ให้เป็น JSON string สำหรับเตรียมบันทึกลง MySQL
    const updatedCommittee = e.committee_members 
      ? JSON.stringify(e.committee_members) 
      : (typeof before.committee_members === 'string' ? before.committee_members : JSON.stringify(before.committee_members ?? []));

    await conn.execute(
      `UPDATE thesis_exams SET
         order_number = ?, order_date = ?, proposal_date = ?,
         defense_date = ?, committee_members = ?, exam_result = ?
       WHERE student_id = ?`,
      [
        e.order_number       ?? before.order_number,
        e.order_date         ?? before.order_date,
        e.proposal_date      ?? before.proposal_date,
        e.defense_date       ?? before.defense_date,
        updatedCommittee,
        e.exam_result        ?? before.exam_result,
        req.params.studentId,
      ]
    );

    const [after] = await conn.execute<RowDataPacket[]>(
      'SELECT * FROM thesis_exams WHERE student_id = ?', [req.params.studentId]
    );

    await conn.commit();
    await writeLog(req.user!, 'UPDATE', 'thesis_exams', req.params.studentId, before, after[0]);
    res.json({ message: 'Exam updated', data: after[0] });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  } finally {
    conn.release();
  }
}