/** The fields of an edit that are different from the saved record, because a form sends only what changed. */
export function changedFields<T extends object>(saved: T, edited: T): Partial<T> {
  const entries = Object.entries(edited).filter(([name, value]) => value !== saved[name as keyof T]);
  return Object.fromEntries(entries) as Partial<T>;
}
