/**
 * What a series is known by when telling series apart, so that the same series written with other
 * capitals or spaces round it is one series.
 *
 * @param name - The series' name, or nothing for a book in no series.
 * @returns Its key, or nothing.
 */
const seriesKeyOf = (name: string | null | undefined): string | null => {
  const key = name?.trim().toLowerCase() ?? '';

  return key === '' ? null : key;
};

export { seriesKeyOf };
