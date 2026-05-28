import { Request, Response } from 'express';
import { RowDataPacket } from 'mysql2';
import pool from '../utils/db';

// ----------------------------------------------------------------
// GET /api/logs  – paginated audit log viewer (Admin only)
// ----------------------------------------------------------------
export async function listLogs(req: Request, res: Response): Promise<void> {
  try {
    const {
      action_type,
      target_table,
      username,
      page     = '1',
      pageSize = '30',
    } = req.query as Record<string, string>;

    const conditions: string[] = [];
    const params: unknown[]    = [];

    if (action_type)  { conditions.push('action_type = ?');  params.push(action_type);  }
    if (target_table) { conditions.push('target_table = ?'); params.push(target_table); }
    if (username)     { conditions.push('username LIKE ?');  params.push(`%${username}%`); }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    // ใส่ as any[] เพื่อเคลียร์ปัญหา Strict Type Checking ของ TypeScript
    const [[{ total }]] = await pool.execute<RowDataPacket[]>(
      `SELECT COUNT(*) AS total FROM system_logs ${where}`,
      params as any[]
    );

    const pageNum = Math.max(1, parseInt(page, 10));
    const pageSz  = Math.min(100, Math.max(1, parseInt(pageSize, 10)));
    const offset  = (pageNum - 1) * pageSz;

    // เปลี่ยนจาก pool.execute มาเป็น pool.query เพื่อตัดปัญหาความจุกจิกเรื่องประเภทข้อมูลของ LIMIT/OFFSET
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM system_logs ${where}
       ORDER BY timestamp DESC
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
// GET /api/logs/:id  – single log entry
// ----------------------------------------------------------------
export async function getLog(req: Request, res: Response): Promise<void> {
  try {
    const [rows] = await pool.execute<RowDataPacket[]>(
      'SELECT * FROM system_logs WHERE id = ?',
      [req.params.id]
    );
    if (!rows.length) { res.status(404).json({ message: 'Log entry not found' }); return; }
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
}