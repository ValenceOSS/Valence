import { SETTINGS_FOLD_WITHIN_MS } from "@ValenceServer/audit/SETTINGS_FOLD_WITHIN_MS";
import {
  choosePreRollRoute,
  preRollClipRoute,
  readPreRollSetupRoute,
  savePreRollRuleRoute,
  savePreRollSetupRoute,
  uploadPreRollClipRoute,
} from "@ValenceServer/routes/PreRollRoute";
import { choosePreRollClips } from "@ValenceServer/preRoll/choosePreRollClips";
import { listPreRollClips } from "@ValenceServer/preRoll/listPreRollClips";
import { readMediaFile } from "@ValenceServer/playback/readMediaFile";
import { basename, extname, isAbsolute, join } from "node:path";
import type { AppContext } from "@ValenceServer/api/AppContext";
import type { OpenAPIHono } from "@hono/zod-openapi";
import { PRE_ROLL_EXTENSIONS } from "@ValenceContracts/schemas/PreRoll";
import type { PreRollSetup } from "@ValenceContracts/schemas/PreRoll";
import { bodyOf } from "@ValenceI18n/bodyOf";
import type { PreRollSettings } from "@ValenceContracts/schemas/PreRollSettings";
import { refuse } from "@ValenceI18n/refuse";

/**
 * Says how pre-roll is set up, with the clips its folder holds now.
 *
 * @param settings - The pre-roll settings.
 * @returns The setup.
 */
const describeSetup = async (settings: PreRollSettings): Promise<PreRollSetup> => {
  const clips = await listPreRollClips(settings.folder);

  return {
    ...settings,
    clips: (clips ?? []).map(({ id, name }) => ({ id, name, rule: settings.rules[id] ?? null })),
    isFolderReadable: settings.folder.trim() === "" || clips !== null,
  };
};

const PLAYABLE = new Set<string>(PRE_ROLL_EXTENSIONS);

/**
 * Whether an uploaded clip's name is a plain file name, one that cannot reach outside the folder or
 * hide in it.
 *
 * @param name - The name it was sent with.
 * @returns Whether it is.
 */
const isPlainName = (name: string): boolean =>
  basename(name) === name && !name.includes("\\") && !name.startsWith(".");

/**
 * Registers the pre-roll endpoints: the administrators' settings, rules and uploads, the choice of
 * clips around a film or episode, and each clip itself.
 *
 * @param app - The application to register them on.
 * @param context - What they are answered with.
 */
