import type { DatabaseTls } from "@ValenceDatabase/DatabaseTls";

type DatabaseConnection = {
  poolMax: number;
  tls: DatabaseTls;
};

export type { DatabaseConnection };
