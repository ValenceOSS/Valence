import { NO_PROFILE_CONTROLS } from "@ValenceContracts/constants/NO_PROFILE_CONTROLS";
import { describe, expect, it, vi } from "vitest";
import { identifyDevice } from "@ValenceCore/functions/identifyDevice";
import type { Library } from "@ValenceContracts/schemas/Library";
import type { ViewerProfile } from "@ValenceContracts/schemas/ViewerProfile";
import { createMemoryLibraryService } from "@ValenceServer/library/createMemoryLibraryService";
import { secretMatches } from "@ValenceServer/locks/secretMatches";
import { createMemoryChosenProfiles } from "@ValenceServer/profiles/createMemoryChosenProfiles";
import { createMemoryProfileService } from "@ValenceServer/profiles/createMemoryProfileService";
import { createMemoryProfileLimits } from "@ValenceServer/profiles/limits/createMemoryProfileLimits";
import type { Acting } from "@ValenceServer/profiles/acting/Acting";
import type { ProfileService } from "@ValenceServer/profiles/ProfileService";
import { createMemoryScreenTimeStore } from "@ValenceServer/screenTime/createMemoryScreenTimeStore";
import { createScreenTimeClock } from "@ValenceServer/screenTime/createScreenTimeClock";
import { hashSecret } from "@ValenceServer/locks/hashSecret";
import { createProfileManagement } from "@ValenceServer/profiles/management/createProfileManagement";
import type { ChoosingDevice } from "@ValenceServer/profiles/management/createProfileManagement";
import type { ProfileManager } from "@ValenceServer/profiles/management/ProfileManager";

const OWN_SCREEN_TIME = {
  weekdayMinutes: 30,
  weekendMinutes: 90,
  bedtime: { from: 19 * 60, until: 7 * 60 },
  counts: "everything",
  whenTimeIsUp: "finish",
} as const;

const ACCOUNT = "account-1";

const ELSEWHERE = "account-2";

const PASSWORD = "a-long-enough-password";

const NOW = Date.parse("2026-10-15T12:00:00.000Z");

const COLOUR = "#3ac47d";

const FILM = { kind: "item", subjectId: "arrival" } as const;

const SHOW = { kind: "series", subjectId: "a-show" } as const;

const GENTLE = {
  id: "gentle",
  name: "Gentle picks",
  description: "Calm things to watch.",
  isAllowed: true,
};

const DEVICE: ChoosingDevice = {
  device: { deviceId: null, identity: identifyDevice({ userAgent: "Valence TV" }) },
  address: "192.0.2.1",
};

const shelf = (id: string, name: string, kind: Library["kind"] = "movies"): Library => ({
  id,
  name,
  kind,
  path: `/media/${id}`,
  itemCount: 0,
  lastScannedAt: null,
  defaultAudioLanguage: null,
  filesAtOnce: null,
  takesRequests: true,
  requestProfileId: null,
  requestPath: null,
  keepsShowsTogether: true,
  higherProfileAsks: "ask",
  coverShape: "square",
});

const LINKED_SERVER = "00000000-0000-4000-8000-00000000c0de";

/**
 * A household of an owner and a child, beside somebody else's account, and everything that manages
 * their profiles.
 *
 * @param options - What profiles service to use instead.
 * @param options.wrap - Changes to make to the profile service before it is used.
 * @returns The management, the services behind it, the profiles, and what it told anybody.
 */
const aHousehold = async (
  options: {
    wrap?: (profiles: ProfileService) => ProfileService;
    shelves?: Library[];
  } = {},
) => {
  const held = createMemoryProfileService();
  const owner = await held.ensureDefault(ACCOUNT, "Dan");
  const kid = await held.create(ACCOUNT, { name: "Kid", colour: COLOUR });
  const theirs = await held.ensureDefault(ELSEWHERE, "Them");
  const profiles = options.wrap?.(held) ?? held;
  const limits = createMemoryProfileLimits({
    items: [{ id: FILM.subjectId, title: "Arrival" }],
    series: [{ id: SHOW.subjectId, title: "A Show" }],
  });
  const chosen = createMemoryChosenProfiles();
  const library = createMemoryLibraryService({
    libraries: options.shelves ?? [
      shelf("films", "Films"),
      shelf("shows", "Shows"),
      shelf("kept", "Kept"),
    ],
    media: [],
    blocked: [{ accountId: ACCOUNT, libraryId: "kept" }],
    ceilings: [{ accountId: ACCOUNT, libraryId: "films", maximumAge: 15, allowsUnrated: false }],
  });
  const clock = { now: NOW };
  const announced: string[] = [];
  const secondProfiles: string[] = [];
  const chosenFor: { acting: Acting; profile: ViewerProfile; device: ChoosingDevice }[] = [];
  const choicesChanged: string[] = [];
  const locked: { accountId: string; profileName: string; failures: number }[] = [];
  const removed: string[] = [];
  const checkPassword = vi
    .fn<(accountId: string, password: string) => Promise<boolean>>()
    .mockImplementation((accountId, password) =>
      Promise.resolve(accountId === ACCOUNT && password === PASSWORD),
    );

  const screenTimeStore = createMemoryScreenTimeStore();
  const local = { minuteOfDay: 16 * 60 };
  const screenTimeClock = createScreenTimeClock({
    store: screenTimeStore,
    entries: () => [],
    activityOn: () => null,
    stop: () => Promise.resolve(),
    clock: () => ({
      day: "2026-10-15",
      weekday: 3,
      minuteOfDay: local.minuteOfDay,
      secondOfMinute: 0,
    }),
    ownerHasPin: () => Promise.resolve(true),
    tell: () => undefined,
    now: () => clock.now,
  });
  const childPlugins = {
    pluginsForChild: vi.fn(() => Promise.resolve([GENTLE])),
    allowForChild: vi.fn((pluginId: string) => Promise.resolve(pluginId === GENTLE.id)),
  };
  const management = createProfileManagement({
    screenTime: { store: screenTimeStore, clock: screenTimeClock },
    profiles,
    limits,
    chosen,
    library,
    checkPassword,
    serverNameOf: (serverId) =>
      Promise.resolve(serverId === LINKED_SERVER ? "Marques’s server" : null),
    announce: (accountId) => {
      announced.push(accountId);

      return Promise.resolve();
    },
    onSecondProfile: (accountId) => {
      secondProfiles.push(accountId);

      return Promise.resolve();
    },
    onChosen: (acting, profile, device) => {
      chosenFor.push({ acting, profile, device });
    },
    onChoiceChanged: (accountId) => {
      choicesChanged.push(accountId);
    },
    onPinLocked: (accountId, profileName, failures) => {
      locked.push({ accountId, profileName, failures });
    },
    plugins: () => childPlugins,
    onRemoved: (profileId) => {
      removed.push(profileId);
    },
    now: () => clock.now,
  });

  const asOwner: ProfileManager = { kind: "owner", accountId: ACCOUNT, profileId: owner.id };
  const asKid: ProfileManager = { kind: "self", accountId: ACCOUNT, profileId: kid.id };
  const asAdministrator: ProfileManager = {
    kind: "administrator",
    accountId: ACCOUNT,
    actorId: "administrator",
  };
  const unchosen: Acting = {
    account: { id: ACCOUNT, name: "Dan", email: "dan@valence.local" },
    sessionId: "session-1",
    isViaKey: false,
    profile: null,
    mustChoose: true,
  };

  return {
    management,
    childPlugins,
    screenTimeStore,
    local,
    profiles: held,
    limits,
    chosen,
    library,
    clock,
    announced,
    secondProfiles,
    chosenFor,
    choicesChanged,
    locked,
    removed,
    checkPassword,
    owner,
    kid,
    theirs,
    asOwner,
    asKid,
    asAdministrator,
    unchosen,
  };
};

const standing = async (household: Awaited<ReturnType<typeof aHousehold>>, profileId: string) =>
  household.profiles.standingOf(profileId);

describe("listing the profiles", () => {
  it("lists the account’s profiles and which one is chosen", async () => {
    const household = await aHousehold();

    const listed = await household.management.list(ACCOUNT, household.kid.id);

    expect(listed.chosenProfileId).toBe(household.kid.id);
    expect(listed.profiles.map((profile) => profile.name)).toEqual(["Dan", "Kid"]);
  });
});

