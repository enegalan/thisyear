import { getAllAsync, getFirstAsync, runAsync } from "./database";
import { CheckInRecord } from "./types";

function mapCheckIn(row: any): CheckInRecord {
  return {
    id: row.id as number,
    goalId: row.goal_id as number,
    month: row.month as number,
    progressLevel: row.progress_level as string,
    note: (row.note as string) ?? null
  };
}

export async function getCheckInsForGoal(
  goalId: number
): Promise<CheckInRecord[]> {
  const rows = await getAllAsync<any>(
    "SELECT * FROM MonthlyCheckIn WHERE goal_id = ? ORDER BY month ASC;",
    [goalId]
  );
  return rows.map((row) => mapCheckIn(row));
}

export async function getCheckIn(
  goalId: number,
  month: number
): Promise<CheckInRecord | null> {
  const row = await getFirstAsync<any>(
    "SELECT * FROM MonthlyCheckIn WHERE goal_id = ? AND month = ? LIMIT 1;",
    [goalId, month]
  );
  return row ? mapCheckIn(row) : null;
}

export async function upsertCheckIn(
  goalId: number,
  month: number,
  progressLevel: string,
  note: string | null
): Promise<void> {
  await runAsync(
    "INSERT INTO MonthlyCheckIn (goal_id, month, progress_level, note) VALUES (?, ?, ?, ?) " +
      "ON CONFLICT(goal_id, month) DO UPDATE SET progress_level = excluded.progress_level, note = excluded.note;",
    [goalId, month, progressLevel, note]
  );
}
