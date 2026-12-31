import { refuse } from "@ValenceI18n/refuse";
import type { RequestDevice } from "@ValenceServer/devices/deviceOfRequest";
import { hashSecret } from "@ValenceServer/locks/hashSecret";
import { secretMatches } from "@ValenceServer/locks/secretMatches";
import { asTheServer } from "@ValenceServer/visibility/asTheServer";
import type { ViewerProfile } from "@ValenceContracts/schemas/ViewerProfile";
import type { ProfileControlsChange } from "@ValenceContracts/schemas/ProfileControls";
import { NO_PROFILE_CONTROLS } from "@ValenceContracts/constants/NO_PROFILE_CONTROLS";
import { KIDS_HIGHEST_AGE } from "@ValenceContracts/constants/KIDS_HIGHEST_AGE";
import { AGE_RATED_LIBRARY_KINDS } from "@ValenceContracts/constants/AGE_RATED_LIBRARY_KINDS";
import { KIDS_CONTROLS } from "@ValenceServer/profiles/management/KIDS_CONTROLS";
import type { ProfileLibrary } from "@ValenceContracts/schemas/ProfileLibraries";
import type { ChooseProfile } from "@ValenceContracts/schemas/ProfilePin";
import type {
  MoreTime,
  ProfileScreenTime,
  ScreenTimeRules,
} from "@ValenceContracts/schemas/ScreenTime";
import type { ScreenTimeStore } from "@ValenceServer/screenTime/ScreenTimeStore";
import type { ScreenTimeClock } from "@ValenceServer/screenTime/createScreenTimeClock";
import { daysEndingOn } from "@ValenceServer/screenTime/daysEndingOn";
import { limitsAnything } from "@ValenceServer/screenTime/limitsAnything";
import type {
  AgeExceptionEntry,
  AgeSubject,
  LibraryService,
} from "@ValenceServer/library/LibraryService";
import type { ChosenProfiles } from "@ValenceServer/profiles/ChosenProfiles";
import type { ProfileRequest, ProfileService } from "@ValenceServer/profiles/ProfileService";
import type { ProfileLimits } from "@ValenceServer/profiles/limits/ProfileLimits";
import type { Acting } from "@ValenceServer/profiles/acting/Acting";
import type { PluginService } from "@ValenceServer/plugins/service/createPluginService";
import type { ProfilePlugin } from "@ValenceContracts/schemas/ProfilePlugins";
import { lockAfter } from "@ValenceServer/profiles/management/lockAfter";
import type { ProfileAnswer } from "@ValenceServer/profiles/management/ProfileAnswer";
import type { ProfileManager } from "@ValenceServer/profiles/management/ProfileManager";

type ProfileManagementNeeds = {
  profiles: ProfileService;
  limits: ProfileLimits;
  chosen: ChosenProfiles;
  library: Pick<LibraryService, "list" | "refusedLibraries" | "ceilingsFor">;
  checkPassword: (accountId: string, password: string) => Promise<boolean>;
  announce: (accountId: string) => Promise<void>;
  onSecondProfile?: (accountId: string) => Promise<void>;
  onChosen?: (acting: Acting, profile: ViewerProfile, device: ChoosingDevice) => void;
  onChoiceChanged?: (accountId: string) => void;
  onPinLocked?: (accountId: string, profileName: string, failures: number) => void;
  onRemoved?: (profileId: string) => void;
  serverNameOf?: (serverId: string) => Promise<string | null>;
  screenTime?: ScreenTimeNeeds;
  plugins?: () => ChildPlugins | undefined;
  now?: () => number;
};

type ScreenTimeNeeds = {
  store: ScreenTimeStore;
  clock: Pick<ScreenTimeClock, "standingNow" | "changed" | "today" | "mayStart" | "giveTime">;
};

type ChildPlugins = Pick<PluginService, "pluginsForChild" | "allowForChild">;

type ChoosingDevice = {
  device: RequestDevice;
  address: string | null;
};

type Refusal = Extract<ProfileAnswer<never>, { kind: "refused" }>;

const WEEK = 7;

/**
 * A refusal with its status, said by its handler.
 *
 * @param status - The status to answer with.
 * @param key - Which words.
 * @returns The refusal.
 */
