import pool from './db';
import { SystemLog, AuthUser } from '../types';

export async function writeLog(
  user: AuthUser,
  actionType: SystemLog['action_type'],
  targetTable: string,
  targetId: string,
  before: Record<string, unknown> | null,
  after: Record<string, unknown> | null,
  meta?: Record<string, unknown>
): Promise<void> {
  const payload = { before, after, ...(meta ? { meta } : {}) };

  await pool.execute(
    `INSERT INTO system_logs
       (user_id, username, role, action_type, target_table, target_id, payload)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      user.id,
      user.username,
      user.role,
      actionType,
      targetTable,
      targetId,
      JSON.stringify(payload),
    ]
  );
}
