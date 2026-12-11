/**
 * A set with a key taken out where it was in, or put in where it was not.
 *
 * @param before - The set.
 * @param key - The key.
 * @returns The set after.
 */
const toggledIn = (before: ReadonlySet<string>, key: string): ReadonlySet<string> => {
  const after = new Set(before);

  if (after.has(key)) {
    after.delete(key);
  } else {
    after.add(key);
  }

  return after;
};

export { toggledIn };