describe("choosing who is watching", () => {
  it("chooses a profile with no PIN, and says so", async () => {
    const household = await aHousehold();

    const answer = await household.management.choose(
      household.unchosen,
      household.kid.id,
      {},
      DEVICE,
    );

    expect(answer).toMatchObject({ kind: "done", body: { id: household.kid.id, name: "Kid" } });
    await expect(household.chosen.chosenFor("session-1")).resolves.toBe(household.kid.id);
    expect(household.chosenFor).toHaveLength(1);
    expect(household.chosenFor[0]?.acting).toBe(household.unchosen);
    expect(household.chosenFor[0]?.profile.id).toBe(household.kid.id);
    expect(household.chosenFor[0]?.device).toBe(DEVICE);
  });

  it("will not let an API key choose, since a key acts for one profile", async () => {
    const household = await aHousehold();

    const answer = await household.management.choose(
      { ...household.unchosen, isViaKey: true },
      household.kid.id,
      {},
      DEVICE,
    );

    expect(answer).toMatchObject({
      kind: "refused",
      status: 403,
      body: { code: "error.profiles.aKeyActsForOneProfile" },
    });
    await expect(household.chosen.chosenFor("session-1")).resolves.toBeNull();
  });

  it("has no profile to choose on another account, or one that is not there", async () => {
    const household = await aHousehold();

    for (const profileId of [household.theirs.id, "3f2504e0-4f89-41d3-9a0c-0305e82c3301"]) {
      expect(
        await household.management.choose(household.unchosen, profileId, {}, DEVICE),
      ).toMatchObject({
        kind: "refused",
        status: 404,
        body: { code: "error.common.noSuchProfileOnThisAccount" },
      });
    }

    expect(household.chosenFor).toEqual([]);
  });

  it("asks for the PIN of a profile that has one, without counting it as wrong", async () => {
    const household = await aHousehold();

    await household.management.setPin(household.asOwner, household.kid.id, "2468");

    const answer = await household.management.choose(
      household.unchosen,
      household.kid.id,
      {},
      DEVICE,
    );

    expect(answer).toMatchObject({
      kind: "refused",
      status: 401,
      body: { code: "error.profiles.enterThePin", needs: "pin" },
    });
    expect((await standing(household, household.kid.id))?.pinFailures).toBe(0);
    await expect(household.chosen.chosenFor("session-1")).resolves.toBeNull();
  });

  it("chooses a profile with its PIN", async () => {
    const household = await aHousehold();

    await household.management.setPin(household.asOwner, household.kid.id, "2468");

    expect(
      await household.management.choose(
        household.unchosen,
        household.kid.id,
        { pin: "2468" },
        DEVICE,
      ),
    ).toMatchObject({ kind: "done" });
    await expect(household.chosen.chosenFor("session-1")).resolves.toBe(household.kid.id);
  });

  it("checks a PIN without choosing the profile, counting a wrong one as ever", async () => {
    const household = await aHousehold();

    await household.management.setPin(household.asOwner, household.kid.id, "2468");

    expect(
      await household.management.choose(
        household.unchosen,
        household.kid.id,
        { pin: "1357", isOnlyChecking: true },
        DEVICE,
      ),
    ).toMatchObject({ kind: "refused", body: { code: "error.profiles.thatPinIsWrong" } });
    expect((await standing(household, household.kid.id))?.pinFailures).toBe(1);
    expect(
      await household.management.choose(
        household.unchosen,
        household.kid.id,
        { pin: "2468", isOnlyChecking: true },
        DEVICE,
      ),
    ).toMatchObject({ kind: "done", body: { id: household.kid.id } });
    await expect(household.chosen.chosenFor("session-1")).resolves.toBeNull();
    expect(household.chosenFor).toHaveLength(0);
  });

  it("keeps no new PIN while only checking the account’s password", async () => {
    const household = await aHousehold();

    await household.management.setPin(household.asOwner, household.kid.id, "2468");

    expect(
      await household.management.choose(
        household.unchosen,
        household.kid.id,
        { password: PASSWORD, newPin: "9753", isOnlyChecking: true },
        DEVICE,
      ),
    ).toMatchObject({ kind: "done" });
    expect(household.checkPassword).toHaveBeenCalledWith(ACCOUNT, PASSWORD);
    expect(
      await secretMatches("2468", (await standing(household, household.kid.id))?.pinHash ?? ""),
    ).toBe(true);
    await expect(household.chosen.chosenFor("session-1")).resolves.toBeNull();
  });

  it("checks the account’s password on its own, before any new PIN is chosen", async () => {
    const household = await aHousehold();

    await household.management.setPin(household.asOwner, household.kid.id, "2468");

    expect(
      await household.management.choose(
        household.unchosen,
        household.kid.id,
        { password: PASSWORD, isOnlyChecking: true },
        DEVICE,
      ),
    ).toMatchObject({ kind: "done" });
    expect(
      await secretMatches("2468", (await standing(household, household.kid.id))?.pinHash ?? ""),
    ).toBe(true);
    await expect(household.chosen.chosenFor("session-1")).resolves.toBeNull();
  });

  it("says at once that a password checked on its own is wrong", async () => {
    const household = await aHousehold();

    await household.management.setPin(household.asOwner, household.kid.id, "2468");

    expect(
      await household.management.choose(
        household.unchosen,
        household.kid.id,
        { password: "not-the-password", isOnlyChecking: true },
        DEVICE,
      ),
    ).toMatchObject({ kind: "refused", body: { code: "common.thatIsNotYourPassword" } });
    expect((await standing(household, household.kid.id))?.pinFailures).toBe(1);
  });

  it("counts a wrong PIN, and asks again", async () => {
    const household = await aHousehold();

    await household.management.setPin(household.asOwner, household.kid.id, "2468");

    const answer = await household.management.choose(
      household.unchosen,
      household.kid.id,
      { pin: "1357" },
      DEVICE,
    );

    expect(answer).toMatchObject({
      kind: "refused",
      status: 401,
      body: { code: "error.profiles.thatPinIsWrong", needs: "pin" },
    });
    expect(await standing(household, household.kid.id)).toMatchObject({
      pinFailures: 1,
      pinLockedUntil: null,
      isScreenTimed: false,
    });
    await expect(household.chosen.chosenFor("session-1")).resolves.toBeNull();
  });

  it("starts counting again once the right PIN is given", async () => {
    const household = await aHousehold();

    await household.management.setPin(household.asOwner, household.kid.id, "2468");
    await household.management.choose(
      household.unchosen,
      household.kid.id,
      { pin: "1357" },
      DEVICE,
    );
    await household.management.choose(
      household.unchosen,
      household.kid.id,
      { pin: "2468" },
      DEVICE,
    );

    expect((await standing(household, household.kid.id))?.pinFailures).toBe(0);
  });

  it("stops tries for a minute after five wrong PINs, and tells the owner", async () => {
    const household = await aHousehold();

    await household.management.setPin(household.asOwner, household.kid.id, "2468");

    const answers = [];

    for (let tries = 0; tries < 5; tries += 1) {
      answers.push(
        await household.management.choose(
          household.unchosen,
          household.kid.id,
          { pin: "0000" },
          DEVICE,
        ),
      );
    }

    expect(answers.map((answer) => (answer.kind === "refused" ? answer.status : 200))).toEqual([
      401, 401, 401, 401, 429,
    ]);
    expect(answers[4]).toMatchObject({
      body: { code: "error.profiles.tooManyWrongPins", values: { minutes: 1 } },
    });
    expect(household.locked).toEqual([{ accountId: ACCOUNT, profileName: "Kid", failures: 5 }]);
    expect((await standing(household, household.kid.id))?.pinLockedUntil?.getTime()).toBe(
      NOW + 60_000,
    );
  });

  it("counts every one of many wrong PINs tried at once, so guessing in parallel still locks", async () => {
    const household = await aHousehold();

    await household.management.setPin(household.asOwner, household.kid.id, "2468");

    const answers = await Promise.all(
      Array.from({ length: 50 }, () =>
        household.management.choose(household.unchosen, household.kid.id, { pin: "0000" }, DEVICE),
      ),
    );
    const statuses = answers.map((answer) => (answer.kind === "refused" ? answer.status : 200));

    expect(statuses.filter((status) => status === 401)).toHaveLength(4);
    expect(statuses.filter((status) => status === 429)).toHaveLength(46);
    expect(household.locked).toEqual([{ accountId: ACCOUNT, profileName: "Kid", failures: 5 }]);
  });

  it("refuses even the right PIN while tries are stopped, saying how long is left", async () => {
    const household = await aHousehold();

    await household.management.setPin(household.asOwner, household.kid.id, "2468");
    await household.profiles.setPinTries(household.kid.id, 10, new Date(NOW + 5 * 60_000));
    household.clock.now = NOW + 61_000;

    const answer = await household.management.choose(
      household.unchosen,
      household.kid.id,
      { pin: "2468" },
      DEVICE,
    );

    expect(answer).toMatchObject({
      kind: "refused",
      status: 429,
      body: { code: "error.profiles.tooManyWrongPins", values: { minutes: 4 } },
    });
    expect((await standing(household, household.kid.id))?.pinFailures).toBe(10);
    await expect(household.chosen.chosenFor("session-1")).resolves.toBeNull();
  });

  it("lets tries go on once the lock has passed", async () => {
    const household = await aHousehold();

    await household.management.setPin(household.asOwner, household.kid.id, "2468");
    await household.profiles.setPinTries(household.kid.id, 5, new Date(NOW));

    expect(
      await household.management.choose(
        household.unchosen,
        household.kid.id,
        { pin: "0000" },
        DEVICE,
      ),
    ).toMatchObject({ kind: "refused", status: 401 });
    expect(
      await household.management.choose(
        household.unchosen,
        household.kid.id,
        { pin: "2468" },
        DEVICE,
      ),
    ).toMatchObject({ kind: "done" });
    expect(await standing(household, household.kid.id)).toMatchObject({
      pinFailures: 0,
      pinLockedUntil: null,
      isScreenTimed: false,
    });
  });

  it("stops tries for longer after each five more wrong PINs", async () => {
    const household = await aHousehold();
    const minutesAfter = async (failuresBefore: number) => {
      await household.profiles.setPinTries(household.kid.id, failuresBefore, null);

      const answer = await household.management.choose(
        household.unchosen,
        household.kid.id,
        { pin: "0000" },
        DEVICE,
      );

      return answer.kind === "refused" ? answer.body.values["minutes"] : null;
    };

    await household.management.setPin(household.asOwner, household.kid.id, "2468");

    expect([
      await minutesAfter(9),
      await minutesAfter(14),
      await minutesAfter(19),
      await minutesAfter(24),
    ]).toEqual([5, 15, 60, 60]);
    expect(household.locked.map((one) => one.failures)).toEqual([10, 15, 20, 25]);
  });

  it("asks no PIN of the owner of an account nobody else shares", async () => {
    const household = await aHousehold();

    await household.profiles.remove(ACCOUNT, household.kid.id);

    expect(
      await household.management.choose(household.unchosen, household.owner.id, {}, DEVICE),
    ).toMatchObject({ kind: "done" });
  });

  it("asks no PIN of a profile that is not the owner", async () => {
    const household = await aHousehold();

    expect(
      await household.management.choose(household.unchosen, household.kid.id, {}, DEVICE),
    ).toMatchObject({ kind: "done" });
  });

  it("lets the account’s password set a new PIN for a profile whose PIN was forgotten", async () => {
    const household = await aHousehold();

    await household.management.setPin(household.asOwner, household.kid.id, "2468");
    await household.profiles.setPinTries(household.kid.id, 3, null);

    const answer = await household.management.choose(
      household.unchosen,
      household.kid.id,
      { password: PASSWORD, newPin: "9753" },
      DEVICE,
    );
    const kept = await standing(household, household.kid.id);

    expect(answer).toMatchObject({ kind: "done" });
    expect(household.checkPassword).toHaveBeenCalledWith(ACCOUNT, PASSWORD);
    expect(await secretMatches("9753", kept?.pinHash ?? "")).toBe(true);
    expect(kept?.pinFailures).toBe(0);
    await expect(household.chosen.chosenFor("session-1")).resolves.toBe(household.kid.id);
  });

  it("asks for a new PIN beside the password", async () => {
    const household = await aHousehold();

    await household.management.setPin(household.asOwner, household.kid.id, "2468");

    const answer = await household.management.choose(
      household.unchosen,
      household.kid.id,
      { password: PASSWORD },
      DEVICE,
    );

    expect(answer).toMatchObject({
      kind: "refused",
      status: 400,
      body: { code: "error.profiles.chooseAFourDigitPin" },
    });
    expect(
      await secretMatches("2468", (await standing(household, household.kid.id))?.pinHash ?? ""),
    ).toBe(true);
  });

  it("counts a wrong password as a wrong try", async () => {
    const household = await aHousehold();

    await household.management.setPin(household.asOwner, household.kid.id, "2468");

    const answer = await household.management.choose(
      household.unchosen,
      household.kid.id,
      { password: "not-the-password", newPin: "9753" },
      DEVICE,
    );

    expect(answer).toMatchObject({
      kind: "refused",
      status: 401,
      body: { code: "common.thatIsNotYourPassword", needs: "pin" },
    });
    expect((await standing(household, household.kid.id))?.pinFailures).toBe(1);
    expect(
      await secretMatches("2468", (await standing(household, household.kid.id))?.pinHash ?? ""),
    ).toBe(true);
  });

  it("will not take the password while tries are stopped", async () => {
    const household = await aHousehold();

    await household.management.setPin(household.asOwner, household.kid.id, "2468");
    await household.profiles.setPinTries(household.kid.id, 5, new Date(NOW + 60_000));

    expect(
      await household.management.choose(
        household.unchosen,
        household.kid.id,
        { password: PASSWORD, newPin: "9753" },
        DEVICE,
      ),
    ).toMatchObject({ kind: "refused", status: 429 });
    expect(household.checkPassword).not.toHaveBeenCalled();
  });

  it("forgets who was chosen, so somebody has to choose again", async () => {
    const household = await aHousehold();

    await household.management.choose(household.unchosen, household.kid.id, {}, DEVICE);
    await household.management.forget(household.unchosen);

    await expect(household.chosen.chosenFor("session-1")).resolves.toBeNull();
  });

  it("tells the account each time who is watching changes, so its other tabs follow", async () => {
    const household = await aHousehold();

    await household.management.choose(household.unchosen, household.kid.id, {}, DEVICE);
    await household.management.forget(household.unchosen);

    expect(household.choicesChanged).toEqual([ACCOUNT, ACCOUNT]);
  });

  it("tells nobody where the choice was refused", async () => {
    const household = await aHousehold();

    const answer = await household.management.choose(
      household.unchosen,
      "00000000-0000-4000-8000-00000000dead",
      {},
      DEVICE,
    );

    expect(answer).toMatchObject({ kind: "refused" });
    expect(household.choicesChanged).toEqual([]);
  });
});