const refused = (
  status: Refusal["status"],
  key: Parameters<typeof refuse>[0],
  values: Parameters<typeof refuse>[1] = {},
  needs?: "pin" | "newPin" | "newPinWithPassword",
): Refusal => ({
  kind: "refused",
  status,
  body: { ...refuse(key, values), ...(needs === undefined ? {} : { needs }) },
});

/**
 * Everything that can be done to the profiles on an account — choosing one, changing, removing and
 * locking them, handing over ownership and narrowing what each may watch — with the rules for who
 * may do which in one place, whether the owner, a profile acting for itself or an administrator is
 * asking.
 *
 * @param needs - The services it reads and writes.
 * @returns The actions.
 */
const createProfileManagement = (needs: ProfileManagementNeeds) => {
  const { profiles, limits, chosen, library } = needs;
  const now = needs.now ?? Date.now;

  /**
   * Finds a profile on an account, or the refusal to answer with where it is not there.
   *
   * @param accountId - Whose account.
   * @param profileId - Which profile.
   * @returns The profile, or the refusal.
   */
  const findOn = async (accountId: string, profileId: string) => {
    const standing = await profiles.standingOf(profileId);

    return standing === null || standing.userId !== accountId
      ? refused(404, "error.common.noSuchProfileOnThisAccount")
      : standing;
  };

  /**
   * Refuses a profile acting on anybody but itself, where only the owner or an administrator may.
   *
   * @param manager - Who is asking.
   * @param profileId - Which profile they are acting on.
   * @returns The refusal, or nothing where they may.
   */
  const onlyItselfOrTheOwner = (manager: ProfileManager, profileId: string): Refusal | null =>
    manager.kind === "self" && manager.profileId !== profileId
      ? refused(403, "error.profiles.onlyTheOwnerCanDoThat")
      : null;

  /**
   * Refuses anybody but the owner or an administrator.
   *
   * @param manager - Who is asking.
   * @returns The refusal, or nothing where they may.
   */
  const onlyTheOwner = (manager: ProfileManager): Refusal | null =>
    manager.kind === "self" ? refused(403, "error.profiles.onlyTheOwnerCanDoThat") : null;

  /**
   * Refuses anybody but the owner or an administrator naming single titles for a profile, and any
   * profile but one of the household's others.
   *
   * @param manager - Who is asking.
   * @param profileId - Which profile.
   * @returns The refusal, or nothing where they may.
   */
  const mayNameTitles = async (
    manager: ProfileManager,
    profileId: string,
  ): Promise<Refusal | null> => {
    const refusal = onlyTheOwner(manager);

    if (refusal !== null) {
      return refusal;
    }

    const standing = await findOn(manager.accountId, profileId);

    if ("kind" in standing) {
      return standing;
    }

    return standing.isOwner ? refused(409, "error.profiles.theOwnerHasNoLimits") : null;
  };

  /**
   * Finds a child's profile for the owner or an administrator to choose plugins for, or the refusal
   * to answer with: nobody else may, and only a child has plugins kept from it.
   *
   * @param manager - Who is asking.
   * @param profileId - Which profile.
   * @returns The child's profile, or the refusal.
   */
  const childOf = async (manager: ProfileManager, profileId: string) => {
    const refusal = onlyTheOwner(manager);

    if (refusal !== null) {
      return refusal;
    }

    const standing = await findOn(manager.accountId, profileId);

    return "kind" in standing || standing.isKids
      ? standing
      : refused(409, "error.profiles.onlyAChildHasPluginsKeptAway");
  };

  /**
   * Refuses somebody who tried too many wrong PINs, saying how long until they may try again.
   *
   * @param until - When tries may start again.
   * @returns The refusal.
   */
  const tooManyTries = (until: Date): Refusal =>
    refused(429, "error.profiles.tooManyWrongPins", {
      minutes: Math.ceil((until.getTime() - now()) / 60_000),
    });

  /**
   * Counts a try at a profile's PIN or the account's password before checking it, so tries made at
   * once still each count, and stops tries for a while after every five wrong ones.
   *
   * @param standing - The profile, as it stands.
   * @param standing.id - Which profile.
   * @param standing.userId - Whose account it is on.
   * @param standing.name - What it is called.
   * @param isRight - Whether what was given is right.
   * @param wrongly - What to say where it is wrong and tries may go on.
   * @returns The refusal to answer with, or nothing where it was right.
   */
  const tryOnce = async (
    standing: { id: string; userId: string; name: string },
    isRight: () => boolean | Promise<boolean>,
    wrongly: "error.profiles.thatPinIsWrong" | "common.thatIsNotYourPassword",
  ): Promise<Refusal | null> => {
    const counted = await profiles.claimAPinTry(standing.id, new Date(now()), (failures) =>
      lockAfter(failures, now()),
    );

    if (counted === null) {
      return refused(404, "error.common.noSuchProfileOnThisAccount");
    }

    if (counted.kind === "locked") {
      return tooManyTries(counted.until);
    }

    if (await isRight()) {
      await profiles.setPinTries(standing.id, 0, null);

      return null;
    }

    if (counted.lockedUntil === null) {
      return refused(401, wrongly, {}, "pin");
    }

    needs.onPinLocked?.(standing.userId, standing.name, counted.failures);

    return tooManyTries(counted.lockedUntil);
  };

  const listFor = async (accountId: string): Promise<ViewerProfile[]> => {
    const listed = await profiles.list(accountId);
    const limited = await limitedAmong(listed);

    return listed.map((profile) => ({
      ...profile,
      needsAPin: limited.size > 0 && !profile.hasPin && !limited.has(profile.id),
    }));
  };

  /**
   * Whether a profile has a parental control of any kind: a control the owner turned on, a library
   * hidden or held to an age, a title blocked or allowed, or screen time.
   *
   * @param profile - The profile, as listed.
   * @returns Whether anything limits it.
   */
  const isLimited = async (profile: ViewerProfile): Promise<boolean> => {
    if (profile.isOwner) {
      return false;
    }

    if (
      profile.isKids ||
      !profile.mayRequest ||
      profile.hidesExplicitMusic ||
      !profile.mayJoinParties ||
      !profile.mayChangeSettings
    ) {
      return true;
    }

    const [refusedLibraries, ceilings, titles, timed] = await Promise.all([
      limits.refusedLibraries(profile.id),
      limits.ceilingsFor(profile.id),
      limits.titleExceptionsFor(profile.id),
      needs.screenTime?.store.rulesOf(profile.id) ?? null,
    ]);

    return (
      refusedLibraries.length > 0 ||
      ceilings.length > 0 ||
      titles.length > 0 ||
      (timed !== null && limitsAnything(timed.rules))
    );
  };

  /**
   * Which of the profiles listed have a parental control: while any does, every profile without
   * one needs a PIN, so a child cannot step around the limits by choosing it.
   *
   * @param listed - The profiles on one account.
   * @returns The ids of those with a parental control.
   */
  const limitedAmong = async (listed: readonly ViewerProfile[]): Promise<Set<string>> => {
    const found = await Promise.all(
      listed.map(async (one) => [one.id, await isLimited(one)] as const),
    );

    return new Set(found.filter(([, limited]) => limited).map(([id]) => id));
  };

  /**
   * The owner's profile on an account, as it stands, or nothing on an account without one.
   *
   * @param accountId - Whose account.
   * @returns The owner's profile.
   */
  const ownerOf = async (accountId: string) => {
    const owner = (await profiles.list(accountId)).find((one) => one.isOwner);

    return owner === undefined ? null : profiles.standingOf(owner.id);
  };

  /**
   * Whether an account's owner has no PIN, in which case nobody may change screen time on it: a
   * child could choose the owner's profile and lift their own limits.
   *
   * @param accountId - Whose account.
   * @returns Whether the owner has no PIN.
   */
  const ownerHasNoPin = async (accountId: string): Promise<boolean> =>
    ((await ownerOf(accountId))?.pinHash ?? null) === null;

  /**
   * Narrows a profile that has just become a kids' one to what suits a child: films and shows up
   * to the kids' highest age with nothing unrated, no book or audiobook library until the owner
   * allows one; screen time stays as the owner sets it.
   *
   * @param accountId - Whose account.
   * @param profileId - The kids' profile.
   */
  const keepToKids = async (accountId: string, profileId: string): Promise<void> => {
    const [shelves, accountRefused, ceilings] = await Promise.all([
      library.list(asTheServer),
      library.refusedLibraries(accountId),
      limits.ceilingsFor(profileId),
    ]);
    const reachable = shelves.filter((shelf) => !accountRefused.includes(shelf.id));

    await Promise.all(
      reachable.map(async (shelf) => {
        if (shelf.kind === "books" || shelf.kind === "audiobooks") {
          await limits.refuseLibrary(profileId, shelf.id);

          return;
        }

        if (!AGE_RATED_LIBRARY_KINDS.includes(shelf.kind)) {
          return;
        }

        const held = ceilings.find((one) => one.libraryId === shelf.id)?.maximumAge;

        await limits.setCeiling(profileId, {
          libraryId: shelf.id,
          maximumAge: Math.min(held ?? KIDS_HIGHEST_AGE, KIDS_HIGHEST_AGE),
          allowsUnrated: false,
        });
      }),
    );
  };

  /**
   * Lifts what a kids' profile was held to once it stops being one: every library open again with
   * no age limit and every control back to what any profile has; screen time the owner chose stays.
   *
   * @param profileId - The profile that was a kids' one.
   */
  const liftKids = async (profileId: string): Promise<void> => {
    const [refusedLibraries, ceilings] = await Promise.all([
      limits.refusedLibraries(profileId),
      limits.ceilingsFor(profileId),
    ]);

    await Promise.all([
      ...refusedLibraries.map((libraryId) => limits.allowLibrary(profileId, libraryId)),
      ...ceilings.map((ceiling) => limits.clearCeiling(profileId, ceiling.libraryId)),
    ]);
  };

  /**
   * Takes screen time off where nothing guards it any longer: off the owner, who has no limits,
   * and off every profile on the account once the owner has no PIN.
   *
   * @param accountId - Whose account.
   */
  const keepScreenTimeBehindAPin = async (accountId: string): Promise<void> => {
    const { screenTime } = needs;

    if (screenTime === undefined) {
      return;
    }

    const everyone = await profiles.list(accountId);
    const isUnguarded = await ownerHasNoPin(accountId);
    const freed = everyone.filter((one) => isUnguarded || one.isOwner);
    const ruled = await screenTime.store.ruled();

    await Promise.all(
      freed
        .filter((one) => ruled.has(one.id))
        .map(async (one) => {
          await screenTime.store.setRules(one.id, null);
          await screenTime.clock.changed(one.id);
        }),
    );
  };

  /**
   * Gives a profile with screen-time rules more time today: within bedtime's hours, as long again
   * before bedtime comes back, with its allowance topped up to last as long; otherwise added to its
   * allowance, or put on the coming bedtime where the day has no allowance.
   *
   * @param profileId - Which profile.
   * @param minutes - How many minutes more.
   * @returns Done, or why not where the profile has no rules to give time against.
   */
  const addTime = async (profileId: string, minutes: number): Promise<ProfileAnswer<null>> => {
    const given = await needs.screenTime?.clock.giveTime(profileId, minutes * 60);

    return given === null || given === undefined
      ? refused(409, "error.profiles.thisProfileHasNoScreenTime")
      : { kind: "done", body: null };
  };

  return {
    list: async (accountId: string, chosenProfileId: string | null) => ({
      profiles: await listFor(accountId),
      chosenProfileId,
    }),

    choose: async (
      acting: Acting,
      profileId: string,
      asked: ChooseProfile & { password?: string | undefined },
      device: ChoosingDevice,
    ): Promise<ProfileAnswer<ViewerProfile>> => {
      if (acting.isViaKey) {
        return refused(403, "error.profiles.aKeyActsForOneProfile");
      }

      const standing = await findOn(acting.account.id, profileId);

      if ("kind" in standing) {
        return standing;
      }

      const target = (await listFor(acting.account.id)).find((one) => one.id === profileId);

      if (target?.needsAPin === true && asked.password === undefined) {
        return refused(
          403,
          "error.profiles.anotherProfileNeedsAPinHere",
          {},
          asked.understands?.includes("newPinWithPassword") === true ? "newPinWithPassword" : "pin",
        );
      }

      if (asked.password !== undefined) {
        const { password, newPin } = asked;

        if (newPin === undefined && standing.pinHash !== null && asked.isOnlyChecking !== true) {
          return refused(400, "error.profiles.chooseAFourDigitPin");
        }

        const refusal = await tryOnce(
          standing,
          () => needs.checkPassword(acting.account.id, password),
          "common.thatIsNotYourPassword",
        );

        if (refusal !== null) {
          return refusal;
        }

        if (newPin !== undefined && asked.isOnlyChecking !== true) {
          await profiles.setPin(profileId, await hashSecret(newPin));
        }
      } else if (standing.pinHash !== null) {
        const { pin } = asked;
        const { pinHash } = standing;

        if (pin === undefined) {
          return refused(401, "error.profiles.enterThePin", {}, "pin");
        }

        const refusal = await tryOnce(
          standing,
          () => secretMatches(pin, pinHash),
          "error.profiles.thatPinIsWrong",
        );

        if (refusal !== null) {
          return refusal;
        }
      }

      if (asked.isOnlyChecking === true) {
        return target === undefined
          ? refused(404, "error.common.noSuchProfileOnThisAccount")
          : { kind: "done", body: target };
      }

      await chosen.choose(acting.sessionId, profileId);

      const profile = (await listFor(acting.account.id)).find((one) => one.id === profileId);

      if (profile === undefined) {
        return refused(404, "error.common.noSuchProfileOnThisAccount");
      }

      needs.onChosen?.(acting, profile, device);
      needs.onChoiceChanged?.(acting.account.id);

      return { kind: "done", body: profile };
    },

    forget: async (acting: Acting): Promise<void> => {
      await chosen.forget(acting.sessionId);
      needs.onChoiceChanged?.(acting.account.id);
    },

    create: async (
      manager: ProfileManager,
      request: ProfileRequest,
    ): Promise<ProfileAnswer<ViewerProfile>> => {
      const refusal = onlyTheOwner(manager);

      if (refusal !== null) {
        return refusal;
      }

      try {
        const before = await profiles.list(manager.accountId);
        const created = await profiles.create(manager.accountId, request);

        if (before.length === 1) {
          await needs.onSecondProfile?.(manager.accountId);
        }

        await needs.announce(manager.accountId);

        return { kind: "done", body: created };
      } catch {
        return refused(409, "server.profile.thatProfileCouldNotBeAdded");
      }
    },

    update: async (
      manager: ProfileManager,
      profileId: string,
      request: ProfileRequest,
    ): Promise<ProfileAnswer<null>> => {
      const refusal = onlyItselfOrTheOwner(manager, profileId);

      if (refusal !== null) {
        return refusal;
      }

      if (!(await profiles.rename(manager.accountId, profileId, request))) {
        return refused(404, "error.common.noSuchProfileOnThisAccount");
      }

      await needs.announce(manager.accountId);

      return { kind: "done", body: null };
    },

    remove: async (manager: ProfileManager, profileId: string): Promise<ProfileAnswer<null>> => {
      const refusal = onlyTheOwner(manager);

      if (refusal !== null) {
        return refusal;
      }

      const standing = await findOn(manager.accountId, profileId);

      if ("kind" in standing) {
        return standing;
      }

      if (standing.isOwner) {
        return refused(409, "error.profiles.theOwnerProfileStays");
      }

      if (!(await profiles.remove(manager.accountId, profileId))) {
        return refused(404, "error.profile.noSuchProfileOrItIs");
      }

      needs.onRemoved?.(profileId);

      await needs.announce(manager.accountId);

      return { kind: "done", body: null };
    },

    setPin: async (
      manager: ProfileManager,
      profileId: string,
      pin: string | null,
    ): Promise<ProfileAnswer<null>> => {
      const refusal = onlyItselfOrTheOwner(manager, profileId);

      if (refusal !== null) {
        return refusal;
      }

      const standing = await findOn(manager.accountId, profileId);

      if ("kind" in standing) {
        return standing;
      }

      if (pin === null && standing.pinHash !== null) {
        const listed = await profiles.list(manager.accountId);
        const limited = await limitedAmong(listed);

        if (limited.size > 0 && !limited.has(profileId)) {
          return refused(409, "error.profiles.anotherProfileNeedsThisPin");
        }
      }

      await profiles.setPin(profileId, pin === null ? null : await hashSecret(pin));

      if (standing.isOwner && pin === null) {
        await keepScreenTimeBehindAPin(manager.accountId);
      }
      await needs.announce(manager.accountId);

      return { kind: "done", body: null };
    },

    setControls: async (
      manager: ProfileManager,
      profileId: string,
      change: ProfileControlsChange,
    ): Promise<ProfileAnswer<null>> => {
      const refusal = onlyTheOwner(manager);

      if (refusal !== null) {
        return refusal;
      }

      const standing = await findOn(manager.accountId, profileId);

      if ("kind" in standing) {
        return standing;
      }

      if (standing.isOwner) {
        return refused(409, "error.profiles.theOwnerHasNoLimits");
      }

      const isBecomingKids = change.isKids === true && !standing.isKids;
      const isLeavingKids = change.isKids === false && standing.isKids;

      await profiles.setControls(
        profileId,
        isBecomingKids
          ? { ...KIDS_CONTROLS, ...change }
          : isLeavingKids
            ? { ...NO_PROFILE_CONTROLS, ...change }
            : change,
      );

      if (isBecomingKids) {
        await keepToKids(manager.accountId, profileId);
      }

      if (isLeavingKids) {
        await liftKids(profileId);
      }

      await needs.announce(manager.accountId);

      return { kind: "done", body: null };
    },

    handOver: async (manager: ProfileManager, profileId: string): Promise<ProfileAnswer<null>> => {
      const refusal = onlyTheOwner(manager);

      if (refusal !== null) {
        return refusal;
      }

      const standing = await findOn(manager.accountId, profileId);

      if ("kind" in standing) {
        return standing;
      }

      if (standing.isKids) {
        return refused(409, "error.profiles.aChildCannotBeTheOwner");
      }

      if (!(await profiles.handOver(manager.accountId, profileId))) {
        return refused(404, "error.common.noSuchProfileOnThisAccount");
      }

      const [refusedLibraries, ceilings] = await Promise.all([
        limits.refusedLibraries(profileId),
        limits.ceilingsFor(profileId),
      ]);

      await Promise.all([
        ...refusedLibraries.map((libraryId) => limits.allowLibrary(profileId, libraryId)),
        ...ceilings.map((ceiling) => limits.clearCeiling(profileId, ceiling.libraryId)),
        profiles.setControls(profileId, NO_PROFILE_CONTROLS),
      ]);

      await keepScreenTimeBehindAPin(manager.accountId);
      await needs.announce(manager.accountId);

      return { kind: "done", body: null };
    },

    screenTime: async (
      manager: ProfileManager,
      profileId: string,
    ): Promise<ProfileAnswer<ProfileScreenTime>> => {
      const refusal = onlyTheOwner(manager);

      if (refusal !== null) {
        return refusal;
      }

      const standing = await findOn(manager.accountId, profileId);

      if ("kind" in standing) {
        return standing;
      }

      const { screenTime } = needs;

      if (screenTime === undefined) {
        return refused(404, "error.profiles.screenTimeIsNotKeptHere");
      }

      const [held, today, days, owner] = await Promise.all([
        screenTime.store.rulesOf(profileId),
        screenTime.clock.standingNow(profileId),
        screenTime.store.daysOf(profileId, daysEndingOn(screenTime.clock.today(), WEEK)),
        ownerOf(manager.accountId),
      ]);

      return {
        kind: "done",
        body: {
          rules: held?.rules ?? null,
          today,
          days,
          ownerHasPin: owner !== null && owner.pinHash !== null,
        },
      };
    },

    setScreenTime: async (
      manager: ProfileManager,
      profileId: string,
      rules: ScreenTimeRules | null,
    ): Promise<ProfileAnswer<null>> => {
      const refusal = onlyTheOwner(manager);

      if (refusal !== null) {
        return refusal;
      }

      const standing = await findOn(manager.accountId, profileId);

      if ("kind" in standing) {
        return standing;
      }

      if (standing.isOwner) {
        return refused(409, "error.profiles.theOwnerHasNoLimits");
      }

      const { screenTime } = needs;

      if (screenTime === undefined) {
        return refused(404, "error.profiles.screenTimeIsNotKeptHere");
      }

      if (await ownerHasNoPin(manager.accountId)) {
        return refused(409, "error.profiles.theOwnerNeedsAPinForScreenTime");
      }

      await screenTime.store.setRules(profileId, rules);
      await screenTime.clock.changed(profileId);

      return { kind: "done", body: null };
    },

    giveMoreTime: async (
      manager: ProfileManager,
      profileId: string,
      { minutes }: MoreTime,
    ): Promise<ProfileAnswer<null>> => {
      const refusal = onlyTheOwner(manager);

      if (refusal !== null) {
        return refusal;
      }

      const standing = await findOn(manager.accountId, profileId);

      if ("kind" in standing) {
        return standing;
      }

      return (await ownerHasNoPin(manager.accountId))
        ? refused(409, "error.profiles.theOwnerNeedsAPinForScreenTime")
        : addTime(profileId, minutes);
    },

    askForMoreTime: async (
      acting: Acting,
      { minutes, pin }: MoreTime & { pin: string },
    ): Promise<ProfileAnswer<null>> => {
      if (acting.profile === null) {
        return refused(404, "error.common.noSuchProfileOnThisAccount");
      }

      const owner = await ownerOf(acting.account.id);

      if (owner === null || owner.pinHash === null) {
        return refused(409, "error.profiles.theOwnerNeedsAPinForScreenTime");
      }

      const { pinHash } = owner;
      const refusal = await tryOnce(
        owner,
        () => secretMatches(pin, pinHash),
        "error.profiles.thatPinIsWrong",
      );

      return refusal ?? addTime(acting.profile.id, minutes);
    },

    libraries: async (
      manager: ProfileManager,
      profileId: string,
    ): Promise<ProfileAnswer<{ libraries: ProfileLibrary[] }>> => {
      const refusal = onlyTheOwner(manager);

      if (refusal !== null) {
        return refusal;
      }

      const standing = await findOn(manager.accountId, profileId);

      if ("kind" in standing) {
        return standing;
      }

      const [shelves, accountRefused, accountCeilings, profileRefused, profileCeilings] =
        await Promise.all([
          library.list(asTheServer),
          library.refusedLibraries(manager.accountId),
          library.ceilingsFor(manager.accountId),
          limits.refusedLibraries(profileId),
          limits.ceilingsFor(profileId),
        ]);

      const ofThisAccount = shelves.filter((shelf) => !accountRefused.includes(shelf.id));
      const serverIds = [
        ...new Set(
          ofThisAccount.flatMap((shelf) => (shelf.linkedServerId ? [shelf.linkedServerId] : [])),
        ),
      ];
      const serverNames = new Map(
        await Promise.all(
          serverIds.map(async (id) => [id, (await needs.serverNameOf?.(id)) ?? null] as const),
        ),
      );

      const reachable = ofThisAccount.filter(
        (shelf) =>
          !shelf.linkedServerId ||
          needs.serverNameOf === undefined ||
          serverNames.get(shelf.linkedServerId) !== null,
      );

      return {
        kind: "done",
        body: {
          libraries: reachable.map((shelf) => {
            const ceiling = profileCeilings.find((one) => one.libraryId === shelf.id);

            return {
              id: shelf.id,
              name: shelf.name,
              kind: shelf.kind,
              flavour: shelf.flavour ?? null,
              from: shelf.linkedServerId ? (serverNames.get(shelf.linkedServerId) ?? null) : null,
              linkedServerId: shelf.linkedServerId ?? null,
              mayView: !profileRefused.includes(shelf.id),
              maximumAge: ceiling?.maximumAge ?? null,
              allowsUnrated: ceiling?.allowsUnrated ?? false,
              accountMaximumAge:
                accountCeilings.find((one) => one.libraryId === shelf.id)?.maximumAge ?? null,
              itemCount: shelf.itemCount,
            };
          }),
        },
      };
    },

    limitLibrary: async (
      manager: ProfileManager,
      profileId: string,
      libraryId: string,
      change:
        | { kind: "allow" }
        | { kind: "refuse" }
        | { kind: "ceiling"; maximumAge: number; allowsUnrated: boolean }
        | { kind: "noCeiling" },
    ): Promise<ProfileAnswer<null>> => {
      const refusal = onlyTheOwner(manager);

      if (refusal !== null) {
        return refusal;
      }

      const standing = await findOn(manager.accountId, profileId);

      if ("kind" in standing) {
        return standing;
      }

      if (standing.isOwner) {
        return refused(409, "error.profiles.theOwnerHasNoLimits");
      }

      const shelf = (await library.list(asTheServer)).find((one) => one.id === libraryId);

      if (
        shelf === undefined ||
        (await library.refusedLibraries(manager.accountId)).includes(libraryId)
      ) {
        return refused(404, "error.common.noSuchLibrary");
      }

      if (
        standing.isKids &&
        AGE_RATED_LIBRARY_KINDS.includes(shelf.kind) &&
        (change.kind === "noCeiling" ||
          (change.kind === "ceiling" && change.maximumAge > KIDS_HIGHEST_AGE))
      ) {
        return refused(409, "error.profiles.kidsProfilesGoUpToAge", { age: KIDS_HIGHEST_AGE });
      }

      switch (change.kind) {
        case "allow":
          await limits.allowLibrary(profileId, libraryId);
          break;
        case "refuse":
          await limits.refuseLibrary(profileId, libraryId);
          break;
        case "ceiling":
          await limits.setCeiling(profileId, {
            libraryId,
            maximumAge: change.maximumAge,
            allowsUnrated: change.allowsUnrated,
          });
          break;
        case "noCeiling":
          await limits.clearCeiling(profileId, libraryId);
          break;
      }

      return { kind: "done", body: null };
    },

    titles: async (
      manager: ProfileManager,
      profileId: string,
    ): Promise<ProfileAnswer<{ exceptions: AgeExceptionEntry[] }>> => {
      const refusal = await mayNameTitles(manager, profileId);

      if (refusal !== null) {
        return refusal;
      }

      return { kind: "done", body: { exceptions: await limits.titleExceptionsFor(profileId) } };
    },

    nameTitle: async (
      manager: ProfileManager,
      profileId: string,
      { kind, subjectId, effect }: AgeSubject & { effect: "allow" | "deny" },
    ): Promise<ProfileAnswer<null>> => {
      const refusal = await mayNameTitles(manager, profileId);

      if (refusal !== null) {
        return refusal;
      }

      return (await limits.setTitleException(profileId, { kind, subjectId }, effect))
        ? { kind: "done", body: null }
        : refused(404, "error.libraryAccess.noSuchThingToMakeAn");
    },

    forgetTitle: async (
      manager: ProfileManager,
      profileId: string,
      { kind, subjectId }: AgeSubject,
    ): Promise<ProfileAnswer<null>> => {
      const refusal = await mayNameTitles(manager, profileId);

      if (refusal !== null) {
        return refusal;
      }

      await limits.clearTitleException(profileId, { kind, subjectId });

      return { kind: "done", body: null };
    },

    plugins: async (
      manager: ProfileManager,
      profileId: string,
    ): Promise<ProfileAnswer<{ plugins: ProfilePlugin[] }>> => {
      const child = await childOf(manager, profileId);

      if ("kind" in child) {
        return child;
      }

      return {
        kind: "done",
        body: { plugins: (await needs.plugins?.()?.pluginsForChild(child.id)) ?? [] },
      };
    },

    allowPlugin: async (
      manager: ProfileManager,
      profileId: string,
      pluginId: string,
      isAllowed: boolean,
    ): Promise<ProfileAnswer<null>> => {
      const child = await childOf(manager, profileId);

      if ("kind" in child) {
        return child;
      }

      if ((await needs.plugins?.()?.allowForChild(pluginId, child.id, isAllowed)) !== true) {
        return refused(404, "error.plugins.thereIsNoSuchPluginOr");
      }

      await needs.announce(manager.accountId);

      return { kind: "done", body: null };
    },
  };
};

type ProfileManagement = ReturnType<typeof createProfileManagement>;

export type { ChoosingDevice, ProfileManagement, ProfileManagementNeeds, ScreenTimeNeeds };

export { createProfileManagement };
