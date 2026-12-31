import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describeOutOfOrderMigrations } from "@ValenceDatabase/drizzle/describeOutOfOrderMigrations";
import { describeSnapshotDrift } from "@ValenceDatabase/drizzle/describeSnapshotDrift";
import { findOutOfOrderMigrations } from "@ValenceDatabase/drizzle/findOutOfOrderMigrations";
import { z } from "zod";

const ROOT = join(import.meta.dirname, "..", "..", "..", "..");

const APPS = [
  { app: "server", dialect: "postgres" },
  { app: "server", dialect: "mysql" },
  { app: "requests", dialect: "postgres" },
  { app: "requests", dialect: "mysql" },
  { app: "metrics", dialect: "postgres" },
] as const;

const NOWHERE: Readonly<Record<string, string>> = {
  postgres: "postgres://nobody:nobody@127.0.0.1:1/nothing",
  mysql: "mysql://nobody:nobody@127.0.0.1:1/nothing",
};

const ALREADY_OUT_OF_ORDER: Readonly<Record<string, readonly string[]>> = {
  "server/postgres": ["0071_grant_requests", "0072_albums_known_by_their_release_group"],
  "server/mysql": [],
  "requests/postgres": [],
  "requests/mysql": [],
  "metrics/postgres": [],
};

const JournalSchema = z.object({
  entries: z.array(z.object({ tag: z.string(), when: z.number() })),
});

const say = (line: string): void => {
  process.stdout.write(`${line}\n`);
};

/**
 * Every migration and snapshot presently on disk, as paths relative to the migrations directory.
 *
 * @param migrations - The migrations directory.
 * @returns The paths, sorted.
 */
const whatIsThere = (migrations: string): string[] =>
  readdirSync(migrations, { recursive: true, withFileTypes: true })
    .filter((one) => one.isFile())
    .map((one) => relative(migrations, join(one.parentPath, one.name)))
    .sort();

/**
 * Asks drizzle-kit to generate, which writes nothing when the newest snapshot already describes the
 * schema.
 *
 * Generating needs no database — it diffs the schema against the snapshot on disk — so the address
 * is deliberately one nothing answers on, rather than letting a developer's own `.env` decide
 * whether this check can run.
 *
 * @param app - The app whose schema to generate from.
 * @param dialect - Which of its databases, naming the drizzle config to generate with.
 * @throws If drizzle-kit could not be run, or failed.
 */
const generate = (app: string, dialect: string): void => {
  const outcome = spawnSync(
    "npx",
    ["drizzle-kit", "generate", "--config", `drizzle.${dialect}.config.ts`],
    {
      cwd: app,
      stdio: "pipe",
      env: { ...process.env, DATABASE_URL: NOWHERE[dialect] },
    },
  );

  if (outcome.error !== undefined) {
    throw new Error("drizzle-kit could not be run, so the snapshot could not be checked.");
  }

  if (outcome.status !== 0) {
    throw new Error(
      `drizzle-kit failed on ${app}/${dialect}, so the snapshot could not be checked:\n${outcome.stderr.toString()}`,
    );
  }
};

/**
 * Checks that the newest snapshot in `drizzle/<dialect>/meta` still describes the schema.
 *
 * Generating on a tree that is in step writes nothing at all, so anything it produces here is a
 * snapshot somebody did not commit — most often because the migration beside it was written by hand.
 * See VAL-193 for what that costs: generation stays silent and starts recreating tables that already
 * exist.
 *
 * Whatever generating wrote is removed again, and the journal put back as it was, so that running
 * this leaves the tree exactly as it found it whether it passes or fails. The server and the requests
 * service each keep their own migrations for each database they run on, so each is checked on its
 * own.
 *
 * @param name - The app to check, by its directory under `apps`.
 * @param dialect - The database whose migrations to check, by its directory under `drizzle`.
 */
const checkDrizzleSnapshot = (name: string, dialect: string): void => {
  const app = join(ROOT, "apps", name);
  const migrations = join(app, "drizzle", dialect);
  const journalPath = join(migrations, "meta", "_journal.json");
  const before = whatIsThere(migrations);
  const journal = readFileSync(journalPath, "utf8");

  generate(app, dialect);

  const produced = whatIsThere(migrations).filter((one) => !before.includes(one));

  for (const one of produced) {
    rmSync(join(migrations, one), { force: true });
  }

  writeFileSync(journalPath, journal);

  const disorder = describeOutOfOrderMigrations(
    name,
    dialect,
    findOutOfOrderMigrations(
      JournalSchema.parse(JSON.parse(journal)).entries,
      ALREADY_OUT_OF_ORDER[`${name}/${dialect}`] ?? [],
    ),
  );

  if (disorder !== null) {
    process.exitCode = 1;
    process.stderr.write(`${disorder}\n`);
  }

  const drift = describeSnapshotDrift(produced);

  if (drift === null) {
    say(`The newest Drizzle snapshot in ${name}/${dialect} still describes the schema.`);

    return;
  }

  process.exitCode = 1;
  process.stderr.write(`${name}/${dialect}: ${drift}\n`);
};

for (const { app, dialect } of APPS) {
  checkDrizzleSnapshot(app, dialect);
}
