/** Whether two dates fall on the same day, by the local clock. */
const sameDay = (a: Date | null | undefined, b: Date | null | undefined) => a != null && b != null && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export { sameDay };
