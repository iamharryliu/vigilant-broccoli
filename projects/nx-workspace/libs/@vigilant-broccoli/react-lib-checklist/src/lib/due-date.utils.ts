// Google Tasks stores `due` as a date-only value at UTC midnight; parsing it as an instant shifts it a day back west of UTC.
export const formatDueDate = (due: string) => {
  const [year, month, day] = due.slice(0, 10).split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString();
};
