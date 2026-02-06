import { GoalRecord } from "./types";
import { readJson, writeJson } from "./webStorage";

export const GOALS_KEY = "thisyear.goals";
export const CHECKINS_KEY = "thisyear.checkins";
const MAX_GOALS = 7;

type CheckInStore = Array<{
  id: number;
  goalId: number;
  month: number;
  progressLevel: string;
  note: string | null;
}>;

async function readGoals(): Promise<GoalRecord[]> {
  return readJson<GoalRecord[]>(GOALS_KEY, []);
}

async function writeGoals(goals: GoalRecord[]): Promise<void> {
  await writeJson(GOALS_KEY, goals);
}

async function readCheckIns(): Promise<CheckInStore> {
  return readJson<CheckInStore>(CHECKINS_KEY, []);
}

async function writeCheckIns(checkins: CheckInStore): Promise<void> {
  await writeJson(CHECKINS_KEY, checkins);
}

function nextGoalId(goals: GoalRecord[]): number {
  const maxId = goals.reduce((max, goal) => Math.max(max, goal.id), 0);
  return maxId + 1;
}

export async function getGoals(yearId: number): Promise<GoalRecord[]> {
  const goals = await readGoals();
  return goals
    .filter((goal) => goal.yearId === yearId)
    .map((goal) => ({
      ...goal,
      completedMonth:
        goal.completedMonth === undefined ? null : goal.completedMonth
    }))
    .sort((left, right) => left.sortOrder - right.sortOrder);
}

export async function getGoalById(id: number): Promise<GoalRecord | null> {
  const goals = await readGoals();
  const found = goals.find((goal) => goal.id === id);
  if (!found) {
    return null;
  }
  return {
    ...found,
    completedMonth:
      found.completedMonth === undefined ? null : found.completedMonth
  };
}

export async function createGoal(
  yearId: number,
  title: string,
  category: string,
  description: string | null,
  status: string
): Promise<GoalRecord> {
  const goals = await readGoals();
  const yearGoals = goals.filter((goal) => goal.yearId === yearId);
  if (yearGoals.length >= MAX_GOALS) {
    throw new Error("Goal limit reached.");
  }
  const nextOrder = yearGoals.length;
  const goal: GoalRecord = {
    id: nextGoalId(goals),
    yearId,
    title,
    category,
    description,
    status,
    sortOrder: nextOrder,
    completedMonth: null
  };
  const updated = [...goals, goal];
  await writeGoals(updated);
  return goal;
}

export async function updateGoal(goal: GoalRecord): Promise<void> {
  const goals = await readGoals();
  const updated = goals.map((item) => (item.id === goal.id ? goal : item));
  await writeGoals(updated);
}

export async function deleteGoal(id: number): Promise<void> {
  const goals = await readGoals();
  const updatedGoals = goals.filter((goal) => goal.id !== id);
  await writeGoals(updatedGoals);

  const checkIns = await readCheckIns();
  const updatedCheckIns = checkIns.filter((item) => item.goalId !== id);
  await writeCheckIns(updatedCheckIns);
}

export async function moveGoal(
  goalId: number,
  direction: "up" | "down"
): Promise<void> {
  const goals = await readGoals();
  const goal = goals.find((item) => item.id === goalId);
  if (!goal) {
    return;
  }
  const yearGoals = goals
    .filter((item) => item.yearId === goal.yearId)
    .sort((left, right) => left.sortOrder - right.sortOrder);
  const currentIndex = yearGoals.findIndex((item) => item.id === goalId);
  if (currentIndex === -1) {
    return;
  }
  const targetIndex =
    direction === "up" ? currentIndex - 1 : currentIndex + 1;
  if (targetIndex < 0 || targetIndex >= yearGoals.length) {
    return;
  }
  const reordered = [...yearGoals];
  const temp = reordered[currentIndex];
  reordered[currentIndex] = reordered[targetIndex];
  reordered[targetIndex] = temp;

  const normalized = reordered.map((item, index) => ({
    ...item,
    sortOrder: index
  }));
  const normalizedMap = new Map(
    normalized.map((item) => [item.id, item])
  );
  const merged = goals.map((item) => normalizedMap.get(item.id) ?? item);
  await writeGoals(merged);
}
