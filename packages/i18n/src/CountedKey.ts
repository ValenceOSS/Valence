import type { StringKey } from "@ValenceI18n/StringKey";

type CountedKey = StringKey extends infer Key
  ? Key extends `${infer Base}.other`
    ? Base
    : never
  : never;

export type { CountedKey };
