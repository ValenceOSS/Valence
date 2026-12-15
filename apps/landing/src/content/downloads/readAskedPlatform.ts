import { AskedPlatformSchema } from '@ValenceLanding/content/downloads/AskedPlatformSchema';
import type { Platform } from '@ValenceLanding/content/downloads/Platform';

/**
 * Which platform an address asks the downloads to open on, from its `for`, or null where it asks
 * for none it knows.
 *
 * @param search - The address's query, such as `?for=mac`.
 * @returns The platform asked for, or null.
 */
const readAskedPlatform = (search: string): Platform | null => {
  const asked = AskedPlatformSchema.safeParse(new URLSearchParams(search).get('for'));

  return asked.success ? asked.data : null;
};

export { readAskedPlatform };
