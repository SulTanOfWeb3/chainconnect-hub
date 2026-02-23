import sqlite3 from 'sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const dbPath = join(__dirname, 'database.db');

// Initialize database
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err);
  } else {
    console.log('Connected to SQLite database');
    initializeTables();
  }
});

// Create tables on startup
function initializeTables() {
  db.run(`
    CREATE TABLE IF NOT EXISTS contacts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      twitter TEXT,
      email TEXT,
      event TEXT,
      date_met DATE,
      notes TEXT,
      status TEXT DEFAULT 'pending',
      generated_message TEXT,
      has_reminder INTEGER DEFAULT 0,
      reminder_date DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) {
      console.error('Error creating contacts table:', err);
    } else {
      console.log('Contacts table initialized');
    }
  });

  // Create index on user_id for faster queries
  db.run(`
    CREATE INDEX IF NOT EXISTS idx_user_id ON contacts(user_id)
  `);

  // Create index on status for filtering
  db.run(`
    CREATE INDEX IF NOT EXISTS idx_status ON contacts(status)
  `);

  // Create index on reminder_date for reminder queries
  db.run(`
    CREATE INDEX IF NOT EXISTS idx_reminder_date ON contacts(reminder_date)
  `);
}

export default db;