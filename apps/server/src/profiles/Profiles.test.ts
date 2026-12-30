import { NO_PROFILE_CONTROLS } from "@ValenceContracts/constants/NO_PROFILE_CONTROLS";
import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { z } from "zod";
import { ProfileLookSchema } from "@ValenceContracts/schemas/ProfileLook";
import { createApp } from "@ValenceServer/App";
import { createMemoryAuth } from "@ValenceServer/auth/createMemoryAuth";
import { createMemoryLibraryService } from "@ValenceServer/library/createMemoryLibraryService";
import { createMemoryPlaybackService } from "@ValenceServer/playback/createMemoryPlaybackService";
import { createMemorySegmentService } from "@ValenceServer/segments/createMemorySegmentService";
import { createMemorySubtitleService } from "@ValenceServer/subtitles/createMemorySubtitleService";
import { createMemoryWatchProgressService } from "@ValenceServer/progress/createMemoryWatchProgressService";
import { createMemoryFavouriteService } from "@ValenceServer/favourites/createMemoryFavouriteService";
import { createMemoryRatingService } from "@ValenceServer/ratings/createMemoryRatingService";
import { createMemoryProfileService } from "./createMemoryProfileService";
import { createMemoryHouseholdService } from "@ValenceServer/household/createMemoryHouseholdService";
import { createMemoryPermissionService } from "@ValenceServer/auth/createMemoryPermissionService";
import { makeAdministrator, signUpForTest } from "@ValenceServer/auth/signUpForTest";
import type { ViewerProfile } from "@ValenceContracts/schemas/ViewerProfile";
import type { CreateAppOptions } from "@ValenceServer/api/CreateAppOptions";
import {
  DEFAULT_DISCORD_PRESENCE,
  DiscordPresenceSchema,
} from "@ValenceContracts/schemas/DiscordPresence";
import { PLUS_JAKARTA_SANS_AS_STORED } from "@ValenceContracts/schemas/LetterFont";

const BASE = "http://localhost:8420";

const aPicture = async (width = 8, height = 8): Promise<Uint8Array> =>
  new Uint8Array(
    await sharp({
      create: { width, height, channels: 3, background: { r: 0, g: 0, b: 0 } },
    })
      .png()
      .toBuffer(),
  );

const ShowsWhatIamWatchingSchema = z.object({
  profiles: z.array(z.object({ showsWhatIamWatching: z.boolean() })),
});

const SeasonalRowsListSchema = z.object({
  profiles: z.array(z.object({ showsSeasonalRows: z.boolean() })),
});

const SkipsIntrosListSchema = z.object({
  profiles: z.array(z.object({ skipsIntros: z.boolean() })),
});

const DiscordPresenceListSchema = z.object({
  profiles: z.array(z.object({ discordPresence: DiscordPresenceSchema })),
});

const CREDENTIALS = {
  name: "Marques",
  email: "marques@valence.local",
  password: "a-long-enough-password",
};

const ProfileListSchema = z.object({
  profiles: z.array(z.object({ id: z.string(), name: z.string(), updatedAt: z.string() })),
});

const build = (
  promoteProfile?: (request: {
    profileId: string;
    email: string;
    password: string;
  }) => Promise<
    | { kind: "promoted"; profile: ViewerProfile }
    | { kind: "taken" }
    | { kind: "missing" }
    | { kind: "failed" }
  >,
  listUsers?: CreateAppOptions["listUsers"],
) => {
  const { auth, settings, store } = createMemoryAuth();
  const profiles = createMemoryProfileService();
  const permissions = createMemoryPermissionService();
  const households = createMemoryHouseholdService();

  const app = createApp({
    auth,
    settings,
    permissions,
    ...(promoteProfile === undefined ? {} : { promoteProfile }),
    ...(listUsers === undefined ? {} : { listUsers }),
    countUsers: () => Promise.resolve(1),
    promoteToAdmin: () => Promise.resolve(null),
    library: createMemoryLibraryService(),
    playback: createMemoryPlaybackService(),
    segments: createMemorySegmentService(),
    subtitles: createMemorySubtitleService({}),
    progress: createMemoryWatchProgressService(),
    favourites: createMemoryFavouriteService(),
    ratings: createMemoryRatingService(),
    profiles,
    households,
  });

  return { app, auth, profiles, settings, store, permissions, households };
};

/**
 * Points a held profile at the address its account actually signs in with.
 */
const named = (profiles: ReturnType<typeof build>["profiles"], profileId: string): void => {
  const held = profiles.state.find((candidate) => candidate.profile.id === profileId);

  if (held !== undefined) {
    held.email = CREDENTIALS.email;
  }
};

const read = async (app: ReturnType<typeof build>["app"], cookie: string) =>
  ProfileListSchema.parse(
    await (await app.request(`${BASE}/api/profiles`, { headers: { cookie, origin: BASE } })).json(),
  ).profiles;

