/**
 * Orders two dotted version numbers, such as 1.9.0 and 1.10.0, part by part as numbers.
 *
 * @param one - A version.
 * @param other - Another.
 * @returns Below nought where the first comes before the other, above where after, nought where equal.
 */
const compareVersions = (one: string, other: string): number => {
  const parts = (version: string) => version.split('.').map(Number);
  const left = parts(one);
  const right = parts(other);

  for (let index = 0; index < Math.max(left.length, right.length); index += 1) {
    const difference = (left[index] ?? 0) - (right[index] ?? 0);

    if (difference !== 0) {
      return difference;
    }
  }

  return 0;
};

export { compareVersions };
