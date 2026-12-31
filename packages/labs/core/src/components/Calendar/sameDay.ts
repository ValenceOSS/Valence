/** Whether two dates fall on the same day, by the local clock. */
const sameDay = (a: Date | null | undefined, b: Date | null | undefined) =>
  a !== null &&
  a !== undefined &&
  b !== null &&
  b !== undefined &&
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

export { sameDay };