describe("profiles over HTTP", () => {
  it("tells somebody who is not signed in nothing about an account", async () => {
    const { app } = build();

    const response = await app.request(`${BASE}/api/profiles`);

    expect(response.status).toBe(401);
  });

  it("makes a profile for an account that has none, since viewing has to hang on something", async () => {
    const { app, auth } = build();
    const cookie = await signUpForTest(app, auth, CREDENTIALS);

    expect(await read(app, cookie)).toHaveLength(1);
  });

  it("adds somebody to the account", async () => {
    const { app, auth } = build();
    const cookie = await signUpForTest(app, auth, CREDENTIALS);

    await read(app, cookie);

    const response = await app.request(`${BASE}/api/profiles`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie, origin: BASE },
      body: JSON.stringify({ name: "Sam", colour: "#3ac47d" }),
    });

    expect(response.status).toBe(201);
    expect(await read(app, cookie)).toHaveLength(2);
  });

  it("refuses a colour that is not six hex digits", async () => {
    const { app, auth } = build();
    const cookie = await signUpForTest(app, auth, CREDENTIALS);

    const response = await app.request(`${BASE}/api/profiles`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie, origin: BASE },
      body: JSON.stringify({ name: "Sam", colour: "red" }),
    });

    expect(response.status).toBe(400);
  });

  it("changes what somebody is called", async () => {
    const { app, auth } = build();
    const cookie = await signUpForTest(app, auth, CREDENTIALS);
    const [profile] = await read(app, cookie);

    const response = await app.request(`${BASE}/api/profiles/${profile?.id ?? ""}`, {
      method: "PATCH",
      headers: { "content-type": "application/json", cookie, origin: BASE },
      body: JSON.stringify({ name: "Sam", colour: "#3ac47d" }),
    });

    expect(response.status).toBe(204);
    expect((await read(app, cookie))[0]?.name).toBe("Sam");
  });

  it("remembers that somebody wants what they are watching shown on Discord", async () => {
    const { app, auth } = build();
    const cookie = await signUpForTest(app, auth, CREDENTIALS);
    const [profile] = await read(app, cookie);

    const response = await app.request(`${BASE}/api/profiles/${profile?.id ?? ""}`, {
      method: "PATCH",
      headers: { "content-type": "application/json", cookie, origin: BASE },
      body: JSON.stringify({
        name: profile?.name ?? "",
        colour: "#3a8ee8",
        showsWhatIamWatching: true,
        prefersBestCopy: false,
      }),
    });

    expect(response.status).toBe(204);

    const listed = ShowsWhatIamWatchingSchema.parse(
      await (
        await app.request(`${BASE}/api/profiles`, { headers: { cookie, origin: BASE } })
      ).json(),
    );

    expect(listed.profiles[0]?.showsWhatIamWatching).toBe(true);
  });

  it("shows the seasonal rows until somebody turns them off, and remembers that", async () => {
    const { app, auth } = build();
    const cookie = await signUpForTest(app, auth, CREDENTIALS);
    const [profile] = await read(app, cookie);
    const listed = async () =>
      SeasonalRowsListSchema.parse(
        await (
          await app.request(`${BASE}/api/profiles`, { headers: { cookie, origin: BASE } })
        ).json(),
      ).profiles[0]?.showsSeasonalRows;

    expect(await listed()).toBe(true);

    const response = await app.request(`${BASE}/api/profiles/${profile?.id ?? ""}`, {
      method: "PATCH",
      headers: { "content-type": "application/json", cookie, origin: BASE },
      body: JSON.stringify({
        name: profile?.name ?? "",
        colour: "#3a8ee8",
        showsSeasonalRows: false,
      }),
    });

    expect(response.status).toBe(204);
    expect(await listed()).toBe(false);
  });

  it("watches intros until somebody chooses to skip them, and remembers that", async () => {
    const { app, auth } = build();
    const cookie = await signUpForTest(app, auth, CREDENTIALS);
    const [profile] = await read(app, cookie);
    const listed = async () =>
      SkipsIntrosListSchema.parse(
        await (
          await app.request(`${BASE}/api/profiles`, { headers: { cookie, origin: BASE } })
        ).json(),
      ).profiles[0]?.skipsIntros;

    expect(await listed()).toBe(false);

    const response = await app.request(`${BASE}/api/profiles/${profile?.id ?? ""}`, {
      method: "PATCH",
      headers: { "content-type": "application/json", cookie, origin: BASE },
      body: JSON.stringify({
        name: profile?.name ?? "",
        colour: "#3a8ee8",
        skipsIntros: true,
      }),
    });

    expect(response.status).toBe(204);
    expect(await listed()).toBe(true);
  });

  it("turns away a choice about intros that is not yes or no", async () => {
    const { app, auth } = build();
    const cookie = await signUpForTest(app, auth, CREDENTIALS);
    const [profile] = await read(app, cookie);

    const response = await app.request(`${BASE}/api/profiles/${profile?.id ?? ""}`, {
      method: "PATCH",
      headers: { "content-type": "application/json", cookie, origin: BASE },
      body: JSON.stringify({ name: profile?.name ?? "", colour: "#3a8ee8", skipsIntros: "yes" }),
    });

    expect(response.status).toBe(400);
  });

  it("remembers how somebody wants to look on Discord", async () => {
    const { app, auth } = build();
    const cookie = await signUpForTest(app, auth, CREDENTIALS);
    const [profile] = await read(app, cookie);
    const chosen = { ...DEFAULT_DISCORD_PRESENCE, statusShows: "title", sharesMusic: false };

    const response = await app.request(`${BASE}/api/profiles/${profile?.id ?? ""}`, {
      method: "PATCH",
      headers: { "content-type": "application/json", cookie, origin: BASE },
      body: JSON.stringify({
        name: profile?.name ?? "",
        colour: "#3a8ee8",
        discordPresence: chosen,
      }),
    });

    expect(response.status).toBe(204);

    const listed = DiscordPresenceListSchema.parse(
      await (
        await app.request(`${BASE}/api/profiles`, { headers: { cookie, origin: BASE } })
      ).json(),
    );

    expect(listed.profiles[0]?.discordPresence).toEqual(chosen);
  });

  it("remembers a border, a name style and a theme, and leaves them alone when not sent", async () => {
    const { app, auth } = build();
    const cookie = await signUpForTest(app, auth, CREDENTIALS);
    const [profile] = await read(app, cookie);
    const look = {
      border: { kind: "glow", colour: "#e86a85", to: "#3a0f14" },
      nameStyle: { font: "manrope", colour: "#ffffff", to: "#e86a85", effect: "shadow" },
      theme: { from: "#3a0f14", to: "#e86a85" },
    };
    const change = async (body: object) =>
      app.request(`${BASE}/api/profiles/${profile?.id ?? ""}`, {
        method: "PATCH",
        headers: { "content-type": "application/json", cookie, origin: BASE },
        body: JSON.stringify({ name: profile?.name ?? "", colour: "#3a8ee8", ...body }),
      });

    expect((await change({ look })).status).toBe(204);
    expect((await change({})).status).toBe(204);

    const listed = z
      .object({ profiles: z.array(z.object({ look: ProfileLookSchema.optional() })) })
      .parse(
        await (
          await app.request(`${BASE}/api/profiles`, { headers: { cookie, origin: BASE } })
        ).json(),
      );

    expect(listed.profiles[0]?.look).toEqual(look);
  });

  it("changes the address of a picture when the picture changes", async () => {
    const { app, auth } = build();
    const cookie = await signUpForTest(app, auth, CREDENTIALS);
    const [before] = await read(app, cookie);

    await app.request(`${BASE}/api/profiles/${before?.id ?? ""}`, {
      method: "PATCH",
      headers: { "content-type": "application/json", cookie, origin: BASE },
      body: JSON.stringify({
        name: "Marques",
        colour: "#3a8ee8",
        avatar: { kind: "drawn", style: "bottts", seed: "abc" },
      }),
    });

    expect((await read(app, cookie))[0]?.updatedAt).not.toBe(before?.updatedAt);
  });

  it("will not change a profile belonging to somebody else", async () => {
    const { app, auth, profiles } = build();
    const cookie = await signUpForTest(app, auth, CREDENTIALS);
    const theirs = await profiles.create("another-account", { name: "Sam", colour: "#3ac47d" });

    const response = await app.request(`${BASE}/api/profiles/${theirs.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json", cookie, origin: BASE },
      body: JSON.stringify({ name: "Mine now", colour: "#3ac47d" }),
    });

    expect(response.status).toBe(404);
  });

  it("removes somebody from the account", async () => {
    const { app, auth } = build();
    const cookie = await signUpForTest(app, auth, CREDENTIALS);

    await read(app, cookie);
    await app.request(`${BASE}/api/profiles`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie, origin: BASE },
      body: JSON.stringify({ name: "Sam", colour: "#3ac47d" }),
    });

    const [, sam] = await read(app, cookie);

    const response = await app.request(`${BASE}/api/profiles/${sam?.id ?? ""}`, {
      method: "DELETE",
      headers: { cookie, origin: BASE },
    });

    expect(response.status).toBe(204);
    expect(await read(app, cookie)).toHaveLength(1);
  });

  it("will not remove the last profile, which would leave nowhere to record viewing", async () => {
    const { app, auth } = build();
    const cookie = await signUpForTest(app, auth, CREDENTIALS);
    const [only] = await read(app, cookie);

    const response = await app.request(`${BASE}/api/profiles/${only?.id ?? ""}`, {
      method: "DELETE",
      headers: { cookie, origin: BASE },
    });

    expect(response.status).not.toBe(204);
    expect(await read(app, cookie)).toHaveLength(1);
  });

  it("says who could sign in, before anybody has", async () => {
    const { app, auth, settings } = build();
    const cookie = await signUpForTest(app, auth, CREDENTIALS);

    await settings.write({ showsProfilesBeforeSignIn: true });
    await read(app, cookie);

    const response = await app.request(`${BASE}/api/profiles/everyone`);
    const body = ProfileListSchema.parse(await response.json());

    expect(response.status).toBe(200);
    expect(body.profiles).toHaveLength(1);
  });

  it("never says before sign-in which profiles are kids’ ones or what they may do", async () => {
    const { app, auth, settings, profiles } = build();
    const cookie = await signUpForTest(app, auth, CREDENTIALS);

    await read(app, cookie);

    const accountId = profiles.state[0]?.userId ?? "";
    const kid = await profiles.create(accountId, { name: "Kid", colour: "#3ac47d" });

    await profiles.setControls(kid.id, { isKids: true, mayRequest: false, mayJoinParties: false });
    await settings.write({ showsProfilesBeforeSignIn: true });

    const said = await (await app.request(`${BASE}/api/profiles/everyone`)).text();

    expect(said).toContain("Kid");
    expect(said).not.toContain('"isKids":true');
    expect(said).not.toContain('"mayRequest":false');
    expect(said).not.toContain('"mayJoinParties":false');
  });

  it("shows an account one person watches on as that person, whatever it chose before", async () => {
    const { app, auth, settings, profiles, households } = build();
    const cookie = await signUpForTest(app, auth, CREDENTIALS);
    const [owner] = await read(app, cookie);
    const accountId = profiles.state[0]?.userId ?? "";

    await households.change(accountId, { name: "The Smiths", colour: "#3ac47d" });
    await settings.write({ showsProfilesBeforeSignIn: true });

    const body = z
      .object({ profiles: z.array(z.object({ name: z.string(), colour: z.string() })) })
      .parse(await (await app.request(`${BASE}/api/profiles/everyone`)).json());

    expect(body.profiles).toHaveLength(1);
    expect(body.profiles[0]?.name).toBe(owner?.name);
    expect(body.profiles[0]?.colour).not.toBe("#3ac47d");
  });

  it("shows an account several watch on as its owner, whatever the account once chose for itself", async () => {
    const { app, auth, settings, profiles, households } = build();
    const cookie = await signUpForTest(app, auth, CREDENTIALS);
    const [owner] = await read(app, cookie);
    const accountId = profiles.state[0]?.userId ?? "";

    await profiles.create(accountId, { name: "Kid", colour: "#e8503a" });
    await households.change(accountId, { name: "The Smiths", colour: "#3ac47d" });
    await settings.write({ showsProfilesBeforeSignIn: true });

    const body = z
      .object({
        profiles: z.array(
          z.object({
            id: z.string(),
            name: z.string(),
            colour: z.string(),
            pictureUrl: z.string(),
          }),
        ),
      })
      .parse(await (await app.request(`${BASE}/api/profiles/everyone`)).json());

    const [shown] = body.profiles;

    expect(body.profiles).toHaveLength(1);
    expect(shown?.id).toBe(owner?.id);
    expect(shown?.name).toBe(owner?.name);
    expect(shown?.colour).toBe(profiles.state[0]?.profile.colour);
    expect(shown?.pictureUrl.startsWith(`/api/profiles/${owner?.id ?? ""}/household?v=`)).toBe(
      true,
    );
  });

  it("serves the owner’s processed picture for an account of several on the way in", async () => {
    const { app, auth, settings, profiles } = build();
    const cookie = await signUpForTest(app, auth, CREDENTIALS);
    const [owner] = await read(app, cookie);
    const accountId = profiles.state[0]?.userId ?? "";

    await profiles.create(accountId, { name: "Kid", colour: "#e8503a" });
    await app.request(`${BASE}/api/account/photo`, {
      method: "PUT",
      headers: { cookie, origin: BASE, "content-type": "image/png" },
      body: await aPicture(),
    });
    await settings.write({ showsProfilesBeforeSignIn: true });

    const response = await app.request(`${BASE}/api/profiles/${owner?.id ?? ""}/household`);

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/webp");
  });

  it("serves no household picture by a face that is not an account’s owner", async () => {
    const { app, auth, settings, profiles, households } = build();
    const cookie = await signUpForTest(app, auth, CREDENTIALS);

    await read(app, cookie);

    const accountId = profiles.state[0]?.userId ?? "";
    const kid = await profiles.create(accountId, { name: "Kid", colour: "#3ac47d" });

    await households.savePhoto(accountId, { body: await aPicture(), contentType: "image/png" });
    await settings.write({ showsProfilesBeforeSignIn: true });

    const response = await app.request(`${BASE}/api/profiles/${kid.id}/household`);

    expect(response.status).toBe(404);
  });

  it("leaves out an account still waiting to be set up", async () => {
    const waiting = { id: "", canSignIn: false };
    const { app, auth, settings, profiles } = build(undefined, () =>
      Promise.resolve(
        profiles.state.map((held) => ({
          id: held.userId,
          name: held.profile.name,
          email: "",
          role: null,
          createdAt: "",
          canSignIn: held.userId !== waiting.id,
        })),
      ),
    );
    const cookie = await signUpForTest(app, auth, CREDENTIALS);

    await settings.write({ showsProfilesBeforeSignIn: true });
    await read(app, cookie);

    const shownBefore = ProfileListSchema.parse(
      await (await app.request(`${BASE}/api/profiles/everyone`)).json(),
    );

    waiting.id = profiles.state[0]?.userId ?? "";

    const shownAfter = ProfileListSchema.parse(
      await (await app.request(`${BASE}/api/profiles/everyone`)).json(),
    );

    expect(shownBefore.profiles).toHaveLength(1);
    expect(shownAfter.profiles).toHaveLength(0);
  });

  it("shows an account with a password but no profile yet, and signs in to it from there", async () => {
    const hidden = { isWaiting: false };
    const held: { store?: ReturnType<typeof build>["store"] } = {};
    const { app, auth, settings, store, households } = build(undefined, () =>
      Promise.resolve(
        (held.store?.user ?? []).map((one) => ({
          id: one.id,
          name: CREDENTIALS.name,
          email: CREDENTIALS.email,
          role: null,
          createdAt: "",
          canSignIn: !hidden.isWaiting,
        })),
      ),
    );

    held.store = store;
    await signUpForTest(app, auth, CREDENTIALS);
    await settings.write({ showsProfilesBeforeSignIn: true });
    await households.savePhoto(store.user[0]?.id ?? "", {
      body: await aPicture(),
      contentType: "image/png",
    });

    const shown = ProfileListSchema.parse(
      await (await app.request(`${BASE}/api/profiles/everyone`)).json(),
    );
    const [face] = shown.profiles;
    const picture = await app.request(`${BASE}/api/profiles/${face?.id ?? ""}/household`);
    const signIn = await app.request(`${BASE}/api/profiles/${face?.id ?? ""}/sign-in`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: BASE },
      body: JSON.stringify({ password: CREDENTIALS.password }),
    });

    hidden.isWaiting = true;

    const whileWaiting = ProfileListSchema.parse(
      await (await app.request(`${BASE}/api/profiles/everyone`)).json(),
    );

    expect(shown.profiles).toHaveLength(1);
    expect(face?.name).toBe(CREDENTIALS.name);
    expect(face?.id).not.toBe(store.user[0]?.id);
    expect(picture.status).toBe(200);
    expect(signIn.status).toBe(200);
    expect(whileWaiting.profiles).toHaveLength(0);
  });

  it("never says an address to somebody who has not signed in", async () => {
    const { app, auth } = build();
    const cookie = await signUpForTest(app, auth, CREDENTIALS);

    await read(app, cookie);

    const body = await (await app.request(`${BASE}/api/profiles/everyone`)).text();

    expect(body).not.toContain("marques@valence.local");
  });

  it("serves a drawn face as a picture", async () => {
    const { app, auth, settings } = build();
    const cookie = await signUpForTest(app, auth, CREDENTIALS);
    const [profile] = await read(app, cookie);

    await settings.write({ showsProfilesBeforeSignIn: true });

    await app.request(`${BASE}/api/profiles/${profile?.id ?? ""}`, {
      method: "PATCH",
      headers: { "content-type": "application/json", cookie, origin: BASE },
      body: JSON.stringify({
        name: "Marques",
        colour: "#3a8ee8",
        avatar: { kind: "drawn", style: "bottts", seed: "abc" },
      }),
    });

    const response = await app.request(`${BASE}/api/profiles/${profile?.id ?? ""}/avatar`);

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("svg");
  });

  it("remembers a versioned picture for a long time, since its address changes with it", async () => {
    const { app, auth, settings } = build();
    const cookie = await signUpForTest(app, auth, CREDENTIALS);
    const [profile] = await read(app, cookie);

    await settings.write({ showsProfilesBeforeSignIn: true });

    await app.request(`${BASE}/api/profiles/${profile?.id ?? ""}`, {
      method: "PATCH",
      headers: { "content-type": "application/json", cookie, origin: BASE },
      body: JSON.stringify({
        name: "Marques",
        colour: "#3a8ee8",
        avatar: { kind: "drawn", style: "bottts", seed: "abc" },
      }),
    });

    const response = await app.request(
      `${BASE}/api/profiles/${profile?.id ?? ""}/avatar?v=anything`,
    );

    expect(response.headers.get("cache-control")).toContain("immutable");
  });

  it("rate limits signing in as a face, as better-auth limits signing in as an address", async () => {
    const { auth, settings } = createMemoryAuth({
      AUTH_RATE_LIMIT_ENABLED: "true",
      AUTH_RATE_LIMIT_MAX: "2",
      AUTH_RATE_LIMIT_WINDOW_SECONDS: "60",
    });

    const profiles = createMemoryProfileService();

    const app = createApp({
      auth,
      settings,
      permissions: createMemoryPermissionService(),
      countUsers: () => Promise.resolve(1),
      promoteToAdmin: () => Promise.resolve(null),
      library: createMemoryLibraryService(),
      playback: createMemoryPlaybackService(),
      segments: createMemorySegmentService(),
      subtitles: createMemorySubtitleService({}),
      progress: createMemoryWatchProgressService(),
      favourites: createMemoryFavouriteService(),
      ratings: createMemoryRatingService(),
      profiles,
    });

    const cookie = await signUpForTest(app, auth, CREDENTIALS);
    const [profile] = await read(app, cookie);

    named(profiles, profile?.id ?? "");

    const guess = async () =>
      app.request(`${BASE}/api/profiles/${profile?.id ?? ""}/sign-in`, {
        method: "POST",
        headers: { "content-type": "application/json", origin: BASE },
        body: JSON.stringify({ password: "not-the-password" }),
      });

    const statuses = [await guess(), await guess(), await guess(), await guess()].map(
      (response) => response.status,
    );

    expect(statuses).toContain(429);
  });

  it("keeps who lives here from somebody who has not signed in, where the faces are shut away", async () => {
    const { app, settings } = build();

    await settings.write({ showsProfilesBeforeSignIn: false });

    const response = await app.request(`${BASE}/api/profiles/everyone`, {
      headers: { origin: BASE },
    });

    expect(response.status).toBe(401);
  });

  it("shows who lives here where the server is set to show them", async () => {
    const { app, settings } = build();

    await settings.write({ showsProfilesBeforeSignIn: true });

    const response = await app.request(`${BASE}/api/profiles/everyone`, {
      headers: { origin: BASE },
    });

    expect(response.status).toBe(200);
  });

  it("signs somebody in by the face they picked", async () => {
    const { app, auth, profiles } = build();
    const cookie = await signUpForTest(app, auth, CREDENTIALS);
    const [profile] = await read(app, cookie);

    named(profiles, profile?.id ?? "");

    const response = await app.request(`${BASE}/api/profiles/${profile?.id ?? ""}/sign-in`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: BASE },
      body: JSON.stringify({ password: CREDENTIALS.password }),
    });

    expect(response.status).toBe(200);
    expect(response.headers.getSetCookie().join(" ")).toContain("session_token");
  });

  it("signs in a face whose account has no email address, by its username", async () => {
    const { app, auth, profiles } = build();
    const cookie = await signUpForTest(app, auth, {
      name: "Demo",
      email: "demo@valence.local",
      password: CREDENTIALS.password,
      username: "demo",
    });
    const [profile] = await read(app, cookie);
    const held = profiles.state.find((candidate) => candidate.profile.id === profile?.id);

    if (held !== undefined) {
      held.email = "vbaeSWZfa2p9FT9eWgMzAsgzTqPHlojI@no-email.invalid";
      held.username = "demo";
    }

    const response = await app.request(`${BASE}/api/profiles/${profile?.id ?? ""}/sign-in`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: BASE },
      body: JSON.stringify({ password: CREDENTIALS.password }),
    });

    expect(response.status).toBe(200);
    expect(response.headers.getSetCookie().join(" ")).toContain("session_token");
  });

  it("hands out a cookie that works, which is the whole point of handing one out", async () => {
    const { app, auth, profiles } = build();
    const cookie = await signUpForTest(app, auth, CREDENTIALS);
    const [profile] = await read(app, cookie);

    named(profiles, profile?.id ?? "");

    const signIn = await app.request(`${BASE}/api/profiles/${profile?.id ?? ""}/sign-in`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: BASE },
      body: JSON.stringify({ password: CREDENTIALS.password }),
    });

    const handed = signIn.headers.getSetCookie()[0]?.split(";")[0] ?? "";

    const asked = await app.request(`${BASE}/api/profiles`, {
      headers: { accept: "application/json", cookie: handed, origin: BASE },
    });

    expect(asked.status).toBe(200);
  });

  it("refuses the wrong password", async () => {
    const { app, auth, profiles } = build();
    const cookie = await signUpForTest(app, auth, CREDENTIALS);
    const [profile] = await read(app, cookie);

    named(profiles, profile?.id ?? "");

    const response = await app.request(`${BASE}/api/profiles/${profile?.id ?? ""}/sign-in`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: BASE },
      body: JSON.stringify({ password: "not the password" }),
    });

    expect(response.status).not.toBe(200);
  });

  it("refuses a face that does not exist", async () => {
    const { app } = build();

    const response = await app.request(
      `${BASE}/api/profiles/00000000-0000-4000-8000-000000000000/sign-in`,
      {
        method: "POST",
        headers: { "content-type": "application/json", origin: BASE },
        body: JSON.stringify({ password: CREDENTIALS.password }),
      },
    );

    expect(response.status).toBe(404);
  });
});

describe("giving a profile an account of its own", () => {
  const PROFILE_ID = "3f2504e0-4f89-41d3-9a0c-0305e82c3301";

  const asAdmin = async (context: ReturnType<typeof build>) => {
    const cookie = await signUpForTest(context.app, context.auth, CREDENTIALS);
    const user = context.store.user[0];

    if (user !== undefined) {
      user.role = "admin";

      await makeAdministrator(context.permissions, user.id);
    }

    return cookie;
  };

  const aSecondProfile = async (context: ReturnType<typeof build>): Promise<string> => {
    await context.profiles.ensureDefault("somebody-else", "Owner");

    return (await context.profiles.create("somebody-else", { name: "Kid", colour: "#3ac47d" })).id;
  };

  const promote = async (context: ReturnType<typeof build>, cookie: string, profileId?: string) =>
    context.app.request(
      `${BASE}/api/admin/profiles/${profileId ?? (await aSecondProfile(context))}/promote`,
      {
        method: "POST",
        headers: { "content-type": "application/json", cookie, origin: BASE },
        body: JSON.stringify({ email: "dan@valence.local", password: "a-long-enough-password" }),
      },
    );

  it("will not move the owner’s profile off its account", async () => {
    const context = build(() => Promise.resolve({ kind: "taken" }));
    const cookie = await asAdmin(context);
    const owner = await context.profiles.ensureDefault("somebody-else", "Owner");

    expect((await promote(context, cookie, owner.id)).status).toBe(403);
  });

  it("hands back the profile once it has an account", async () => {
    const profile: ViewerProfile = {
      id: PROFILE_ID,
      name: "Dan",
      colour: "#e8a33a",
      avatar: { kind: "initial", font: PLUS_JAKARTA_SANS_AS_STORED },
      askStillWatchingAfter: 4,
      showsWhatIamWatching: false,
      discordPresence: DEFAULT_DISCORD_PRESENCE,
      prefersBestCopy: false,
      showsSeasonalRows: true,
      skipsIntros: false,
      showsOnScreen: true,
      language: null,
      isOwner: true,
      hasPin: false,
      ...NO_PROFILE_CONTROLS,
      mayRequest: true,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    };

    const context = build(() => Promise.resolve({ kind: "promoted", profile }));
    const cookie = await asAdmin(context);

    const response = await promote(context, cookie);

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ name: "Dan" });
  });

  it("refuses an address somebody already signs in with", async () => {
    const context = build(() => Promise.resolve({ kind: "taken" }));
    const cookie = await asAdmin(context);

    expect((await promote(context, cookie)).status).toBe(409);
  });

  it("does not blame the address when the account could not be made for another reason", async () => {
    const context = build(() => Promise.resolve({ kind: "failed" }));
    const cookie = await asAdmin(context);
    const response = await promote(context, cookie);

    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("already has an account");
  });

  it("has nothing to promote when the profile has gone", async () => {
    const context = build(() => Promise.resolve({ kind: "missing" }));
    const cookie = await asAdmin(context);

    expect((await promote(context, cookie)).status).toBe(404);
  });

  it("has nothing to promote on a server that cannot make accounts", async () => {
    const context = build();
    const cookie = await asAdmin(context);

    expect((await promote(context, cookie)).status).toBe(404);
  });

  it("is for somebody who administers accounts", async () => {
    const context = build(() => Promise.resolve({ kind: "taken" }));
    const cookie = await signUpForTest(context.app, context.auth, CREDENTIALS);

    expect((await promote(context, cookie)).status).toBe(403);
  });
});

describe("a server built without profiles at all", () => {
  /**
   * The application with no profile service behind it.
   */
  const withoutProfiles = () => {
    const { auth, settings } = createMemoryAuth();

    const app = createApp({
      auth,
      settings,
      countUsers: () => Promise.resolve(1),
      promoteToAdmin: () => Promise.resolve(null),
      library: createMemoryLibraryService(),
      playback: createMemoryPlaybackService(),
      segments: createMemorySegmentService(),
      subtitles: createMemorySubtitleService({}),
      progress: createMemoryWatchProgressService(),
      favourites: createMemoryFavouriteService(),
      ratings: createMemoryRatingService(),
    });

    return { app, auth };
  };

  const PROFILE_ID = "3f2504e0-4f89-41d3-9a0c-0305e82c3301";

  const asks: [string, string, object?][] = [
    ["GET", "/api/profiles"],
    ["POST", "/api/profiles", { name: "Dan", colour: "#e8a33a" }],
    ["PATCH", `/api/profiles/${PROFILE_ID}`, { name: "Dan", colour: "#e8a33a" }],
    ["DELETE", `/api/profiles/${PROFILE_ID}`],
  ];

  for (const [method, path, body] of asks) {
    it(`answers ${method} ${path} as though nobody is signed in`, async () => {
      const { app, auth } = withoutProfiles();
      const cookie = await signUpForTest(app, auth, CREDENTIALS);

      const response = await app.request(`${BASE}${path}`, {
        method,
        headers: {
          cookie,
          origin: BASE,
          ...(body === undefined ? {} : { "content-type": "application/json" }),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });

      expect(response.status).toBe(401);
    });
  }
});

describe("the pictures and the sign-in list", () => {
  const PROFILE_ID = "3f2504e0-4f89-41d3-9a0c-0305e82c3301";

  it("draws a face in a style anybody can ask for", async () => {
    const context = build();

    const response = await context.app.request(`${BASE}/api/profiles/avatars/thumbs?seed=dan`);

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/svg+xml");
  });

  it("draws the same face every time when no seed is named", async () => {
    const context = build();

    const first = await context.app.request(`${BASE}/api/profiles/avatars/thumbs`);
    const second = await context.app.request(`${BASE}/api/profiles/avatars/thumbs`);

    expect(await first.text()).toBe(await second.text());
  });

  it("has no face in a style it does not draw", async () => {
    const context = build();

    const response = await context.app.request(`${BASE}/api/profiles/avatars/oil-painting`);

    expect(response.status).toBe(404);
  });

  it("has no picture for a profile that has never been given one", async () => {
    const context = build();

    await context.settings.write({ showsProfilesBeforeSignIn: true });

    const response = await context.app.request(`${BASE}/api/profiles/${PROFILE_ID}/avatar`);

    expect(response.status).toBe(404);
  });

  it("says who could sign in, which is nobody on a fresh server", async () => {
    const context = build();

    await context.settings.write({ showsProfilesBeforeSignIn: true });

    const response = await context.app.request(`${BASE}/api/profiles/everyone`);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ profiles: [], splashscreen: null, message: null });
  });

  it("will not sign anybody in without a password", async () => {
    const context = build();

    const response = await context.app.request(`${BASE}/api/profiles/${PROFILE_ID}/sign-in`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: BASE },
      body: JSON.stringify({}),
    });

    expect(response.status).toBe(400);
  });

  it("will not sign anybody in from a request carrying nothing at all", async () => {
    const context = build();

    const response = await context.app.request(`${BASE}/api/profiles/${PROFILE_ID}/sign-in`, {
      method: "POST",
      headers: { origin: BASE },
    });

    expect(response.status).toBe(400);
  });

  it("has nobody to sign in for a profile that does not exist", async () => {
    const context = build();

    const response = await context.app.request(`${BASE}/api/profiles/${PROFILE_ID}/sign-in`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: BASE },
      body: JSON.stringify({ password: "a-long-enough-password" }),
    });

    expect(response.status).toBe(404);
  });
});

describe("giving a profile a picture of its own", () => {
  const signedInWithAProfile = async () => {
    const context = build();
    const cookie = await signUpForTest(context.app, context.auth, CREDENTIALS);

    const listed = await context.app.request(`${BASE}/api/profiles`, {
      headers: { cookie, origin: BASE },
    });

    const { profiles } = z
      .object({ profiles: z.array(z.object({ id: z.string() })) })
      .parse(await listed.json());

    return { context, cookie, profileId: profiles[0]?.id ?? "" };
  };

  it("keeps a picture somebody uploaded for their own profile", async () => {
    const { context, cookie, profileId } = await signedInWithAProfile();

    const response = await context.app.request(`${BASE}/api/profiles/${profileId}/photo`, {
      method: "PUT",
      headers: { cookie, origin: BASE, "content-type": "image/png" },
      body: await aPicture(),
    });

    expect(response.status).toBe(204);
  });

  it("serves that picture back", async () => {
    const { context, cookie, profileId } = await signedInWithAProfile();

    await context.app.request(`${BASE}/api/profiles/${profileId}/photo`, {
      method: "PUT",
      headers: { cookie, origin: BASE, "content-type": "image/png" },
      body: await aPicture(),
    });

    const response = await context.app.request(`${BASE}/api/profiles/${profileId}/avatar?v=2`, {
      headers: { cookie, origin: BASE },
    });

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toContain("immutable");
  });

  it("refuses a picture for somebody else’s profile, and says that is why", async () => {
    const { context, cookie } = await signedInWithAProfile();

    const response = await context.app.request(
      `${BASE}/api/profiles/3f2504e0-4f89-41d3-9a0c-0305e82c3301/photo`,
      {
        method: "PUT",
        headers: { cookie, origin: BASE, "content-type": "image/webp" },
        body: new Uint8Array([1, 2, 3]),
      },
    );

    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({ error: "No such profile on this account." });
  });

  it("says a file that is not a picture at all is not one", async () => {
    const { context, cookie, profileId } = await signedInWithAProfile();

    const response = await context.app.request(`${BASE}/api/profiles/${profileId}/photo`, {
      method: "PUT",
      headers: { cookie, origin: BASE, "content-type": "application/pdf" },
      body: await aPicture(),
    });

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      error: "The picture must be a JPEG, PNG, WebP, AVIF or GIF.",
    });
  });

  it("says a clip is not a face, rather than that something went wrong", async () => {
    const { context, cookie, profileId } = await signedInWithAProfile();

    const response = await context.app.request(`${BASE}/api/profiles/${profileId}/photo`, {
      method: "PUT",
      headers: { cookie, origin: BASE, "content-type": "video/mp4" },
      body: await aPicture(),
    });

    expect(response.status).toBe(400);
  });

  it("says how big a picture may be, when one is bigger", async () => {
    const { context, cookie, profileId } = await signedInWithAProfile();

    const response = await context.app.request(`${BASE}/api/profiles/${profileId}/photo`, {
      method: "PUT",
      headers: { cookie, origin: BASE, "content-type": "image/png" },
      body: new Uint8Array(7 * 1024 * 1024),
    });

    expect(response.status).toBe(413);
    expect(await response.json()).toMatchObject({ error: "The picture must be 6 MB or smaller." });
  });

  it("says how much detail a picture may hold, when one holds more", async () => {
    const { context, cookie, profileId } = await signedInWithAProfile();

    const response = await context.app.request(`${BASE}/api/profiles/${profileId}/photo`, {
      method: "PUT",
      headers: { cookie, origin: BASE, "content-type": "image/png" },
      body: await aPicture(5000, 10),
    });

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      error: "The picture must be 4096 × 4096 pixels or smaller.",
    });
  });

  it("says a file only claiming to be a picture could not be read as one", async () => {
    const { context, cookie, profileId } = await signedInWithAProfile();

    const response = await context.app.request(`${BASE}/api/profiles/${profileId}/photo`, {
      method: "PUT",
      headers: { cookie, origin: BASE, "content-type": "image/png" },
      body: new TextEncoder().encode("not a picture"),
    });

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      error: "Couldn’t read the file as a picture.",
    });
  });

  it("turns away nobody trying to upload a picture", async () => {
    const context = build();

    const response = await context.app.request(
      `${BASE}/api/profiles/3f2504e0-4f89-41d3-9a0c-0305e82c3301/photo`,
      { method: "PUT", headers: { origin: BASE, "content-type": "image/webp" } },
    );

    expect(response.status).toBe(401);
  });
});
