import app from './app';
import pool from './utils/db';

const PORT = parseInt(process.env.PORT || '4000', 10);

async function start(): Promise<void> {
  try {
    // Verify DB connection before starting
    const conn = await pool.getConnection();
    console.log('✅  MySQL connected');
    conn.release();

    app.listen(PORT, () => {
      console.log(`🚀  Server running on http://localhost:${PORT}`);
      console.log(`📋  API base: http://localhost:${PORT}/api`);
    });
  } catch (err) {
    console.error('❌  Failed to connect to MySQL:', err);
    process.exit(1);
  }
}

start();
