export interface EmployeeLike {
  id: string;
  userId: string;
  name: string;
  jobTitle: string;
}

export const dedupeEmployeesByName = <T extends EmployeeLike>(
  list: T[],
): T[] => {
  const seen = new Set<string>();

  return list.filter((emp) => {
    const key = emp.name.trim().toLowerCase();
    if (!key) return true;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};
