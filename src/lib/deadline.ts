/**
 * Lost items are kept until the end of the Japanese school year: March 31.
 * From April onward the deadline is March 31 of the following calendar year.
 */
export function storageDeadline(now: Date): Date {
  const year = now.getMonth() >= 3 ? now.getFullYear() + 1 : now.getFullYear();
  return new Date(year, 2, 31, 23, 59, 59);
}

/** Whole days remaining until the deadline (0 on March 31 itself). */
export function daysUntilDeadline(now: Date): number {
  const d = storageDeadline(now);
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfDeadline = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.round((startOfDeadline.getTime() - startOfToday.getTime()) / 86_400_000);
}
