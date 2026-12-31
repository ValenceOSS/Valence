import { NAME_MAX } from "@ValenceContracts/schemas/ViewerProfile";
import { faceOfAccount } from "@ValenceServer/household/faceOfAccount";
import type { AccountFaces } from "@ValenceServer/household/AccountFaces";
import type { HouseholdService } from "@ValenceServer/household/HouseholdService";
import type { ProfileService } from "@ValenceServer/profiles/ProfileService";

const NO_PROFILES: Pick<ProfileService, "list" | "rename" | "readAvatar" | "savePhoto"> = {
  list: () => Promise.resolve([]),
  rename: () => Promise.resolve(false),
  readAvatar: () => Promise.resolve(null),
  savePhoto: () => Promise.resolve("notYours"),
};

/**
 * The face every account shows everybody else, kept in one place: an account is its owner profile,
 * read from and written to that profile however many watch on it, so the name and picture are set
 * on the owner's own profile page.
 *
 * The account and its profiles stay separate underneath, so that a second profile arriving changes
 * nothing anybody sees.
 *
 * @param needs - Where accounts and profiles are kept.
 * @param needs.households - What each account chose for itself.
 * @param needs.profiles - Each account's profiles, where this server keeps any.
 * @returns The faces.
 */
const createAccountFaces = ({
  households,
  profiles = NO_PROFILES,
}: {
  households: HouseholdService;
  profiles?: Pick<ProfileService, "list" | "rename" | "readAvatar" | "savePhoto"> | undefined;
}): AccountFaces => ({
  read: async (accountId, accountName) => {
    const [stored, everyone] = await Promise.all([
      households.read(accountId),
      profiles.list(accountId),
    ]);

    return faceOfAccount({ name: accountName, stored, profiles: everyone });
  },

  readPicture: async (accountId, isFramed = false) => {
    const [owner] = await profiles.list(accountId);

    return owner !== undefined
      ? profiles.readAvatar(owner.id, isFramed)
      : households.readAvatar(accountId, isFramed);
  },

  change: async (accountId, request) => {
    const everyone = await profiles.list(accountId);
    const [owner] = everyone;

    if (owner === undefined) {
      return (await households.change(accountId, request)) ? "changed" : "gone";
    }

    if (request.name !== undefined && request.name !== null && request.name.length > NAME_MAX) {
      return "tooLong";
    }

    const changed = await profiles.rename(accountId, owner.id, {
      name: request.name ?? owner.name,
      colour: request.colour ?? owner.colour,
      ...(request.avatar === undefined || request.avatar === null
        ? {}
        : { avatar: request.avatar }),
    });

    return changed ? "changed" : "gone";
  },

  savePhoto: async (accountId, photo, frame) => {
    const everyone = await profiles.list(accountId);
    const [owner] = everyone;

    if (owner === undefined) {
      return households.savePhoto(accountId, photo, frame);
    }

    const wrong = await profiles.savePhoto(accountId, owner.id, photo);

    if (wrong === null) {
      await profiles.rename(accountId, owner.id, {
        name: owner.name,
        colour: owner.colour,
        avatar: {
          kind: "photo",
          isVideo: photo.contentType.startsWith("video/"),
          frame: frame ?? null,
          hasFramedPicture: true,
        },
      });
    }

    return wrong;
  },

  forgetOwn: async (accountId) => {
    await households.change(accountId, { name: null, colour: null, avatar: null });
  },
});

export { createAccountFaces };
