import { randomUUID } from "node:crypto";
import { processFace } from "@ValenceServer/pictures/processFace";
import { whatIsWrongWithThePicture } from "@ValenceServer/profiles/whatIsWrongWithThePicture";
import { HOUSEHOLD_LIMITS } from "@ValenceServer/household/HouseholdPicture";
import type { Avatar, ProfileColour } from "@ValenceContracts/schemas/ViewerProfile";
import type { HouseholdService } from "@ValenceServer/household/HouseholdService";

type Held = {
  name: string | null;
  colour: ProfileColour | null;
  avatar: Avatar | null;
  updatedAt: string;
  onboardedAt: string | null;
  picture: Uint8Array | null;
  wayInId?: string;
};

type MemoryState = Record<string, Held>;

/**
 * The household store held in memory, for tests that need one without a database.
 *
 * A row exists for every account from the moment it is created, which is what the database does,
 * so this makes one on first sight rather than refusing anything that arrives before a read. A name,
 * a colour and a picture are each held as absent until somebody chooses one — again what the
 * database does, since a test passing against stricter rules would describe a server that does not
 * exist.
 *
 * @param state - What it starts out holding, by account.
 * @returns The store, plus the state so a test can read what it wrote.
 */
const createMemoryHouseholdService = (
  state: MemoryState = {},
): HouseholdService & { state: MemoryState } => {
  const held = (userId: string): Held => {
    const already = state[userId];

    if (already !== undefined) {
      return already;
    }

    const made: Held = {
      name: null,
      colour: null,
      avatar: null,
      updatedAt: new Date().toISOString(),
      onboardedAt: null,
      picture: null,
    };

    state[userId] = made;

    return made;
  };

  return {
    state,

    read: (userId) => {
      const one = held(userId);

      return Promise.resolve({
        name: one.name,
        colour: one.colour,
        avatar: one.avatar,
        updatedAt: one.updatedAt,
      });
    },

    wayInOf: (userId) => {
      const one = held(userId);

      one.wayInId ??= randomUUID();

      return Promise.resolve(one.wayInId);
    },

    accountOfWayIn: (wayInId) =>
      Promise.resolve(
        Object.entries(state).find(([, one]) => one.wayInId === wayInId)?.[0] ?? null,
      ),

    isOnboarded: (userId) => Promise.resolve(held(userId).onboardedAt !== null),

    change: (userId, request) => {
      const one = held(userId);

      if (request.name !== undefined) {
        one.name = request.name;
      }

      if (request.colour !== undefined) {
        one.colour = request.colour;
      }

      if (request.avatar !== undefined && request.avatar?.kind !== "photo") {
        one.avatar = request.avatar?.kind === "drawn" ? request.avatar : null;
        one.picture = null;
      }

      one.updatedAt = new Date().toISOString();

      return Promise.resolve(true);
    },

    finishOnboarding: (userId) => {
      held(userId).onboardedAt = new Date().toISOString();

      return Promise.resolve(true);
    },

    readAvatar: (userId) => {
      const picture = held(userId).picture;

      return Promise.resolve(
        picture === null ? null : { body: picture, contentType: "image/webp" },
      );
    },

    colourEveryPictureFace: () => Promise.resolve(0),

    savePhoto: async (userId, photo, frame) => {
      const wrong = await whatIsWrongWithThePicture(photo, HOUSEHOLD_LIMITS);

      if (wrong !== null) {
        return wrong;
      }

      const processed = await processFace(photo.body).catch(() => null);

      if (processed === null) {
        return "unreadable";
      }

      const one = held(userId);

      one.picture = processed;
      one.avatar = { kind: "photo", isVideo: false, frame: frame ?? null, hasFramedPicture: true };
      one.updatedAt = new Date().toISOString();

      return null;
    },
  };
};

export type { MemoryState };

export { createMemoryHouseholdService };
