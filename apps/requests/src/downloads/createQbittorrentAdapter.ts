import { isSingleMagnetLink } from "@ValenceRequests/indexers/isSingleMagnetLink";
import type { Message } from "@ValenceI18n/MessageSchema";
import { toMessage } from "@ValenceI18n/toMessage";
import { z } from "zod";
import { createClientCaller } from "@ValenceRequests/downloads/createClientCaller";
import { DownloadClientFailure } from "@ValenceRequests/downloads/DownloadClientFailure";
import { joinClientPath } from "@ValenceRequests/downloads/joinClientPath";
import { readMagnetHash } from "@ValenceCore/releases/readMagnetHash";
import { readTorrentHash } from "@ValenceRequests/downloads/readTorrentHash";
import type {
  ClientFetch,
  ClientItem,
  ClientSettings,
  DownloadClientAdapter,
} from "@ValenceRequests/downloads/DownloadClientAdapter";
import type { TorrentLayout } from "@ValenceRequests/downloads/TorrentLayout";
import type { OneFileOf } from "@ValenceRequests/indexers/ReleaseFile";
import type { QueuedDownloadState } from "@ValenceContracts/schemas/DownloadQueue";

const TorrentSchema = z.object({
  hash: z.string(),
  name: z.string(),
  state: z.string(),
  progress: z.number(),
  amount_left: z.number().optional(),
  size: z.number().optional(),
  total_size: z.number().optional(),
  completed: z.number().optional(),
  dlspeed: z.number().optional(),
  upspeed: z.number().optional(),
  eta: z.number().optional(),
  num_seeds: z.number().optional(),
  num_leechs: z.number().optional(),
  uploaded: z.number().optional(),
  seeding_time: z.number().optional(),
  content_path: z.string().optional(),
});

const FileSchema = z.object({
  name: z.string(),
  index: z.number().int().optional(),
  size: z.number().optional(),
  priority: z.number().int().optional(),
});

const PropertiesSchema = z.object({ piece_size: z.number().int().positive() });

const TransferSchema = z.object({ dl_info_speed: z.number(), up_info_speed: z.number() });

const NEVER_SECONDS = 8_640_000;

const FILE_LIST_TRIES = 60;

const FILE_LIST_WAIT_MS = 500;

const FILE_PRIORITIES_AT_ONCE = 1000;

const STATES: Readonly<Record<string, QueuedDownloadState>> = {
  // oxlint-disable-next-line valence/no-hard-coded-strings -- qBittorrent's error state, named as ours
  error: "failed",
  missingFiles: "failed",
  uploading: "done",
  stalledUP: "done",
  queuedUP: "done",
  forcedUP: "done",
  pausedUP: "done",
  stoppedUP: "done",
  checkingUP: "processing",
  downloading: "downloading",
  forcedDL: "downloading",
  metaDL: "metadata",
  forcedMetaDL: "metadata",
  stalledDL: "stalled",
  pausedDL: "paused",
  stoppedDL: "paused",
  queuedDL: "queued",
  allocating: "queued",
  checkingDL: "processing",
  checkingResumeData: "processing",
  moving: "processing",
};

const PROBLEMS: Readonly<Record<string, Message>> = {
  error: toMessage("requests.downloads.qbittorrentAdapter.qBittorrentReportsAnErrorWithThis"),
  missingFiles: toMessage("requests.downloads.qbittorrentAdapter.qBittorrentCannotFindItsFiles"),
};

/**
 * Lays a torrent's files end to end as its pieces cover them, in the order qBittorrent lists them,
 * which is the torrent's own.
 *
 * @param pieceBytes - How long each piece is.
 * @param listed - Its files, each with its size and whether it is fetched.
 * @returns The layout, or nothing where a file's size was not given.
 */
const layoutOf = (
  pieceBytes: number,
  listed: readonly z.infer<typeof FileSchema>[],
): TorrentLayout | null => {
  const files: TorrentLayout["files"] = [];
  let offsetBytes = 0;

  for (const file of listed) {
    if (file.size === undefined) {
      return null;
    }

    files.push({
      name: file.name,
      offsetBytes,
      sizeBytes: file.size,
      isWanted: file.priority !== 0,
    });
    offsetBytes += file.size;
  }

  return files.length === 0 ? null : { pieceBytes, files };
};

/**
 * Reads one torrent as qBittorrent lists it.
 *
 * @param torrent - The torrent.
 * @returns It as a download.
 */
