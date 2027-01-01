import type { createDatabase } from "@ValenceServer/db/createDatabase";

type ValenceDatabase = ReturnType<typeof createDatabase>["db"];

export type { ValenceDatabase };