describe("adding a profile", () => {
  it("adds one for the owner, and tells the account", async () => {
    const household = await aHousehold();

    const answer = await household.management.create(household.asOwner, {
      name: "Sam",
      colour: COLOUR,
    });

    expect(answer).toMatchObject({ kind: "done", body: { name: "Sam", isOwner: false } });
    expect(household.announced).toEqual([ACCOUNT]);
    await expect(household.profiles.list(ACCOUNT)).resolves.toHaveLength(3);
    expect(household.secondProfiles).toEqual([]);
  });

  it("says so when an account one person watched on gains a second", async () => {
    const household = await aHousehold();

    await household.management.create(
      { kind: "owner", accountId: ELSEWHERE, profileId: household.theirs.id },
      { name: "Sam", colour: COLOUR },
    );

    expect(household.secondProfiles).toEqual([ELSEWHERE]);
  });

  it("adds one for an administrator", async () => {
    const household = await aHousehold();

    expect(
      await household.management.create(household.asAdministrator, { name: "Sam", colour: COLOUR }),
    ).toMatchObject({ kind: "done" });
  });

  it("will not add one for a profile that is not the owner", async () => {
    const household = await aHousehold();

    expect(
      await household.management.create(household.asKid, { name: "Sam", colour: COLOUR }),
    ).toMatchObject({
      kind: "refused",
      status: 403,
      body: { code: "error.profiles.onlyTheOwnerCanDoThat" },
    });
    await expect(household.profiles.list(ACCOUNT)).resolves.toHaveLength(2);
    expect(household.announced).toEqual([]);
  });

  it("says a profile could not be added where the account cannot hold another", async () => {
    const household = await aHousehold({
      wrap: (profiles) => ({ ...profiles, create: () => Promise.reject(new Error("full")) }),
    });

    expect(
      await household.management.create(household.asOwner, { name: "Sam", colour: COLOUR }),
    ).toMatchObject({
      kind: "refused",
      status: 409,
      body: { code: "server.profile.thatProfileCouldNotBeAdded" },
    });
    expect(household.announced).toEqual([]);
  });
});

