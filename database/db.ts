import Database from 'better-sqlite3';
import path from 'path';
import { ENV } from '../config/env';

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!db) {
    const dbPath = path.isAbsolute(ENV.DATABASE_PATH)
      ? ENV.DATABASE_PATH
      : path.resolve(process.cwd(), ENV.DATABASE_PATH);
    db = new Database(dbPath);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
  }
  return db;
}

export function closeDb(): void {
  if (db) {
    db.close();
    db = null;
  }
}
