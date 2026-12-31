import { NO_TLS } from "@ValenceDatabase/NO_TLS";
import type { DatabaseConnection } from "@ValenceDatabase/DatabaseConnection";

const DEFAULT_CONNECTION: DatabaseConnection = { poolMax: 25, tls: NO_TLS };

export { DEFAULT_CONNECTION };