describe("changing a profile", () => {
  it("lets a profile change itself", async () => {
    const household = await aHousehold();

    expect(
      await household.management.update(household.asKid, household.kid.id, {
        name: "Big Kid",
        colour: COLOUR,
      }),
    ).toEqual({ kind: "done", body: null });
    expect((await standing(household, household.kid.id))?.name).toBe("Big Kid");
    expect(household.announced).toEqual([ACCOUNT]);
  });

  it("will not let a profile change another", async () => {
    const household = await aHousehold();

    expect(
      await household.management.update(household.asKid, household.owner.id, {
        name: "Mine now",
        colour: COLOUR,
      }),
    ).toMatchObject({ kind: "refused", status: 403 });
    expect((await standing(household, household.owner.id))?.name).toBe("Dan");
  });

  it("lets the owner and an administrator change anybody on the account", async () => {
    const household = await aHousehold();

    for (const manager of [household.asOwner, household.asAdministrator]) {
      expect(
        await household.management.update(manager, household.kid.id, {
          name: manager.kind,
          colour: COLOUR,
        }),
      ).toMatchObject({ kind: "done" });
    }

    expect((await standing(household, household.kid.id))?.name).toBe("administrator");
  });

  it("has nobody to change on another account", async () => {
    const household = await aHousehold();

    expect(
      await household.management.update(household.asOwner, household.theirs.id, {
        name: "Mine now",
        colour: COLOUR,
      }),
    ).toMatchObject({
      kind: "refused",
      status: 404,
      body: { code: "error.common.noSuchProfileOnThisAccount" },
    });
    expect(household.announced).toEqual([]);
  });
});

describe("removing a profile", () => {
  it("removes somebody for the owner, and tells the account", async () => {
    const household = await aHousehold();

    expect(await household.management.remove(household.asOwner, household.kid.id)).toEqual({
      kind: "done",
      body: null,
    });
    await expect(household.profiles.list(ACCOUNT)).resolves.toHaveLength(1);
    expect(household.announced).toEqual([ACCOUNT]);
    expect(household.removed).toEqual([household.kid.id]);
  });

  it("removes somebody for an administrator", async () => {
    const household = await aHousehold();

    expect(
      await household.management.remove(household.asAdministrator, household.kid.id),
    ).toMatchObject({ kind: "done" });
  });

  it("will not let a profile remove anybody, itself included", async () => {
    const household = await aHousehold();

    expect(await household.management.remove(household.asKid, household.kid.id)).toMatchObject({
      kind: "refused",
      status: 403,
      body: { code: "error.profiles.onlyTheOwnerCanDoThat" },
    });
    await expect(household.profiles.list(ACCOUNT)).resolves.toHaveLength(2);
  });

  it("never removes the owner’s profile, whoever asks", async () => {
    const household = await aHousehold();

    for (const manager of [household.asOwner, household.asAdministrator]) {
      expect(await household.management.remove(manager, household.owner.id)).toMatchObject({
        kind: "refused",
        status: 409,
        body: { code: "error.profiles.theOwnerProfileStays" },
      });
    }

    await expect(household.profiles.list(ACCOUNT)).resolves.toHaveLength(2);
  });

  it("has nobody to remove on another account", async () => {
    const household = await aHousehold();

    expect(await household.management.remove(household.asOwner, household.theirs.id)).toMatchObject(
      { kind: "refused", status: 404, body: { code: "error.common.noSuchProfileOnThisAccount" } },
    );
    await expect(household.profiles.list(ELSEWHERE)).resolves.toHaveLength(1);
  });

  it("says so where the profile could not be removed after all", async () => {
    const household = await aHousehold({
      wrap: (profiles) => ({ ...profiles, remove: () => Promise.resolve(false) }),
    });

    expect(await household.management.remove(household.asOwner, household.kid.id)).toMatchObject({
      kind: "refused",
      status: 404,
      body: { code: "error.profile.noSuchProfileOrItIs" },
    });
    expect(household.announced).toEqual([]);
  });
});

describe("setting a PIN", () => {
  it("lets a profile set its own, and keeps only a hash of it", async () => {
    const household = await aHousehold();

    expect(await household.management.setPin(household.asKid, household.kid.id, "2468")).toEqual({
      kind: "done",
      body: null,
    });

    const kept = await standing(household, household.kid.id);

    expect(kept?.pinHash).not.toBe("2468");
    expect(await secretMatches("2468", kept?.pinHash ?? "")).toBe(true);
    expect(household.announced).toEqual([ACCOUNT]);
  });

  it("will not let a profile set another’s", async () => {
    const household = await aHousehold();

    expect(
      await household.management.setPin(household.asKid, household.owner.id, "2468"),
    ).toMatchObject({ kind: "refused", status: 403 });
    expect((await standing(household, household.owner.id))?.pinHash).toBeNull();
  });

  it("lets the owner and an administrator set anybody’s", async () => {
    const household = await aHousehold();

    await household.management.setPin(household.asOwner, household.kid.id, "2468");
    await household.management.setPin(household.asAdministrator, household.owner.id, "1357");

    expect(
      await secretMatches("2468", (await standing(household, household.kid.id))?.pinHash ?? ""),
    ).toBe(true);
    expect(
      await secretMatches("1357", (await standing(household, household.owner.id))?.pinHash ?? ""),
    ).toBe(true);
  });

  it("takes a PIN away", async () => {
    const household = await aHousehold();

    await household.management.setPin(household.asKid, household.kid.id, "2468");
    await household.management.setPin(household.asKid, household.kid.id, null);

    expect((await standing(household, household.kid.id))?.pinHash).toBeNull();
  });

  it("lets the owner of a shared account take their PIN away", async () => {
    const household = await aHousehold();

    await household.management.setPin(household.asOwner, household.owner.id, "2468");

    expect(
      await household.management.setPin(household.asOwner, household.owner.id, null),
    ).toMatchObject({ kind: "done" });
    expect((await standing(household, household.owner.id))?.pinHash).toBeNull();
  });

  it("lets an administrator clear the owner’s PIN, for somebody who forgot it", async () => {
    const household = await aHousehold();

    await household.management.setPin(household.asOwner, household.owner.id, "2468");

    expect(
      await household.management.setPin(household.asAdministrator, household.owner.id, null),
    ).toMatchObject({ kind: "done" });
    expect((await standing(household, household.owner.id))?.pinHash).toBeNull();
  });

  it("lets the owner take away a PIN the account does not need", async () => {
    const household = await aHousehold();

    await household.management.setPin(household.asOwner, household.owner.id, "2468");

    expect(
      await household.management.setPin(household.asOwner, household.owner.id, null),
    ).toMatchObject({ kind: "done" });
  });

  it("lets anybody else’s PIN go", async () => {
    const household = await aHousehold();

    await household.management.setPin(household.asOwner, household.kid.id, "2468");

    expect(
      await household.management.setPin(household.asOwner, household.kid.id, null),
    ).toMatchObject({ kind: "done" });
  });

  it("starts the count of wrong tries again with a new PIN", async () => {
    const household = await aHousehold();

    await household.profiles.setPinTries(household.kid.id, 5, new Date(NOW + 60_000));
    await household.management.setPin(household.asOwner, household.kid.id, "2468");

    expect(await standing(household, household.kid.id)).toMatchObject({
      pinFailures: 0,
      pinLockedUntil: null,
      isScreenTimed: false,
    });
  });

  it("has nobody to set a PIN for on another account", async () => {
    const household = await aHousehold();

    expect(
      await household.management.setPin(household.asOwner, household.theirs.id, "2468"),
    ).toMatchObject({ kind: "refused", status: 404 });
    expect((await standing(household, household.theirs.id))?.pinHash).toBeNull();
  });
});

