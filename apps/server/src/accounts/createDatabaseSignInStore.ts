import { eq, sql } from "drizzle-orm";
import { upsert } from "@ValenceDatabase/upsert";
import { accountActivity } from "@ValenceServer/db/Schema";
import type { AnyValenceDatabase } from "@ValenceServer/db/AnyValenceDatabase";
import type { SignInStore } from "@ValenceServer/accounts/recordSignIn";

/**
 * Records when each account signs in, which is what the admin pages read to show who has been
 * active and what an operator checks before removing an account nobody uses.
 *
 * @param db - The database to read and write.
 * @returns The sign-in store.
 */
const createDatabaseSignInStore = (
  db: AnyValenceDatabase,
): SignInStore & { lastSignInAt: (userId: string) => Promise<Date | null> } => ({
  lastSignInAt: async (userId) => {
    const [found] = await db
      .select({ at: accountActivity.lastSignInAt })
      .from(accountActivity)
      .where(eq(accountActivity.userId, userId))
      .limit(1);

    return found?.at ?? null;
  },

  record: async (userId, at) => {
    await upsert(db, accountActivity, {
      values: [{ userId, lastSignInAt: at, signInCount: 1 }],
      target: accountActivity.userId,
      set: {
        lastSignInAt: at,
        signInCount: sql`${accountActivity.signInCount} + 1`,
      },
    });

    const [saved] = await db
      .select({ count: accountActivity.signInCount })
      .from(accountActivity)
      .where(eq(accountActivity.userId, userId))
      .limit(1);

    return saved?.count ?? 1;
  },
});

export { createDatabaseSignInStore };
