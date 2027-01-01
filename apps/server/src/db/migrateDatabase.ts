import { NO_TLS } from "@ValenceDatabase/NO_TLS";
import type { DatabaseTls } from "@ValenceDatabase/DatabaseTls";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { applyMigrations } from "@ValenceServer/db/applyMigrations";
import { createMissedMigrationApplier } from "@ValenceServer/db/createMissedMigrationApplier";
import { readAppliedStamps } from "@ValenceServer/db/readAppliedStamps";
import type { ValenceDatabase } from "@ValenceServer/db/ValenceDatabase";
import { createSnapshotBeforeMigrating } from "@ValenceServer/db/createSnapshotBeforeMigrating";
import { findNewerMigrations } from "@ValenceServer/db/findNewerMigrations";
import { findPendingMigrations } from "@ValenceServer/db/findPendingMigrations";
import { migrateToLatest } from "@ValenceServer/db/migrateToLatest";
import type { MigrationPlan } from "@ValenceServer/db/planMigration";

type MigrateDatabaseOptions = {
  db: ValenceDatabase;
  databaseUrl: string;
  tls?: DatabaseTls;
  migrations: string;
  backups: { folder: string; keep: number; isEnabled: boolean };
  isAllowed: boolean;
  say: (level: "info" | "error", line: string) => void;
};

/**
 * Brings the database up to the migrations this release carries, keeping a way back first, which is
 * what both starting the server and running the migrations by hand do.
 *
 * @param db - The database to bring up to date.
 * @param databaseUrl - Where it is, for the copy taken beforehand.
 * @param tls - How the copy connects to it, as the server's pool does.
 * @param migrations - The directory holding the migrations and their journal.
 * @param backups - Where copies are kept, how many, and whether to take one at all.
 * @param isAllowed - Whether the migrations may be applied.
 * @param say - Where to report what happened.
 * @returns What it decided to do.
 */
const migrateDatabase = ({
  db,
  databaseUrl,
  tls = NO_TLS,
  migrations,
  backups,
  isAllowed,
  say,
}: MigrateDatabaseOptions): Promise<MigrationPlan> => {
  const readJournal = () => readFile(join(migrations, "meta", "_journal.json"), "utf8");
  const readAppliedAt = () => readAppliedStamps(db);

  return migrateToLatest({
    pending: () => findPendingMigrations({ readJournal, readAppliedAt }),
    apply: () => applyMigrations(db, migrations),
    applyMissed: createMissedMigrationApplier(db, migrations),
    newer: () => findNewerMigrations({ readJournal, readAppliedAt }),
    beforeApply: createSnapshotBeforeMigrating({
      databaseUrl,
      tls,
      folder: backups.folder,
      keep: backups.keep,
      isEnabled: backups.isEnabled,
      readAppliedAt,
      say,
    }),
    isAllowed,
    say,
  });
};

export type { MigrateDatabaseOptions };

export { migrateDatabase };
