type StoredChoice<T extends string> = {
  key: string;
  values: readonly [T, ...T[]];
  fallback: T;
};

export type { StoredChoice };
