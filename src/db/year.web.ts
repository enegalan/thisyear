import { YearRecord } from "./types";
import { CHECKINS_KEY, GOALS_KEY } from "./goals.web";
import { readJson, writeJson } from "./webStorage";

const YEAR_KEY = "thisyear.year";

function buildYearRecord(year: number, existingId?: number): YearRecord {
  return {
    id: existingId ?? 1,
    year,
    wordOfYear: null,
    note: null,
    reviewCompleted: null,
    reviewNotCompleted: null,
    reviewLessons: null,
    reviewNotes: null,
    setupLocked: false
  };
}

export async function getYear(): Promise<YearRecord | null> {
  const record = await readJson<YearRecord | null>(YEAR_KEY, null);
  if (!record) {
    return null;
  }
  if (typeof record.setupLocked !== "boolean") {
    return { ...record, setupLocked: false };
  }
  return record;
}

export async function getYearById(id: number): Promise<YearRecord | null> {
  const year = await getYear();
  if (!year || year.id !== id) {
    return null;
  }
  return year;
}

export async function createYear(year: number): Promise<YearRecord> {
  const existing = await getYear();
  const record = buildYearRecord(year, existing?.id);
  await writeJson(YEAR_KEY, record);
  return record;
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
  await writeJson(YEAR_KEY, record);
}

export async function resetForNewYear(
  currentYear: number
): Promise<YearRecord> {
  await writeJson(YEAR_KEY, null);
  await writeJson(GOALS_KEY, []);
  await writeJson(CHECKINS_KEY, []);
  return createYear(currentYear);
}

export async function lockYear(record: YearRecord): Promise<YearRecord> {
  const updated = { ...record, setupLocked: true };
  await updateYear(updated);
  return updated;
}