const readTorrent = (torrent: z.infer<typeof TorrentSchema>): ClientItem => {
  const said = STATES[torrent.state] ?? "queued";
  const isWhole =
    torrent.amount_left === undefined ? torrent.progress >= 1 : torrent.amount_left === 0;
  const state = said === "done" && !isWhole ? "processing" : said;
  const sizeBytes = state === "metadata" ? null : (torrent.size ?? torrent.total_size ?? null);

  return {
    remoteId: torrent.hash.toLowerCase(),
    title: torrent.name,
    state,
    problem: PROBLEMS[torrent.state] ?? null,
    progress: Math.min(Math.max(torrent.progress, 0), 1),
    sizeBytes,
    doneBytes: torrent.completed ?? (sizeBytes === null ? null : sizeBytes * torrent.progress),
    downloadBytesPerSecond: torrent.dlspeed ?? null,
    uploadBytesPerSecond: torrent.upspeed ?? null,
    secondsLeft:
      state === "downloading" && torrent.eta !== undefined && torrent.eta < NEVER_SECONDS
        ? torrent.eta
        : null,
    seeds: torrent.num_seeds ?? null,
    peers: torrent.num_leechs ?? null,
    uploadedBytes: torrent.uploaded ?? null,
    seedingSeconds: torrent.seeding_time ?? null,
    path:
      torrent.content_path === undefined || torrent.content_path === ""
        ? null
        : torrent.content_path,
  };
};

/**
 * Speaks to qBittorrent's web API, logging in with a cookie that is kept and renewed when it
 * lapses. Only torrents in the client's categories — one for each kind of library — are listed or
 * touched, and a category is made the first time something is added to it.
 *
 * qBittorrent 5 renamed pausing and resuming to stopping and starting, so the new words are tried
 * first and the old ones where they are not known. It also names its session cookie after its port,
 * `QBT_SID_8080` rather than `SID`, and answers a login with nothing rather than `Ok.`, so the cookie
 * is found by what it holds rather than by one name. A torrent it already has is refused as a
 * conflict; that one is filed under the category instead, so it is followed like any other.
 *
 * @param settings - Where it is, how to log in, and the category to keep to.
 * @param fetch - How to ask.
 * @returns The adapter.
 */
