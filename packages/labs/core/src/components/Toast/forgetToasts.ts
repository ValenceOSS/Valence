import { live } from "@ValenceLabs/core/components/Toast/live";

/**
 * Forgets the toasts that were up in one place once the toaster drawing them is gone, so a toast sent there again with the same id arrives afresh instead of changing one nobody can see.
 *
 * @param where - The toaster that went.
 */
const forgetToasts = (where: string) => {
  for (const [id, shownIn] of live) {
    if (shownIn === where) {
      live.delete(id);
    }
  }
};

export { forgetToasts };
