const Database = require('better-sqlite3');
const path = require('path');
const db = new Database(process.env.DATABASE_PATH || path.join(__dirname, '..', 'ledgrai.db'));

function initDB() {
  db.pragma('journal_mode = WAL');
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, password TEXT NOT NULL,
      name TEXT NOT NULL, business_name TEXT DEFAULT '', plan TEXT DEFAULT 'free',
      stripe_customer_id TEXT, stripe_subscription_id TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY, user_id TEXT NOT NULL, date TEXT NOT NULL,
      description TEXT NOT NULL, amount REAL NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('income','expense')),
      category TEXT DEFAULT 'Uncategorized', ai_category TEXT, ai_notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
    CREATE TABLE IF NOT EXISTS reports (
      id TEXT PRIMARY KEY, user_id TEXT NOT NULL, title TEXT NOT NULL,
      type TEXT NOT NULL, content TEXT NOT NULL, ai_summary TEXT,
      period_start TEXT, period_end TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
    CREATE TABLE IF NOT EXISTS social_posts (
      id TEXT PRIMARY KEY, platform TEXT NOT NULL, content TEXT NOT NULL,
      hashtags TEXT, status TEXT DEFAULT 'draft',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS invoices (
      id TEXT PRIMARY KEY, user_id TEXT NOT NULL, client_name TEXT NOT NULL,
      client_email TEXT, items TEXT NOT NULL, total REAL NOT NULL,
      status TEXT DEFAULT 'draft', due_date TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
  `);
}

module.exports = { db, initDB };