const servePreRoll = (app: OpenAPIHono, context: AppContext): void => {
  const {
    settings,
    library,
    requires,
    forwardedFileHeaders,
    recordAudit,
    viewerOf,
    isAChildsProfile,
    collections,
    uploadDisk,
    sayRefused,
  } = context;

  app.openapi(readPreRollSetupRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, "server.settings"))) {
      return context.json(refuse("common.thatIsForAdministrators"), 403);
    }

    return context.json(await describeSetup((await settings.read()).preRoll), 200);
  });

  app.openapi(savePreRollSetupRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, "server.settings"))) {
      return context.json(refuse("common.thatIsForAdministrators"), 403);
    }

    const change = context.req.valid("json");
    const folder = change.folder.trim();

    if (folder !== "" && !isAbsolute(folder)) {
      return context.json(refuse("error.folder.giveTheWholePathStartingFrom"), 400);
    }

    const { preRoll } = await settings.read();
    const saved = await settings.write({
      preRoll: {
        ...preRoll,
        isOn: change.isOn,
        playsBefore: change.playsBefore,
        order: change.order ?? preRoll.order,
        most: change.most ?? preRoll.most,
        folder,
      },
    });

    await recordAudit(
      context,
      "settings.changed",
      null,
      { settings: "preRoll" },
      { foldWithinMs: SETTINGS_FOLD_WITHIN_MS },
    );

    return context.json(await describeSetup(saved.preRoll), 200);
  });

  app.openapi(savePreRollRuleRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, "server.settings"))) {
      return context.json(refuse("common.thatIsForAdministrators"), 403);
    }

    const { clipId } = context.req.valid("param");
    const { preRoll } = await settings.read();

    if (!((await listPreRollClips(preRoll.folder)) ?? []).some((clip) => clip.id === clipId)) {
      return context.json(refuse("error.preRoll.noSuchClip"), 404);
    }

    const saved = await settings.write({
      preRoll: { ...preRoll, rules: { ...preRoll.rules, [clipId]: context.req.valid("json") } },
    });

    await recordAudit(
      context,
      "settings.changed",
      null,
      { settings: "preRoll" },
      { foldWithinMs: SETTINGS_FOLD_WITHIN_MS },
    );

    return context.json(await describeSetup(saved.preRoll), 200);
  });

  app.openapi(uploadPreRollClipRoute, async (context) => {
    if (!(await requires(context.req.raw.headers, "server.settings"))) {
      return context.json(refuse("common.thatIsForAdministrators"), 403);
    }

    const { name } = context.req.valid("query");
    const { preRoll } = await settings.read();

    if (preRoll.folder === "") {
      return context.json(refuse("error.folder.giveTheWholePathStartingFrom"), 400);
    }

    if (!isPlainName(name)) {
      return context.json(refuse("error.upload.aFileGoesAtAPlain"), 400);
    }

    if (!PLAYABLE.has(extname(name).toLowerCase())) {
      return context.json(refuse("error.preRoll.onlyMp4M4vAndMov"), 415);
    }

    const body = context.req.raw.body;

    if (body === null) {
      return context.json(refuse("error.upload.noFileWasSent"), 400);
    }

    const written = await uploadDisk.write(join(preRoll.folder, name), body);

    if (written.kind === "exists") {
      return context.json(refuse("error.upload.thereIsAlreadyAFileCalled"), 409);
    }

    if (written.kind !== "written") {
      const said = sayRefused(written);

      return context.json(bodyOf(said), said.status);
    }

    await recordAudit(context, "settings.changed", null, { settings: "preRoll" });

    return context.json(await describeSetup(preRoll), 201);
  });

  app.openapi(choosePreRollRoute, async (context) => {
    const { mediaId } = context.req.valid("param");
    const item = await library.getMedia(mediaId);

    if (item === null) {
      return context.json(refuse("error.common.noSuchMediaItem"), 404);
    }

    const { preRoll } = await settings.read();
    const clips = preRoll.isOn ? ((await listPreRollClips(preRoll.folder)) ?? []) : [];

    if (clips.length === 0) {
      return context.json({ clip: null, clips: [] }, 200);
    }

    const viewer = await viewerOf(context.req.raw.headers);
    const profileId = viewer?.kind === "account" ? viewer.profileId : null;
    const seriesId = await library.seriesOf(mediaId);
    const isByCollection = Object.values(preRoll.rules).some(
      (rule) => rule.collectionIds.length > 0,
    );
    const holding =
      isByCollection && collections !== undefined
        ? await collections.list(
            { kind: "server" },
            { containing: seriesId === null ? { mediaItemId: mediaId } : { seriesId } },
          )
        : [];
    const chosen = choosePreRollClips({
      clips,
      settings: preRoll,
      moment: context.req.valid("query").at,
      title: {
        mediaId,
        isEpisode:
          item.metadata.episodeNumber !== undefined && item.metadata.episodeNumber !== null,
        libraryId: item.libraryId,
        seriesId,
        genres: item.metadata.genres ?? [],
        collectionIds: holding.map((collection) => collection.id),
      },
      watcher: {
        accountId: viewer?.kind === "account" ? viewer.accountId : null,
        profileId,
        isKids: await isAChildsProfile(profileId),
      },
      month: new Date().getMonth() + 1,
      random: Math.random,
    }).map(({ id, isSkippable }) => ({ id, address: `/api/pre-roll/${id}`, isSkippable }));

    return context.json({ clip: chosen[0] ?? null, clips: chosen }, 200);
  });

  app.openapi(preRollClipRoute, async (context) => {
    const { clipId } = context.req.valid("param");
    const { preRoll } = await settings.read();
    const clip = ((await listPreRollClips(preRoll.folder)) ?? []).find(
      (each) => each.id === clipId,
    );
    const file =
      clip === undefined
        ? null
        : await readMediaFile(clip.path, context.req.header("range") ?? null);

    if (file === null) {
      return context.json(refuse("error.preRoll.noSuchClip"), 404);
    }

    return context.body(file.body, file.status === 206 ? 206 : 200, forwardedFileHeaders(file));
  });
};

export { servePreRoll };
