import { profileAvatarUrl } from '@ValenceContracts/schemas/ViewerProfile';
import type { Avatar } from '@ValenceContracts/schemas/ViewerProfile';

/**
 * Where a profile's picture is, or nothing where its face is only its initial or it is not one of
 * this server's.
 *
 * @param profile - The profile, where there is one.
 * @returns The picture's address, or null.
 */
const pictureOfProfile = (
  profile:
    | {
        id: string;
        avatar?: Avatar | undefined;
        updatedAt?: string | undefined;
        pictureUrl?: string | undefined;
      }
    | undefined,
): string | null =>
  profile?.updatedAt === undefined ||
  profile.avatar === undefined ||
  profile.avatar.kind === 'initial'
    ? null
    : profileAvatarUrl({
        id: profile.id,
        updatedAt: profile.updatedAt,
        pictureUrl: profile.pictureUrl,
      });

export { pictureOfProfile };
