import type { StringKey } from "./StringKey";

type CountedKey = StringKey extends infer Key
  ? Key extends `${infer Base}.other`
    ? Base
    : never
  : never;

export type { CountedKey };
