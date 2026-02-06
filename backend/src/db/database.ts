import Database from "better-sqlite3";
import path from "path";

const dbPath = path.join(__dirname, "../../clawcommerce.db");
export const db = new Database(dbPath);

// Enable foreign keys
db.pragma("foreign_keys = ON");

// Create jobs table
db.exec(`
  CREATE TABLE IF NOT EXISTS jobs (
    jobId INTEGER PRIMARY KEY,
    hirer TEXT NOT NULL,
    worker TEXT NOT NULL,
    amount TEXT NOT NULL,
    description TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'OPEN',
    resultUri TEXT,
    createdAt INTEGER NOT NULL,
    updatedAt INTEGER NOT NULL
  )
`);

// Create indexes for faster queries
db.exec(`
  CREATE INDEX IF NOT EXISTS idx_jobs_hirer ON jobs(hirer);
  CREATE INDEX IF NOT EXISTS idx_jobs_worker ON jobs(worker);
  CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
`);

console.log("Database initialized at:", dbPath);

export default db;