describe("letting a profile ask for things", () => {
  it("stops a profile asking, for the owner, and lets it again", async () => {
    const household = await aHousehold();

    expect(
      await household.management.setControls(household.asOwner, household.kid.id, {
        mayRequest: false,
      }),
    ).toEqual({ kind: "done", body: null });
    expect((await standing(household, household.kid.id))?.mayRequest).toBe(false);

    await household.management.setControls(household.asAdministrator, household.kid.id, {
      mayRequest: true,
    });

    expect((await standing(household, household.kid.id))?.mayRequest).toBe(true);
    expect(household.announced).toEqual([ACCOUNT, ACCOUNT]);
  });

  it("will not let a profile decide for itself", async () => {
    const household = await aHousehold();

    expect(
      await household.management.setControls(household.asKid, household.kid.id, {
        mayRequest: true,
      }),
    ).toMatchObject({ kind: "refused", status: 403 });
  });

  it("has no limits to put on the owner", async () => {
    const household = await aHousehold();

    expect(
      await household.management.setControls(household.asOwner, household.owner.id, {
        mayRequest: false,
      }),
    ).toMatchObject({
      kind: "refused",
      status: 409,
      body: { code: "error.profiles.theOwnerHasNoLimits" },
    });
    expect((await standing(household, household.owner.id))?.mayRequest).toBe(true);
  });

  it("has nobody to limit on another account", async () => {
    const household = await aHousehold();

    expect(
      await household.management.setControls(household.asOwner, household.theirs.id, {
        mayRequest: false,
      }),
    ).toMatchObject({ kind: "refused", status: 404 });
  });
});

describe("handing the account over", () => {
  it("makes another profile the owner, and the old owner one of the household", async () => {
    const household = await aHousehold();

    expect(await household.management.handOver(household.asOwner, household.kid.id)).toEqual({
      kind: "done",
      body: null,
    });
    expect((await standing(household, household.kid.id))?.isOwner).toBe(true);
    expect((await standing(household, household.owner.id))?.isOwner).toBe(false);
    expect(household.announced).toEqual([ACCOUNT]);
  });

  it("lifts the new owner’s limits, since the owner watches everything the account reaches", async () => {
    const household = await aHousehold();

    await household.limits.refuseLibrary(household.kid.id, "shows");
    await household.limits.setCeiling(household.kid.id, {
      libraryId: "films",
      maximumAge: 12,
      allowsUnrated: true,
    });
    await household.profiles.setControls(household.kid.id, { mayRequest: false });
    await household.management.handOver(household.asOwner, household.kid.id);

    await expect(household.limits.refusedLibraries(household.kid.id)).resolves.toEqual([]);
    await expect(household.limits.ceilingsFor(household.kid.id)).resolves.toEqual([]);
    expect((await standing(household, household.kid.id))?.mayRequest).toBe(true);
  });

  it("hands it over for an administrator", async () => {
    const household = await aHousehold();

    expect(
      await household.management.handOver(household.asAdministrator, household.kid.id),
    ).toMatchObject({ kind: "done" });
  });

  it("will not let a profile take the account for itself", async () => {
    const household = await aHousehold();

    expect(await household.management.handOver(household.asKid, household.kid.id)).toMatchObject({
      kind: "refused",
      status: 403,
    });
    expect((await standing(household, household.kid.id))?.isOwner).toBe(false);
  });

  it("will not hand the account to a profile on another account", async () => {
    const household = await aHousehold();

    expect(
      await household.management.handOver(household.asOwner, household.theirs.id),
    ).toMatchObject({ kind: "refused", status: 404 });
    expect((await standing(household, household.owner.id))?.isOwner).toBe(true);
  });

  it("will not hand the account to a child", async () => {
    const household = await aHousehold();

    await household.profiles.setControls(household.kid.id, { isKids: true });

    expect(await household.management.handOver(household.asOwner, household.kid.id)).toMatchObject({
      kind: "refused",
      status: 409,
      body: { code: "error.profiles.aChildCannotBeTheOwner" },
    });
    expect((await standing(household, household.owner.id))?.isOwner).toBe(true);
  });
});

