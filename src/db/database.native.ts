import {
  openDatabaseSync,
  type SQLiteDatabase,
  type SQLiteRunResult
} from "expo-sqlite";

export const db: SQLiteDatabase = openDatabaseSync("thisyear.db");

export type SqlParams = Array<string | number | null>;

export async function runAsync(
  sql: string,
  params: SqlParams = []
): Promise<SQLiteRunResult> {
  return db.runAsync(sql, params);
}

export async function getAllAsync<T>(
  sql: string,
  params: SqlParams = []
): Promise<T[]> {
  return db.getAllAsync<T>(sql, params);
}

export async function getFirstAsync<T>(
  sql: string,
  params: SqlParams = []
): Promise<T | null> {
  const rows = await getAllAsync<T>(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

export async function initDatabase(): Promise<void> {
  await db.execAsync("PRAGMA foreign_keys = ON;");
  await db.execAsync(
    "CREATE TABLE IF NOT EXISTS Year (" +
      "id INTEGER PRIMARY KEY NOT NULL," +
      "year INTEGER NOT NULL," +
      "word_of_year TEXT," +
      "note TEXT," +
      "review_completed TEXT," +
      "review_not_completed TEXT," +
      "review_lessons TEXT," +
      "review_notes TEXT," +
      "setup_locked INTEGER NOT NULL DEFAULT 0" +
      ");"
  );
  try {
    await db.execAsync(
      "ALTER TABLE Year ADD COLUMN setup_locked INTEGER NOT NULL DEFAULT 0;"
    );
  } catch {
    // Column already exists.
  }
  await db.execAsync(
    "CREATE TABLE IF NOT EXISTS Goal (" +
      "id INTEGER PRIMARY KEY NOT NULL," +
      "year_id INTEGER NOT NULL," +
      "title TEXT NOT NULL," +
      "category TEXT NOT NULL," +
      "description TEXT," +
      "status TEXT NOT NULL," +
      "sort_order INTEGER NOT NULL," +
      "completed_month INTEGER," +
      "FOREIGN KEY(year_id) REFERENCES Year(id) ON DELETE CASCADE" +
      ");"
  );
  try {
    await db.execAsync("ALTER TABLE Goal ADD COLUMN completed_month INTEGER;");
  } catch {
    // Column already exists.
  }
  await db.execAsync(
    "CREATE TABLE IF NOT EXISTS MonthlyCheckIn (" +
      "id INTEGER PRIMARY KEY NOT NULL," +
      "goal_id INTEGER NOT NULL," +
      "month INTEGER NOT NULL," +
      "progress_level TEXT NOT NULL," +
      "note TEXT," +
      "UNIQUE(goal_id, month)," +
      "FOREIGN KEY(goal_id) REFERENCES Goal(id) ON DELETE CASCADE" +
      ");"
  );
}
