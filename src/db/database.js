import Database from 'better-sqlite3';
import pg from 'pg';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const { Pool } = pg;

class ClearPotDatabase {
  constructor() {
    this.usePostgres = process.env.DATABASE_URL || process.env.PGHOST;
    this.sqliteDb = null;
    this.pgPool = null;
    this.initialized = false;
  }

  async init() {
    if (this.initialized) return;

    if (this.usePostgres) {
      this.pgPool = new Pool({
        connectionString: process.env.DATABASE_URL,
        host: process.env.PGHOST || 'localhost',
        port: process.env.PGPORT || 5432,
        database: process.env.PGDATABASE || 'clearpot',
        user: process.env.PGUSER || 'clearpot',
        password: process.env.PGPASSWORD || 'clearpot2024',
        max: 20,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 2000,
      });

      this.pgPool.on('error', (err) => {
        console.error('Unexpected PostgreSQL pool error:', err);
      });

      await this.runMigrationsPostgres();
      console.log('Connected to PostgreSQL database');
    } else {
      const DB_PATH = path.join(__dirname, '..', '..', 'cholatax.db');
      this.sqliteDb = new Database(DB_PATH);
      this.sqliteDb.pragma('journal_mode = WAL');
      this.sqliteDb.pragma('foreign_keys = ON');
      await this.runMigrationsSQLite();
      console.log('Connected to SQLite database');
    }

    this.initialized = true;
  }

  async runMigrationsPostgres() {
    const client = await this.pgPool.connect();
    try {
      await client.query(`
        CREATE TABLE IF NOT EXISTS traders (
          id SERIAL PRIMARY KEY,
          phone VARCHAR(50) UNIQUE NOT NULL,
          name VARCHAR(200) NOT NULL,
          tpin VARCHAR(50) NOT NULL,
          market VARCHAR(100) NOT NULL,
          sector VARCHAR(100) NOT NULL DEFAULT 'Fresh Produce',
          created_at TIMESTAMP NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS setasides (
          id SERIAL PRIMARY KEY,
          trader_id INTEGER NOT NULL REFERENCES traders(id) ON DELETE CASCADE,
          sales_amount DECIMAL(12,2) NOT NULL,
          setaside_amount DECIMAL(12,2) NOT NULL,
          date DATE NOT NULL
        );

        CREATE TABLE IF NOT EXISTS payments (
          id SERIAL PRIMARY KEY,
          trader_id INTEGER NOT NULL REFERENCES traders(id) ON DELETE CASCADE,
          month VARCHAR(7) NOT NULL,
          amount DECIMAL(12,2) NOT NULL,
          zra_ref VARCHAR(100) NOT NULL,
          paid_on_time BOOLEAN NOT NULL,
          simulated BOOLEAN NOT NULL DEFAULT true
        );

        CREATE TABLE IF NOT EXISTS withdrawals (
          id SERIAL PRIMARY KEY,
          trader_id INTEGER NOT NULL REFERENCES traders(id) ON DELETE CASCADE,
          amount DECIMAL(12,2) NOT NULL,
          date DATE NOT NULL,
          flagged_month VARCHAR(7) NOT NULL
        );

        CREATE TABLE IF NOT EXISTS share_codes (
          code VARCHAR(6) PRIMARY KEY,
          trader_id INTEGER NOT NULL REFERENCES traders(id) ON DELETE CASCADE,
          expires_at TIMESTAMP NOT NULL,
          used BOOLEAN NOT NULL DEFAULT false
        );

        CREATE TABLE IF NOT EXISTS view_log (
          id SERIAL PRIMARY KEY,
          trader_id INTEGER NOT NULL REFERENCES traders(id) ON DELETE CASCADE,
          viewer VARCHAR(200) NOT NULL,
          code VARCHAR(6) NOT NULL,
          timestamp TIMESTAMP NOT NULL DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_setasides_trader_date ON setasides(trader_id, date DESC);
        CREATE INDEX IF NOT EXISTS idx_payments_trader_month ON payments(trader_id, month DESC);
        CREATE INDEX IF NOT EXISTS idx_withdrawals_trader_date ON withdrawals(trader_id, date DESC);
        CREATE INDEX IF NOT EXISTS idx_share_codes_expires ON share_codes(expires_at);
      `);
    } finally {
      client.release();
    }
  }

