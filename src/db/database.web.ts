export type SqlParams = Array<string | number | null>;

export async function initDatabase(): Promise<void> {
  return;
}

export async function runAsync(): Promise<never> {
  throw new Error("SQLite is not available on web.");
}

export async function getAllAsync<T>(): Promise<T[]> {
  throw new Error("SQLite is not available on web.");
}

export async function getFirstAsync<T>(): Promise<T | null> {
  throw new Error("SQLite is not available on web.");
}
