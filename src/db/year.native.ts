import { getFirstAsync, runAsync } from "./database";
import { YearRecord } from "./types";

function mapYear(row: any): YearRecord {
  return {
    id: row.id as number,
    year: row.year as number,
    wordOfYear: (row.word_of_year as string) ?? null,
    note: (row.note as string) ?? null,
    reviewCompleted: (row.review_completed as string) ?? null,
    reviewNotCompleted: (row.review_not_completed as string) ?? null,
    reviewLessons: (row.review_lessons as string) ?? null,
    reviewNotes: (row.review_notes as string) ?? null,
    setupLocked: Number(row.setup_locked ?? 0) === 1
  };
}

export async function getYear(): Promise<YearRecord | null> {
  const row = await getFirstAsync<any>("SELECT * FROM Year LIMIT 1;");
  return row ? mapYear(row) : null;
}

export async function getYearById(id: number): Promise<YearRecord | null> {
  const row = await getFirstAsync<any>("SELECT * FROM Year WHERE id = ?;", [
    id
  ]);
  return row ? mapYear(row) : null;
}

export async function createYear(year: number): Promise<YearRecord> {
  const result = await runAsync(
    "INSERT INTO Year (year, word_of_year, note, review_completed, review_not_completed, review_lessons, review_notes, setup_locked) VALUES (?, ?, ?, ?, ?, ?, ?, ?);",
    [year, null, null, null, null, null, null, 0]
  );
  const created = await getYearById(result.lastInsertRowId);
  if (!created) {
    throw new Error("Failed to create year record.");
  }
  return created;
}

export async function getOrCreateCurrentYear(): Promise<YearRecord> {
  const existing = await getYear();
  if (existing) {
    return existing;
  }
  const currentYear = new Date().getFullYear();
  return createYear(currentYear);
}

export async function updateYear(record: YearRecord): Promise<void> {
  await runAsync(
    "UPDATE Year SET year = ?, word_of_year = ?, note = ?, review_completed = ?, review_not_completed = ?, review_lessons = ?, review_notes = ?, setup_locked = ? WHERE id = ?;",
    [
      record.year,
      record.wordOfYear,
      record.note,
      record.reviewCompleted,
      record.reviewNotCompleted,
      record.reviewLessons,
      record.reviewNotes,
      record.setupLocked ? 1 : 0,
      record.id
    ]
  );
}

export async function resetForNewYear(
  currentYear: number
): Promise<YearRecord> {
  await runAsync("DELETE FROM MonthlyCheckIn;");
  await runAsync("DELETE FROM Goal;");
  await runAsync("DELETE FROM Year;");
  return createYear(currentYear);
}

export async function lockYear(record: YearRecord): Promise<YearRecord> {
  const updated = { ...record, setupLocked: true };
  await updateYear(updated);
  return updated;
}