describe("kids’ profiles", () => {
  const kidsHousehold = async () => {
    const household = await aHousehold({
      shelves: [
        shelf("films", "Films"),
        shelf("cartoons", "Cartoons", "shows"),
        shelf("songs", "Songs", "music"),
        shelf("stories", "Stories", "books"),
        shelf("kept", "Kept"),
      ],
    });

    await household.profiles.setPin(household.owner.id, await hashSecret("2468"));

    return household;
  };

  it("narrows a profile made a kids’ one to what suits a child, leaving screen time off", async () => {
    const household = await kidsHousehold();

    await household.limits.setCeiling(household.kid.id, {
      libraryId: "films",
      maximumAge: 7,
      allowsUnrated: true,
    });

    await expect(
      household.management.setControls(household.asOwner, household.kid.id, { isKids: true }),
    ).resolves.toEqual({ kind: "done", body: null });

    expect(await standing(household, household.kid.id)).toMatchObject({
      isKids: true,
      mayRequest: false,
      hidesExplicitMusic: true,
      mayJoinParties: false,
      mayChangeSettings: false,
    });
    expect(await household.limits.ceilingsFor(household.kid.id)).toEqual(
      expect.arrayContaining([
        { libraryId: "films", maximumAge: 7, allowsUnrated: false },
        { libraryId: "cartoons", maximumAge: 12, allowsUnrated: false },
      ]),
    );
    expect(await household.limits.ceilingsFor(household.kid.id)).toHaveLength(2);
    expect(await household.limits.refusedLibraries(household.kid.id)).toEqual(["stories"]);
    expect(await household.screenTimeStore.rulesOf(household.kid.id)).toBeNull();
  });

  it("keeps what the owner says alongside, and screen time already set", async () => {
    const household = await kidsHousehold();
    const rules = OWN_SCREEN_TIME;

    await household.management.setScreenTime(household.asOwner, household.kid.id, rules);
    await household.management.setControls(household.asOwner, household.kid.id, {
      isKids: true,
      mayRequest: true,
    });

    expect((await standing(household, household.kid.id))?.mayRequest).toBe(true);
    expect((await household.screenTimeStore.rulesOf(household.kid.id))?.rules).toEqual(rules);
  });

  it("lifts every limit it set once it is turned off", async () => {
    const household = await kidsHousehold();

    await household.management.setControls(household.asOwner, household.kid.id, { isKids: true });

    await expect(
      household.management.setControls(household.asOwner, household.kid.id, { isKids: false }),
    ).resolves.toEqual({ kind: "done", body: null });

    expect(await standing(household, household.kid.id)).toMatchObject(NO_PROFILE_CONTROLS);
    expect(await household.limits.ceilingsFor(household.kid.id)).toEqual([]);
    expect(await household.limits.refusedLibraries(household.kid.id)).toEqual([]);
    expect(await household.screenTimeStore.rulesOf(household.kid.id)).toBeNull();
  });

  it("keeps screen time the owner set when kids is turned off", async () => {
    const household = await kidsHousehold();
    const rules = OWN_SCREEN_TIME;

    await household.management.setControls(household.asOwner, household.kid.id, { isKids: true });
    await household.management.setScreenTime(household.asOwner, household.kid.id, rules);
    await household.management.setControls(household.asOwner, household.kid.id, { isKids: false });

    expect((await household.screenTimeStore.rulesOf(household.kid.id))?.rules).toEqual(rules);
  });

  it("allows a kids’ profile films and shows only up to the kids’ highest age", async () => {
    const household = await kidsHousehold();
    const tooOld = {
      kind: "refused",
      status: 409,
      body: { code: "error.profiles.kidsProfilesGoUpToAge", values: { age: 12 } },
    };

    await household.management.setControls(household.asOwner, household.kid.id, { isKids: true });

    await expect(
      household.management.limitLibrary(household.asOwner, household.kid.id, "films", {
        kind: "ceiling",
        maximumAge: 15,
        allowsUnrated: false,
      }),
    ).resolves.toMatchObject(tooOld);
    await expect(
      household.management.limitLibrary(household.asOwner, household.kid.id, "cartoons", {
        kind: "noCeiling",
      }),
    ).resolves.toMatchObject(tooOld);
    await expect(
      household.management.limitLibrary(household.asOwner, household.kid.id, "films", {
        kind: "ceiling",
        maximumAge: 7,
        allowsUnrated: true,
      }),
    ).resolves.toEqual({ kind: "done", body: null });
    await expect(
      household.management.limitLibrary(household.asOwner, household.kid.id, "stories", {
        kind: "allow",
      }),
    ).resolves.toEqual({ kind: "done", body: null });
  });

  it("never makes the owner a kids’ profile, and lets only the owner make one", async () => {
    const household = await kidsHousehold();

    await expect(
      household.management.setControls(household.asOwner, household.owner.id, { isKids: true }),
    ).resolves.toMatchObject({ kind: "refused", status: 409 });
    await expect(
      household.management.setControls(household.asKid, household.kid.id, { isKids: false }),
    ).resolves.toMatchObject({ kind: "refused", status: 403 });
  });

  describe("the profiles without limits beside one", () => {
    const withASibling = async () => {
      const household = await kidsHousehold();
      const sibling = await household.profiles.create(ACCOUNT, { name: "Sib", colour: COLOUR });

      return { household, sibling };
    };

    const needing = async (household: Awaited<ReturnType<typeof kidsHousehold>>) =>
      (await household.management.list(ACCOUNT, null)).profiles
        .filter((profile) => profile.needsAPin === true)
        .map((profile) => profile.name);

    it("need a PIN once another profile has a parental control, and not before", async () => {
      const { household } = await withASibling();

      await expect(needing(household)).resolves.toEqual([]);

      await household.management.setControls(household.asOwner, household.kid.id, {
        isKids: true,
      });

      await expect(needing(household)).resolves.toEqual(["Sib"]);
    });

    it("count any parental control, a single library limit among them", async () => {
      const { household } = await withASibling();

      await household.limits.setCeiling(household.kid.id, {
        libraryId: "films",
        maximumAge: 12,
        allowsUnrated: true,
      });

      await expect(needing(household)).resolves.toEqual(["Sib"]);
    });

    it("count screen time only where its rules limit something", async () => {
      const { household } = await withASibling();
      const none = {
        weekdayMinutes: null,
        weekendMinutes: null,
        bedtime: null,
        counts: "everything",
        whenTimeIsUp: "finish",
      } as const;

      await household.screenTimeStore.setRules(household.kid.id, none);

      await expect(needing(household)).resolves.toEqual([]);

      await household.screenTimeStore.setRules(household.kid.id, { ...none, weekendMinutes: 60 });

      await expect(needing(household)).resolves.toEqual(["Sib"]);
    });

    it("count a profile kept from asking for things", async () => {
      const { household } = await withASibling();

      await household.management.setControls(household.asOwner, household.kid.id, {
        mayRequest: false,
      });

      await expect(needing(household)).resolves.toEqual(["Sib"]);
    });

    it("cannot be chosen until given a PIN with the account’s password", async () => {
      const { household, sibling } = await withASibling();

      await household.management.setControls(household.asOwner, household.kid.id, {
        isKids: true,
      });

      await expect(
        household.management.choose(
          household.unchosen,
          sibling.id,
          { understands: ["pin", "newPin", "newPinWithPassword"] },
          DEVICE,
        ),
      ).resolves.toMatchObject({
        kind: "refused",
        status: 403,
        body: { code: "error.profiles.anotherProfileNeedsAPinHere", needs: "newPinWithPassword" },
      });
      await expect(
        household.management.choose(
          household.unchosen,
          sibling.id,
          { password: PASSWORD, newPin: "1357" },
          DEVICE,
        ),
      ).resolves.toMatchObject({ kind: "done" });
      await expect(needing(household)).resolves.toEqual([]);
    });

    it("ask an app that does not say it understands the password for a PIN instead", async () => {
      const { household, sibling } = await withASibling();

      await household.management.setControls(household.asOwner, household.kid.id, {
        isKids: true,
      });

      await expect(
        household.management.choose(household.unchosen, sibling.id, {}, DEVICE),
      ).resolves.toMatchObject({
        kind: "refused",
        status: 403,
        body: { code: "error.profiles.anotherProfileNeedsAPinHere", needs: "pin" },
      });
    });

    it("can be chosen with the account’s password alone, as a Jellyfin sign-in has checked", async () => {
      const { household, sibling } = await withASibling();

      await household.management.setControls(household.asOwner, household.kid.id, {
        isKids: true,
      });

      await expect(
        household.management.choose(
          household.unchosen,
          sibling.id,
          { password: "not-the-password" },
          DEVICE,
        ),
      ).resolves.toMatchObject({ kind: "refused", status: 401 });
      await expect(
        household.management.choose(household.unchosen, sibling.id, { password: PASSWORD }, DEVICE),
      ).resolves.toMatchObject({ kind: "done" });
      expect((await standing(household, sibling.id))?.pinHash).toBeNull();
      await expect(household.chosen.chosenFor("session-1")).resolves.toBe(sibling.id);
    });

    it("keep their PIN while another profile has a parental control", async () => {
      const household = await kidsHousehold();

      await household.management.setControls(household.asOwner, household.kid.id, {
        isKids: true,
      });

      await expect(
        household.management.setPin(household.asOwner, household.owner.id, null),
      ).resolves.toMatchObject({
        kind: "refused",
        status: 409,
        body: { code: "error.profiles.anotherProfileNeedsThisPin" },
      });

      await household.management.setControls(household.asOwner, household.kid.id, {
        isKids: false,
      });

      await expect(
        household.management.setPin(household.asOwner, household.owner.id, null),
      ).resolves.toEqual({ kind: "done", body: null });
    });

    it("leave a kids’ profile free to go back to asking who is watching", async () => {
      const household = await kidsHousehold();
      const acting: Acting = {
        ...household.unchosen,
        mustChoose: false,
        profile: {
          id: household.kid.id,
          name: "Kid",
          isOwner: false,
          mayRequest: false,
          isKids: true,
        },
      };

      await household.management.setControls(household.asOwner, household.kid.id, {
        isKids: true,
      });
      await household.chosen.choose(acting.sessionId, household.kid.id);
      await household.management.forget(acting);

      await expect(household.chosen.chosenFor(acting.sessionId)).resolves.toBeNull();
    });
  });
});

describe("single titles for one profile", () => {
  it("allows or denies a single title for a profile, newest first", async () => {
    const household = await aHousehold();

    expect(
      await household.management.nameTitle(household.asOwner, household.kid.id, {
        ...FILM,
        effect: "allow",
      }),
    ).toEqual({ kind: "done", body: null });
    expect(
      await household.management.nameTitle(household.asAdministrator, household.kid.id, {
        ...SHOW,
        effect: "deny",
      }),
    ).toEqual({ kind: "done", body: null });
    expect(await household.management.titles(household.asOwner, household.kid.id)).toEqual({
      kind: "done",
      body: {
        exceptions: [
          {
            kind: "series",
            subjectId: "a-show",
            title: "A Show",
            effect: "deny",
            artworkMediaId: null,
          },
          {
            kind: "item",
            subjectId: "arrival",
            title: "Arrival",
            effect: "allow",
            artworkMediaId: "arrival",
          },
        ],
      },
    });
  });

  it("forgets a single title", async () => {
    const household = await aHousehold();

    await household.management.nameTitle(household.asOwner, household.kid.id, {
      ...FILM,
      effect: "deny",
    });

    expect(
      await household.management.forgetTitle(household.asOwner, household.kid.id, FILM),
    ).toEqual({ kind: "done", body: null });
    await expect(household.limits.titleExceptionsFor(household.kid.id)).resolves.toEqual([]);
  });

  it("has no title to name that the library does not hold", async () => {
    const household = await aHousehold();

    expect(
      await household.management.nameTitle(household.asOwner, household.kid.id, {
        kind: "item",
        subjectId: "nowhere",
        effect: "deny",
      }),
    ).toMatchObject({
      kind: "refused",
      status: 404,
      body: { code: "error.libraryAccess.noSuchThingToMakeAn" },
    });
  });

  it("is for the owner, not the profile itself", async () => {
    const household = await aHousehold();

    expect(await household.management.titles(household.asKid, household.kid.id)).toMatchObject({
      kind: "refused",
      status: 403,
    });
    expect(
      await household.management.nameTitle(household.asKid, household.kid.id, {
        ...FILM,
        effect: "allow",
      }),
    ).toMatchObject({ kind: "refused", status: 403 });
    expect(
      await household.management.forgetTitle(household.asKid, household.kid.id, FILM),
    ).toMatchObject({ kind: "refused", status: 403 });
    await expect(household.limits.titleExceptionsFor(household.kid.id)).resolves.toEqual([]);
  });

  it("leaves the owner’s own profile alone", async () => {
    const household = await aHousehold();

    expect(
      await household.management.nameTitle(household.asOwner, household.owner.id, {
        ...FILM,
        effect: "deny",
      }),
    ).toMatchObject({
      kind: "refused",
      status: 409,
      body: { code: "error.profiles.theOwnerHasNoLimits" },
    });
    expect(await household.management.titles(household.asOwner, household.owner.id)).toMatchObject({
      kind: "refused",
      status: 409,
    });
  });

  it("has nobody to name a title for on another account", async () => {
    const household = await aHousehold();

    expect(
      await household.management.nameTitle(household.asOwner, household.theirs.id, {
        ...FILM,
        effect: "deny",
      }),
    ).toMatchObject({ kind: "refused", status: 404 });
    expect(
      await household.management.forgetTitle(household.asOwner, household.theirs.id, FILM),
    ).toMatchObject({ kind: "refused", status: 404 });
  });
});

