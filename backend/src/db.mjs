import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BACKEND_ROOT = path.resolve(__dirname, "..");

export function getDbPath() {
  return process.env.REOSHIP_DB_PATH || path.join(BACKEND_ROOT, "data", "reoship.db");
}

export function openDatabase(dbPath = getDbPath()) {
  if (dbPath !== ":memory:") {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec("PRAGMA journal_mode = WAL;");
  return db;
}

export function runMigrations(db) {
  const migrationsDir = path.join(BACKEND_ROOT, "migrations");
  const files = fs
    .readdirSync(migrationsDir)
    .filter((file) => file.endsWith(".sql"))
    .sort();

  db.exec(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      applied_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const checkStmt = db.prepare("SELECT 1 FROM _migrations WHERE name = ?");
  const insertStmt = db.prepare("INSERT INTO _migrations (name) VALUES (?)");

  for (const file of files) {
    const alreadyApplied = checkStmt.get(file);
    if (alreadyApplied) continue;
    const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
    db.exec(sql);
    insertStmt.run(file);
  }
}
