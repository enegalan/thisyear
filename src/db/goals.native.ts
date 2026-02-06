import { getAllAsync, getFirstAsync, runAsync } from "./database";
import { GoalRecord } from "./types";

const MAX_GOALS = 7;

function mapGoal(row: any): GoalRecord {
  return {
    id: row.id as number,
    yearId: row.year_id as number,
    title: row.title as string,
    category: row.category as string,
    description: (row.description as string) ?? null,
    status: row.status as string,
    sortOrder: row.sort_order as number,
    completedMonth:
      row.completed_month === null || row.completed_month === undefined
        ? null
        : (row.completed_month as number)
  };
}

export async function getGoals(yearId: number): Promise<GoalRecord[]> {
  const rows = await getAllAsync<any>(
    "SELECT * FROM Goal WHERE year_id = ? ORDER BY sort_order ASC;",
    [yearId]
  );
  return rows.map((row) => mapGoal(row));
}

export async function getGoalById(id: number): Promise<GoalRecord | null> {
  const row = await getFirstAsync<any>("SELECT * FROM Goal WHERE id = ?;", [
    id
  ]);
  return row ? mapGoal(row) : null;
}

export async function createGoal(
  yearId: number,
  title: string,
  category: string,
  description: string | null,
  status: string
): Promise<GoalRecord> {
  const countRow = await getFirstAsync<any>(
    "SELECT COUNT(*) as count FROM Goal WHERE year_id = ?;",
    [yearId]
  );
  const count = (countRow?.count as number) ?? 0;
  if (count >= MAX_GOALS) {
    throw new Error("Goal limit reached.");
  }

  const maxRow = await getFirstAsync<any>(
    "SELECT MAX(sort_order) as max_order FROM Goal WHERE year_id = ?;",
    [yearId]
  );
  const maxOrder = (maxRow?.max_order as number) ?? -1;
  const nextOrder = maxOrder + 1;

  const insertResult = await runAsync(
    "INSERT INTO Goal (year_id, title, category, description, status, sort_order, completed_month) VALUES (?, ?, ?, ?, ?, ?, ?);",
    [yearId, title, category, description, status, nextOrder, null]
  );
  const created = await getGoalById(insertResult.lastInsertRowId);
  if (!created) {
    throw new Error("Failed to create goal.");
  }
  return created;
}

export async function updateGoal(goal: GoalRecord): Promise<void> {
  await runAsync(
    "UPDATE Goal SET title = ?, category = ?, description = ?, status = ?, sort_order = ?, completed_month = ? WHERE id = ?;",
    [
      goal.title,
      goal.category,
      goal.description,
      goal.status,
      goal.sortOrder,
      goal.completedMonth,
      goal.id
    ]
  );
}

export async function deleteGoal(id: number): Promise<void> {
  await runAsync("DELETE FROM Goal WHERE id = ?;", [id]);
}

export async function moveGoal(
  goalId: number,
  direction: "up" | "down"
): Promise<void> {
  const goal = await getGoalById(goalId);
  if (!goal) {
    return;
  }
  const goals = await getGoals(goal.yearId);
  const currentIndex = goals.findIndex((item) => item.id === goalId);
  if (currentIndex === -1) {
    return;
  }
  const targetIndex =
    direction === "up" ? currentIndex - 1 : currentIndex + 1;
  if (targetIndex < 0 || targetIndex >= goals.length) {
    return;
  }
  const targetGoal = goals[targetIndex];

  await runAsync(
    "UPDATE Goal SET sort_order = ? WHERE id = ?;",
    [targetGoal.sortOrder, goal.id]
  );
  await runAsync(
    "UPDATE Goal SET sort_order = ? WHERE id = ?;",
    [goal.sortOrder, targetGoal.id]
  );
}