describe("what a profile may watch", () => {
  it("lists every library the account reaches, with the profile’s limits in each", async () => {
    const household = await aHousehold();

    await household.limits.refuseLibrary(household.kid.id, "shows");
    await household.limits.setCeiling(household.kid.id, {
      libraryId: "films",
      maximumAge: 12,
      allowsUnrated: true,
    });

    expect(await household.management.libraries(household.asOwner, household.kid.id)).toEqual({
      kind: "done",
      body: {
        libraries: [
          {
            id: "films",
            kind: "movies",
            name: "Films",
            mayView: true,
            maximumAge: 12,
            allowsUnrated: true,
            accountMaximumAge: 15,
            itemCount: 0,
            flavour: null,
            from: null,
            linkedServerId: null,
          },
          {
            id: "shows",
            kind: "movies",
            name: "Shows",
            mayView: false,
            maximumAge: null,
            allowsUnrated: false,
            accountMaximumAge: null,
            itemCount: 0,
            flavour: null,
            from: null,
            linkedServerId: null,
          },
        ],
      },
    });
  });

  it("shows an administrator the same", async () => {
    const household = await aHousehold();

    expect(
      await household.management.libraries(household.asAdministrator, household.kid.id),
    ).toMatchObject({ kind: "done" });
  });

  it("is for the owner, not the profile itself", async () => {
    const household = await aHousehold();

    expect(await household.management.libraries(household.asKid, household.kid.id)).toMatchObject({
      kind: "refused",
      status: 403,
    });
  });

  it("has nobody to describe on another account", async () => {
    const household = await aHousehold();

    expect(
      await household.management.libraries(household.asOwner, household.theirs.id),
    ).toMatchObject({ kind: "refused", status: 404 });
  });
});

describe("what a profile may watch, from a linked server", () => {
  it("names the linked server a library comes from, and leaves out a server no longer linked", async () => {
    const household = await aHousehold({
      shelves: [
        shelf("films", "Films"),
        { ...shelf("theirs", "Shows"), linkedServerId: LINKED_SERVER },
        { ...shelf("gone", "Old shows"), linkedServerId: "00000000-0000-4000-8000-0000000dead0" },
      ],
    });

    const answer = await household.management.libraries(household.asOwner, household.kid.id);

    expect(
      answer.kind === "done" ? answer.body.libraries.map(({ name, from }) => [name, from]) : [],
    ).toEqual([
      ["Films", null],
      ["Shows", "Marques’s server"],
    ]);
  });
});

describe("narrowing what a profile may watch", () => {
  it("keeps a profile out of a library, and lets it back", async () => {
    const household = await aHousehold();

    expect(
      await household.management.limitLibrary(household.asOwner, household.kid.id, "films", {
        kind: "refuse",
      }),
    ).toEqual({ kind: "done", body: null });
    await expect(household.limits.refusedLibraries(household.kid.id)).resolves.toEqual(["films"]);

    await household.management.limitLibrary(household.asOwner, household.kid.id, "films", {
      kind: "allow",
    });

    await expect(household.limits.refusedLibraries(household.kid.id)).resolves.toEqual([]);
  });

  it("caps the age of what a profile sees in a library, and lifts it", async () => {
    const household = await aHousehold();

    await household.management.limitLibrary(household.asAdministrator, household.kid.id, "films", {
      kind: "ceiling",
      maximumAge: 12,
      allowsUnrated: false,
    });

    await expect(household.limits.ceilingsFor(household.kid.id)).resolves.toEqual([
      { libraryId: "films", maximumAge: 12, allowsUnrated: false },
    ]);

    await household.management.limitLibrary(household.asOwner, household.kid.id, "films", {
      kind: "noCeiling",
    });

    await expect(household.limits.ceilingsFor(household.kid.id)).resolves.toEqual([]);
  });

  it("will not let a profile narrow or widen itself", async () => {
    const household = await aHousehold();

    await household.limits.refuseLibrary(household.kid.id, "films");

    expect(
      await household.management.limitLibrary(household.asKid, household.kid.id, "films", {
        kind: "allow",
      }),
    ).toMatchObject({ kind: "refused", status: 403 });
    await expect(household.limits.refusedLibraries(household.kid.id)).resolves.toEqual(["films"]);
  });

  it("has no limits to put on the owner", async () => {
    const household = await aHousehold();

    for (const manager of [household.asOwner, household.asAdministrator]) {
      expect(
        await household.management.limitLibrary(manager, household.owner.id, "films", {
          kind: "refuse",
        }),
      ).toMatchObject({
        kind: "refused",
        status: 409,
        body: { code: "error.profiles.theOwnerHasNoLimits" },
      });
    }

    await expect(household.limits.refusedLibraries(household.owner.id)).resolves.toEqual([]);
  });

  it("has no library the account cannot reach, or one that is not there", async () => {
    const household = await aHousehold();

    for (const libraryId of ["kept", "nowhere"]) {
      expect(
        await household.management.limitLibrary(household.asOwner, household.kid.id, libraryId, {
          kind: "refuse",
        }),
      ).toMatchObject({
        kind: "refused",
        status: 404,
        body: { code: "error.common.noSuchLibrary" },
      });
    }

    await expect(household.limits.refusedLibraries(household.kid.id)).resolves.toEqual([]);
  });

  it("has nobody to narrow on another account", async () => {
    const household = await aHousehold();

    expect(
      await household.management.limitLibrary(household.asOwner, household.theirs.id, "films", {
        kind: "refuse",
      }),
    ).toMatchObject({ kind: "refused", status: 404 });
    await expect(household.limits.refusedLibraries(household.theirs.id)).resolves.toEqual([]);
  });
});

