import { CheckInRecord } from "./types";
import { readJson, writeJson } from "./webStorage";

export const CHECKINS_KEY = "thisyear.checkins";

async function readCheckIns(): Promise<CheckInRecord[]> {
  return readJson<CheckInRecord[]>(CHECKINS_KEY, []);
}

async function writeCheckIns(checkins: CheckInRecord[]): Promise<void> {
  await writeJson(CHECKINS_KEY, checkins);
}

function nextCheckInId(checkins: CheckInRecord[]): number {
  const maxId = checkins.reduce((max, item) => Math.max(max, item.id), 0);
  return maxId + 1;
}

export async function getCheckInsForGoal(
  goalId: number
): Promise<CheckInRecord[]> {
  const checkins = await readCheckIns();
  return checkins
    .filter((item) => item.goalId === goalId)
    .sort((left, right) => left.month - right.month);
}

export async function getCheckIn(
  goalId: number,
  month: number
): Promise<CheckInRecord | null> {
  const checkins = await readCheckIns();
  const found = checkins.find(
    (item) => item.goalId === goalId && item.month === month
  );
  return found ?? null;
}

export async function upsertCheckIn(
  goalId: number,
  month: number,
  progressLevel: string,
  note: string | null
): Promise<void> {
  const checkins = await readCheckIns();
  const index = checkins.findIndex(
    (item) => item.goalId === goalId && item.month === month
  );
  if (index >= 0) {
    const updated = [...checkins];
    updated[index] = {
      ...updated[index],
      progressLevel,
      note
    };
    await writeCheckIns(updated);
    return;
  }
  const created: CheckInRecord = {
    id: nextCheckInId(checkins),
    goalId,
    month,
    progressLevel,
    note
  };
  await writeCheckIns([...checkins, created]);
}
