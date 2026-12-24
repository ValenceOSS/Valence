import {
  NameStyleSchema,
  ProfileBorderSchema,
  ProfileThemeSchema,
} from '@ValenceContracts/schemas/ProfileLook';
import type { ProfileLook } from '@ValenceContracts/schemas/ProfileLook';

/**
 * Reads the look a profile has kept, forgetting any part of it that can no longer be read rather
 * than the whole look.
 *
 * @param stored - The look as the database holds it.
 * @returns The look, or null when none was kept.
 */
const readStoredLook = (stored: ProfileLook | null): ProfileLook | null => {
  if (stored === null) {
    return null;
  }

  const border = ProfileBorderSchema.safeParse(stored.border);
  const nameStyle = NameStyleSchema.safeParse(stored.nameStyle);
  const theme = ProfileThemeSchema.safeParse(stored.theme);

  return {
    border: border.success ? border.data : null,
    nameStyle: nameStyle.success ? nameStyle.data : null,
    theme: theme.success ? theme.data : null,
  };
};

export { readStoredLook };