describe("screen time", () => {
  const RULES = {
    weekdayMinutes: 60,
    weekendMinutes: 120,
    bedtime: { from: 19 * 60, until: 7 * 60 },
    counts: "everything",
    whenTimeIsUp: "finish",
  } as const;

  const withOwnerPin = async () => {
    const household = await aHousehold();

    await household.profiles.setPin(household.owner.id, await hashSecret("2468"));

    return household;
  };

  it("lets the owner set a child’s rules and read them back with the last week", async () => {
    const household = await withOwnerPin();

    await expect(
      household.management.setScreenTime(household.asOwner, household.kid.id, RULES),
    ).resolves.toEqual({ kind: "done", body: null });

    const read = await household.management.screenTime(household.asOwner, household.kid.id);

    expect(read.kind).toBe("done");
    expect(read.kind === "done" ? read.body : null).toMatchObject({
      rules: RULES,
      ownerHasPin: true,
      today: { state: "counting", allowanceSeconds: 3600 },
    });
    expect(read.kind === "done" ? read.body.days.map((day) => day.day) : []).toEqual([
      "2026-10-09",
      "2026-10-10",
      "2026-10-11",
      "2026-10-12",
      "2026-10-13",
      "2026-10-14",
      "2026-10-15",
    ]);
  });

  it("keeps screen time to the owner, and never on the owner’s own profile", async () => {
    const household = await withOwnerPin();

    await expect(
      household.management.setScreenTime(household.asKid, household.kid.id, RULES),
    ).resolves.toMatchObject({ kind: "refused", status: 403 });
    await expect(
      household.management.setScreenTime(household.asOwner, household.owner.id, RULES),
    ).resolves.toMatchObject({ kind: "refused", status: 409 });
    await expect(
      household.management.screenTime(household.asOwner, household.theirs.id),
    ).resolves.toMatchObject({ kind: "refused", status: 404 });
  });

  it("changes nothing of screen time while the owner’s profile has no PIN, so nobody switches round it", async () => {
    const household = await withOwnerPin();
    const needsAPin = {
      kind: "refused",
      status: 409,
      body: { code: "error.profiles.theOwnerNeedsAPinForScreenTime" },
    };

    await household.management.setScreenTime(household.asOwner, household.kid.id, RULES);
    await household.profiles.setPin(household.owner.id, null);

    await expect(
      household.management.setScreenTime(household.asOwner, household.kid.id, {
        ...RULES,
        weekdayMinutes: 240,
      }),
    ).resolves.toMatchObject(needsAPin);
    await expect(
      household.management.setScreenTime(household.asOwner, household.kid.id, null),
    ).resolves.toMatchObject(needsAPin);
    await expect(
      household.management.giveMoreTime(household.asOwner, household.kid.id, { minutes: 60 }),
    ).resolves.toMatchObject(needsAPin);
    expect((await household.screenTimeStore.rulesOf(household.kid.id))?.rules).toEqual(RULES);
  });

  it("keeps the owner’s PIN, and the screen time it guards, while a profile has screen time", async () => {
    const household = await withOwnerPin();

    await household.management.setScreenTime(household.asOwner, household.kid.id, RULES);

    await expect(
      household.management.setPin(household.asOwner, household.owner.id, null),
    ).resolves.toMatchObject({ kind: "refused", status: 409 });
    expect((await household.screenTimeStore.rulesOf(household.kid.id))?.rules).toEqual(RULES);
  });

  it("keeps screen time when another profile sets its PIN while the owner has none", async () => {
    const household = await withOwnerPin();
    const grown = await household.profiles.create(ACCOUNT, { name: "Grown", colour: COLOUR });

    await household.management.setScreenTime(household.asOwner, household.kid.id, RULES);
    await household.profiles.setPin(household.owner.id, null);

    await expect(
      household.management.setPin(household.asOwner, grown.id, "1357"),
    ).resolves.toMatchObject({ kind: "done" });
    expect((await household.screenTimeStore.rulesOf(household.kid.id))?.rules).toEqual(RULES);
  });

  it("takes screen time off a profile handed the household, and off everyone where it has no PIN", async () => {
    const household = await withOwnerPin();

    await household.management.setScreenTime(household.asOwner, household.kid.id, RULES);
    await household.management.handOver(household.asOwner, household.kid.id);

    expect(await household.screenTimeStore.rulesOf(household.kid.id)).toBeNull();

    const guarded = await withOwnerPin();
    const grown = await guarded.profiles.create(ACCOUNT, { name: "Grown", colour: COLOUR });

    await guarded.profiles.setPin(grown.id, await hashSecret("1357"));
    await guarded.management.setScreenTime(guarded.asOwner, guarded.kid.id, RULES);
    await guarded.management.handOver(guarded.asOwner, grown.id);

    expect((await guarded.screenTimeStore.rulesOf(guarded.kid.id))?.rules).toEqual(RULES);

    const unguarded = await withOwnerPin();
    const pinless = await unguarded.profiles.create(ACCOUNT, { name: "Pinless", colour: COLOUR });

    await unguarded.management.setScreenTime(unguarded.asOwner, unguarded.kid.id, RULES);
    await unguarded.management.handOver(unguarded.asOwner, pinless.id);

    expect(await unguarded.screenTimeStore.rulesOf(unguarded.kid.id)).toBeNull();
  });

  it("adds time the owner gives to today, or puts bedtime off where it is bedtime", async () => {
    const household = await withOwnerPin();

    await household.management.setScreenTime(household.asOwner, household.kid.id, RULES);
    await household.management.giveMoreTime(household.asOwner, household.kid.id, { minutes: 30 });

    expect(
      (await household.screenTimeStore.daysOf(household.kid.id, ["2026-10-15"]))[0],
    ).toMatchObject({ extraSeconds: 1800 });

    household.local.minuteOfDay = 20 * 60;
    await household.management.giveMoreTime(household.asOwner, household.kid.id, { minutes: 15 });

    expect((await household.screenTimeStore.rulesOf(household.kid.id))?.lateUntil).toEqual(
      new Date(NOW + 15 * 60_000),
    );
  });

  it("refuses to give time to a profile with no rules", async () => {
    const household = await withOwnerPin();

    await expect(
      household.management.giveMoreTime(household.asOwner, household.kid.id, { minutes: 15 }),
    ).resolves.toMatchObject({ kind: "refused", status: 409 });
  });

  it("gives a child more time with the owner’s PIN, counting wrong ones against it", async () => {
    const household = await withOwnerPin();
    const acting: Acting = {
      ...household.unchosen,
      mustChoose: false,
      profile: { id: household.kid.id, name: "Kid", isOwner: false, mayRequest: true },
    };

    await household.management.setScreenTime(household.asOwner, household.kid.id, RULES);

    await expect(
      household.management.askForMoreTime(acting, { minutes: 15, pin: "0000" }),
    ).resolves.toMatchObject({ kind: "refused", status: 401 });
    expect((await standing(household, household.owner.id))?.pinFailures).toBe(1);

    await expect(
      household.management.askForMoreTime(acting, { minutes: 15, pin: "2468" }),
    ).resolves.toEqual({ kind: "done", body: null });
    expect(
      (await household.screenTimeStore.daysOf(household.kid.id, ["2026-10-15"]))[0],
    ).toMatchObject({ extraSeconds: 900 });
  });

  it("lets a child back in when time is given at bedtime with the day’s allowance spent", async () => {
    const household = await withOwnerPin();
    const acting: Acting = {
      ...household.unchosen,
      mustChoose: false,
      profile: { id: household.kid.id, name: "Kid", isOwner: false, mayRequest: true },
    };

    await household.management.setScreenTime(household.asOwner, household.kid.id, RULES);
    await household.screenTimeStore.addUse(household.kid.id, "2026-10-15", "video", 3600);
    household.local.minuteOfDay = 20 * 60;

    await expect(
      household.management.askForMoreTime(acting, { minutes: 15, pin: "2468" }),
    ).resolves.toEqual({ kind: "done", body: null });

    const read = await household.management.screenTime(household.asOwner, household.kid.id);

    expect(read.kind === "done" ? read.body.today : null).toMatchObject({
      state: "counting",
      leftSeconds: 900,
    });
  });

  it("puts bedtime off for time given under rules with no allowance, or while it is already put off", async () => {
    const household = await withOwnerPin();

    await household.management.setScreenTime(household.asOwner, household.kid.id, {
      ...RULES,
      weekdayMinutes: null,
      weekendMinutes: null,
    });
    household.local.minuteOfDay = 20 * 60;

    await household.management.giveMoreTime(household.asOwner, household.kid.id, { minutes: 15 });
    await household.management.giveMoreTime(household.asOwner, household.kid.id, { minutes: 15 });

    expect((await household.screenTimeStore.rulesOf(household.kid.id))?.lateUntil).toEqual(
      new Date(NOW + 30 * 60_000),
    );
  });
});

describe("the plugins a child may use", () => {
  it("lets the owner and an administrator turn one off for a child", async () => {
    const household = await aHousehold();

    await household.profiles.setControls(household.kid.id, { isKids: true });

    expect(await household.management.plugins(household.asOwner, household.kid.id)).toEqual({
      kind: "done",
      body: { plugins: [GENTLE] },
    });

    for (const manager of [household.asOwner, household.asAdministrator]) {
      expect(
        await household.management.allowPlugin(manager, household.kid.id, GENTLE.id, false),
      ).toEqual({ kind: "done", body: null });
    }

    expect(household.childPlugins.allowForChild).toHaveBeenCalledWith(
      GENTLE.id,
      household.kid.id,
      false,
    );
  });

  it("refuses a plugin that does not say it is suitable for children", async () => {
    const household = await aHousehold();

    await household.profiles.setControls(household.kid.id, { isKids: true });

    expect(
      await household.management.allowPlugin(household.asOwner, household.kid.id, "silent", true),
    ).toMatchObject({ kind: "refused", status: 404 });
  });

  it("is only for a child’s profile, and never for the child to change", async () => {
    const household = await aHousehold();

    expect(await household.management.plugins(household.asOwner, household.kid.id)).toMatchObject({
      kind: "refused",
      status: 409,
      body: { code: "error.profiles.onlyAChildHasPluginsKeptAway" },
    });

    await household.profiles.setControls(household.kid.id, { isKids: true });

    expect(await household.management.plugins(household.asKid, household.kid.id)).toMatchObject({
      kind: "refused",
      status: 403,
    });
    expect(
      await household.management.allowPlugin(household.asKid, household.kid.id, GENTLE.id, true),
    ).toMatchObject({ kind: "refused", status: 403 });
    expect(household.childPlugins.allowForChild).not.toHaveBeenCalled();
  });
});