const createQbittorrentAdapter = (
  settings: ClientSettings,
  fetch: ClientFetch,
): DownloadClientAdapter => {
  const call = createClientCaller(fetch, settings.name);
  let cookie: string | null = null;

  const login = async (): Promise<void> => {
    const response = await call(joinClientPath(settings.url, "/api/v2/auth/login"), {
      method: "POST",
      headers: {
        "content-type": "application/x-www-form-urlencoded",
        referer: settings.url,
      },
      body: new URLSearchParams({
        username: settings.username,
        password: settings.password,
      }).toString(),
    });

    if (response.status === 403) {
      throw new DownloadClientFailure(
        toMessage("requests.downloads.qbittorrentAdapter.nameHasBannedThisAddressAfter", {
          name: settings.name,
        }),
        "DownloadClientLoginRefused",
      );
    }

    const said = await response.text();

    if (!response.ok || said.trim() === "Fails.") {
      throw new DownloadClientFailure(
        toMessage("common.nameRefusedTheUsernameOrPassword", { name: settings.name }),
        "DownloadClientLoginRefused",
      );
    }

    cookie =
      /(?:^|[\s,])([\w-]*SID[\w-]*=[^;,\s]+)/.exec(response.headers.get("set-cookie") ?? "")?.[1] ??
      "";
  };

  const ask = async (path: string, form?: URLSearchParams | FormData): Promise<Response> => {
    const send = () =>
      call(joinClientPath(settings.url, path), {
        method: form === undefined ? "GET" : "POST",
        headers: {
          referer: settings.url,
          ...(cookie === null || cookie === "" ? {} : { cookie }),
          ...(form instanceof URLSearchParams
            ? { "content-type": "application/x-www-form-urlencoded" }
            : {}),
        },
        ...(form === undefined ? {} : { body: form instanceof FormData ? form : form.toString() }),
      });

    if (cookie === null) {
      await login();
    }

    let response = await send();

    if (response.status === 403) {
      await login();
      response = await send();
    }

    if (response.status === 403) {
      throw new DownloadClientFailure(
        toMessage("common.nameRefusedTheUsernameOrPassword", { name: settings.name }),
        "DownloadClientLoginRefused",
      );
    }

    return response;
  };

  const answered = async (path: string, form?: URLSearchParams | FormData): Promise<Response> => {
    const response = await ask(path, form);

    if (!response.ok) {
      throw new DownloadClientFailure(
        toMessage("requests.downloads.clientAnsweredStatus", {
          name: settings.name,
          status: response.status,
        }),
      );
    }

    return response;
  };

  const eitherOf = async (paths: readonly [string, string], form: URLSearchParams) => {
    const response = await ask(paths[0], form);

    if (response.status === 404) {
      await answered(paths[1], form);

      return;
    }

    if (!response.ok) {
      throw new DownloadClientFailure(
        toMessage("requests.downloads.clientAnsweredStatus", {
          name: settings.name,
          status: response.status,
        }),
      );
    }
  };

  /**
   * Fetches one file of a torrent and none of the rest — a book out of a collection of thousands —
   * naming it as it should be called, then starts it. A torrent new to the client has every other
   * file left out; one it already had, for another file, has this one let in beside it, unless none
   * of its files was ever left out, when the rest are left out now. The client takes a while to
   * know a large torrent it was just given, so its files are asked for until it does.
   *
   * @param hash - The torrent.
   * @param only - The file to fetch, by its path in the torrent, and what to call it.
   * @param isNew - Whether the torrent was only just added.
   */
  const keepOnly = async (hash: string, only: OneFileOf, isNew: boolean): Promise<void> => {
    let listed: { index: number; name: string; priority: number }[] = [];

    for (let tries = 0; tries < FILE_LIST_TRIES && listed.length === 0; tries += 1) {
      const response = await ask(`/api/v2/torrents/files?hash=${encodeURIComponent(hash)}`);

      if (response.status !== 404) {
        if (!response.ok) {
          throw new DownloadClientFailure(
            toMessage("requests.downloads.clientAnsweredStatus", {
              name: settings.name,
              status: response.status,
            }),
          );
        }

        listed = z
          .array(FileSchema)
          .parse(await response.json())
          .map((one, position) => ({
            index: one.index ?? position,
            name: one.name,
            priority: one.priority ?? 1,
          }));
      }

      if (listed.length === 0) {
        await new Promise((resolve) => {
          setTimeout(resolve, FILE_LIST_WAIT_MS);
        });
      }
    }

    const wanted = listed.find((one) => one.name === only.path);

    if (wanted === undefined) {
      throw new DownloadClientFailure(
        toMessage("requests.downloads.qbittorrentAdapter.theTorrentDoesNotHoldTheFile"),
      );
    }

    const isNarrowed = listed.some((one) => one.priority === 0);
    const others =
      isNew || !isNarrowed ? listed.filter((one) => one !== wanted).map((one) => one.index) : [];

    for (let at = 0; at < others.length; at += FILE_PRIORITIES_AT_ONCE) {
      await answered(
        "/api/v2/torrents/filePrio",
        new URLSearchParams({
          hash,
          id: others.slice(at, at + FILE_PRIORITIES_AT_ONCE).join("|"),
          priority: "0",
        }),
      );
    }

    await answered(
      "/api/v2/torrents/filePrio",
      new URLSearchParams({ hash, id: wanted.index.toString(), priority: "1" }),
    );

    const folder = only.path.includes("/")
      ? only.path.slice(0, only.path.lastIndexOf("/") + 1)
      : "";

    if (`${folder}${only.name}` !== only.path) {
      await ask(
        "/api/v2/torrents/renameFile",
        new URLSearchParams({ hash, oldPath: only.path, newPath: `${folder}${only.name}` }),
      );
    }

    await eitherOf(
      ["/api/v2/torrents/start", "/api/v2/torrents/resume"],
      new URLSearchParams({ hashes: hash }),
    );
  };

  return {
    version: async () => (await (await answered("/api/v2/app/version")).text()).trim(),

    add: async (file, _title, category) => {
      if (file.kind === "found") {
        throw new DownloadClientFailure(
          toMessage("common.nameTakesNoSoulseekReleases", { name: settings.name }),
        );
      }

      if (file.kind === "link") {
        throw new DownloadClientFailure(
          toMessage("common.nameTakesNoDirectDownloads", { name: settings.name }),
        );
      }

      if (file.kind === "nzb") {
        throw new DownloadClientFailure(
          toMessage("common.nameTakesTorrentsNotNZBs", { name: settings.name }),
        );
      }

      const hash = file.kind === "magnet" ? readMagnetHash(file.url) : readTorrentHash(file.bytes);

      if (hash === null || (file.kind === "magnet" && !isSingleMagnetLink(file.url))) {
        throw new DownloadClientFailure(
          toMessage("requests.downloads.qbittorrentAdapter.theReleaseIsNotATorrent"),
        );
      }

      const made = await ask(
        "/api/v2/torrents/createCategory",
        new URLSearchParams({ category, savePath: "" }),
      );

      if (!made.ok && made.status !== 409) {
        throw new DownloadClientFailure(
          toMessage("requests.downloads.qbittorrentAdapter.nameWouldNotMakeTheCategory", {
            name: settings.name,
            category,
          }),
        );
      }

      const form = new FormData();

      if (file.kind === "magnet") {
        form.append("urls", file.url);
      } else {
        form.append(
          "torrents",
          new Blob([file.bytes.slice()], { type: "application/x-bittorrent" }),
          "release.torrent",
        );
      }

      form.append("category", category);

      const only = file.kind === "torrent" ? file.onlyFile : undefined;

      if (only !== undefined) {
        form.append("stopped", "true");
        form.append("paused", "true");
      }

      const response = await ask("/api/v2/torrents/add", form);

      if (response.status === 409) {
        await answered(
          "/api/v2/torrents/setCategory",
          new URLSearchParams({ hashes: hash, category }),
        );

        if (only !== undefined) {
          await keepOnly(hash, only, false);
        }

        return hash;
      }

      if (!response.ok || (await response.text()).trim() === "Fails.") {
        throw new DownloadClientFailure(
          toMessage("requests.downloads.qbittorrentAdapter.nameWouldNotTakeTheTorrent", {
            name: settings.name,
          }),
        );
      }

      if (only !== undefined) {
        await keepOnly(hash, only, true);
      }

      return hash;
    },

    list: async () =>
      (
        await Promise.all(
          settings.categories.map(async (category) =>
            z
              .array(TorrentSchema)
              .parse(
                await (
                  await answered(`/api/v2/torrents/info?category=${encodeURIComponent(category)}`)
                ).json(),
              ),
          ),
        )
      )
        .flat()
        .map(readTorrent),

    speeds: async () => {
      const transfer = TransferSchema.parse(await (await answered("/api/v2/transfer/info")).json());

      return {
        downloadBytesPerSecond: transfer.dl_info_speed,
        uploadBytesPerSecond: transfer.up_info_speed,
      };
    },

    pause: (hash) =>
      eitherOf(
        ["/api/v2/torrents/stop", "/api/v2/torrents/pause"],
        new URLSearchParams({ hashes: hash }),
      ),

    resume: (hash) =>
      eitherOf(
        ["/api/v2/torrents/start", "/api/v2/torrents/resume"],
        new URLSearchParams({ hashes: hash }),
      ),

    remove: async (hash, deleteData) => {
      await answered(
        "/api/v2/torrents/delete",
        new URLSearchParams({ hashes: hash, deleteFiles: deleteData ? "true" : "false" }),
      );
    },

    files: async (hash) => {
      const listed = z
        .array(FileSchema)
        .parse(
          await (await answered(`/api/v2/torrents/files?hash=${encodeURIComponent(hash)}`)).json(),
        );

      return listed.length === 0
        ? null
        : listed.map((file, position) => ({ index: file.index ?? position, name: file.name }));
    },

    layout: async (hash) => {
      const asked = encodeURIComponent(hash);
      const [properties, listed] = await Promise.all([
        answered(`/api/v2/torrents/properties?hash=${asked}`).then(async (answer) =>
          PropertiesSchema.parse(await answer.json()),
        ),
        answered(`/api/v2/torrents/files?hash=${asked}`).then(async (answer) =>
          z.array(FileSchema).parse(await answer.json()),
        ),
      ]);

      return layoutOf(properties.piece_size, listed);
    },

    recheck: async (hash) => {
      await answered("/api/v2/torrents/recheck", new URLSearchParams({ hashes: hash }));
    },

    skip: async (hash, indices) => {
      if (indices.length === 0) {
        return;
      }

      await answered(
        "/api/v2/torrents/filePrio",
        new URLSearchParams({ hash, id: indices.join("|"), priority: "0" }),
      );
    },

    want: async (hash, indices) => {
      if (indices.length === 0) {
        return;
      }

      await answered(
        "/api/v2/torrents/filePrio",
        new URLSearchParams({ hash, id: indices.join("|"), priority: "1" }),
      );
    },
  };
};

export { createQbittorrentAdapter };
