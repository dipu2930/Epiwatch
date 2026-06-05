import pg from 'pg';
import { logger } from '../utils/logger.js';

const { Pool } = pg;

export const db = new Pool({
  connectionString: process.env.DATABASE_URL,
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || 'epiwatch_db',
  user: process.env.DB_USER || 'epiwatch_user',
  password: process.env.DB_PASS || 'epiwatch_pass',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
  ssl: false,
});

db.on('connect', () => logger.debug('DB pool: new client connected'));
db.on('error', (err) => logger.error('DB pool error:', err));

export async function query<T = any>(sql: string, params?: any[]): Promise<T[]> {
  const start = Date.now();
  const res = await db.query(sql, params);
  const duration = Date.now() - start;
  if (duration > 200) logger.warn(`Slow query (${duration}ms): ${sql.slice(0, 80)}`);
  return res.rows as T[];
}

export async function queryOne<T = any>(sql: string, params?: any[]): Promise<T | null> {
  const rows = await query<T>(sql, params);
  return rows[0] ?? null;
}

export async function transaction<T>(fn: (client: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