  async runMigrationsSQLite() {
    this.sqliteDb.exec(`
      CREATE TABLE IF NOT EXISTS traders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        phone TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        tpin TEXT NOT NULL,
        market TEXT NOT NULL,
        sector TEXT NOT NULL DEFAULT 'Fresh Produce',
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS setasides (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        trader_id INTEGER NOT NULL,
        sales_amount REAL NOT NULL,
        setaside_amount REAL NOT NULL,
        date TEXT NOT NULL,
        FOREIGN KEY (trader_id) REFERENCES traders(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS payments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        trader_id INTEGER NOT NULL,
        month TEXT NOT NULL,
        amount REAL NOT NULL,
        zra_ref TEXT NOT NULL,
        paid_on_time INTEGER NOT NULL,
        simulated INTEGER NOT NULL DEFAULT 1,
        FOREIGN KEY (trader_id) REFERENCES traders(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS withdrawals (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        trader_id INTEGER NOT NULL,
        amount REAL NOT NULL,
        date TEXT NOT NULL,
        flagged_month TEXT NOT NULL,
        FOREIGN KEY (trader_id) REFERENCES traders(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS share_codes (
        code TEXT PRIMARY KEY,
        trader_id INTEGER NOT NULL,
        expires_at TEXT NOT NULL,
        used INTEGER NOT NULL DEFAULT 0,
        FOREIGN KEY (trader_id) REFERENCES traders(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS view_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        trader_id INTEGER NOT NULL,
        viewer TEXT NOT NULL,
        code TEXT NOT NULL,
        timestamp TEXT NOT NULL,
        FOREIGN KEY (trader_id) REFERENCES traders(id) ON DELETE CASCADE
      );
    `);
  }

  // SQLite-style prepare/run/get/all methods that work with both databases
  prepare(sql) {
    if (this.usePostgres) {
      return new PostgresStatement(this.pgPool, sql);
    }
    return this.sqliteDb.prepare(sql);
  }

  exec(sql) {
    if (this.usePostgres) {
      return this.pgPool.query(sql);
    }
    return this.sqliteDb.exec(sql);
  }

  transaction(fn) {
    if (this.usePostgres) {
      return async (...args) => {
        const client = await this.pgPool.connect();
        try {
          await client.query('BEGIN');
          const result = await fn(...args);
          await client.query('COMMIT');
          return result;
        } catch (e) {
          await client.query('ROLLBACK');
          throw e;
        } finally {
          client.release();
        }
      };
    }
    return this.sqliteDb.transaction(fn);
  }

  pragma(key, value) {
    if (!this.usePostgres) {
      this.sqliteDb.pragma(`${key} = ${value}`);
    }
  }

  async close() {
    if (this.pgPool) {
      await this.pgPool.end();
    }
    if (this.sqliteDb) {
      this.sqliteDb.close();
    }
  }
}

class PostgresStatement {
  constructor(pool, sql) {
    this.pool = pool;
    this.sql = sql;
  }

  // Convert SQLite placeholders (?) to PostgreSQL ($1, $2, ...)
  convertPlaceholders(sql) {
    let index = 0;
    return sql.replace(/\?/g, () => `$${++index}`);
  }

  async run(...params) {
    const convertedSql = this.convertPlaceholders(this.sql);
    const result = await this.pool.query(convertedSql, params);
    return {
      lastInsertRowid: result.rows[0]?.id || null,
      changes: result.rowCount || 0,
    };
  }

  async get(...params) {
    const convertedSql = this.convertPlaceholders(this.sql);
    const result = await this.pool.query(convertedSql, params);
    return result.rows[0] || null;
  }

  async all(...params) {
    const convertedSql = this.convertPlaceholders(this.sql);
    const result = await this.pool.query(convertedSql, params);
    return result.rows;
  }

  // For iterating (not commonly used with pg)
  iterate() {
    throw new Error('iterate() not supported with PostgreSQL. Use all() instead.');
  }
}

// Singleton instance
const db = new ClearPotDatabase();

export default db;
export { ClearPotDatabase as Database };