export type YearRecord = {
  id: number;
  year: number;
  wordOfYear: string | null;
  note: string | null;
  reviewCompleted: string | null;
  reviewNotCompleted: string | null;
  reviewLessons: string | null;
  reviewNotes: string | null;
  setupLocked: boolean;
};

export type GoalRecord = {
  id: number;
  yearId: number;
  title: string;
  category: string;
  description: string | null;
  status: string;
  sortOrder: number;
  completedMonth: number | null;
};

export type CheckInRecord = {
  id: number;
  goalId: number;
  month: number;
  progressLevel: string;
  note: string | null;
};
