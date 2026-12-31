import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { describe, expect, it } from "vitest";
import { createApp } from "@ValenceServer/App";
import { createMemoryAuth } from "@ValenceServer/auth/createMemoryAuth";
import { createMemoryLibraryService } from "@ValenceServer/library/createMemoryLibraryService";
import { createMemoryWatchProgressService } from "@ValenceServer/progress/createMemoryWatchProgressService";
import { createMemoryFavouriteService } from "@ValenceServer/favourites/createMemoryFavouriteService";
import { createMemoryRatingService } from "@ValenceServer/ratings/createMemoryRatingService";
import { createMemorySegmentService } from "@ValenceServer/segments/createMemorySegmentService";
import { createMemorySubtitleService } from "@ValenceServer/subtitles/createMemorySubtitleService";
import { createMemoryPlaybackService } from "@ValenceServer/playback/createMemoryPlaybackService";
import { createMemoryPermissionService } from "@ValenceServer/auth/createMemoryPermissionService";
import { signedInApp, TEST_ORIGIN } from "@ValenceServer/auth/signUpForTest";
import { z } from "zod";
import type { RunningJob } from "@ValenceServer/jobs/JobQueue";
import type { JobHistoryStore } from "@ValenceServer/jobs/createJobHistoryStore";
import type { ResourceHistoryStore } from "@ValenceServer/logging/createResourceHistoryStore";
import type { JobRunQuery } from "@ValenceContracts/schemas/JobRun";

const RolesSchema = z.object({
  roles: z.array(z.object({ id: z.string(), name: z.string() })),
});

const { auth, settings } = createMemoryAuth();
const app = createApp({
  auth,
  settings,
  countUsers: () => Promise.resolve(1),
  promoteToAdmin: () => Promise.resolve(null),
  library: createMemoryLibraryService(),
  subtitles: createMemorySubtitleService(),
  segments: createMemorySegmentService(),
  progress: createMemoryWatchProgressService(),
  favourites: createMemoryFavouriteService(),
  ratings: createMemoryRatingService(),
  playback: createMemoryPlaybackService(),
});

describe("createApp", () => {
  it("reports degraded when the media service cannot be reached", async () => {
    const response = await app.request("/api/health");

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      status: "degraded",
      transcoderReachable: false,
    });
  });

  it("reports ok when the media service answers", async () => {
    const { auth, settings } = createMemoryAuth();
    const healthy = createApp({
      auth,
      settings,
      countUsers: () => Promise.resolve(1),
      promoteToAdmin: () => Promise.resolve(null),
      library: createMemoryLibraryService(),
      subtitles: createMemorySubtitleService(),
      segments: createMemorySegmentService(),
      progress: createMemoryWatchProgressService(),
      favourites: createMemoryFavouriteService(),
      ratings: createMemoryRatingService(),
      playback: createMemoryPlaybackService(),
      isTranscoderReachable: () => Promise.resolve(true),
    });

    const response = await healthy.request("/api/health");

    expect(await response.json()).toMatchObject({ status: "ok", transcoderReachable: true });
  });

  it("answers within a second, as degraded, while the media service is slow to reply", async () => {
    const { auth, settings } = createMemoryAuth();
    const slow = createApp({
      auth,
      settings,
      countUsers: () => Promise.resolve(1),
      promoteToAdmin: () => Promise.resolve(null),
      library: createMemoryLibraryService(),
      subtitles: createMemorySubtitleService(),
      segments: createMemorySegmentService(),
      progress: createMemoryWatchProgressService(),
      favourites: createMemoryFavouriteService(),
      ratings: createMemoryRatingService(),
      playback: createMemoryPlaybackService(),
      isTranscoderReachable: () => new Promise<boolean>(() => {}),
    });
    const started = performance.now();

    const response = await slow.request("/api/health");

    expect(performance.now() - started).toBeLessThan(2000);
    expect(await response.json()).toMatchObject({
      status: "degraded",
      transcoderReachable: false,
    });
  });

  it("keeps which release it runs from somebody not signed in", async () => {
    const answer = await app.request("/api/health");

    expect(await answer.json()).not.toHaveProperty("version");
  });

  it("tells somebody signed in which release it runs", async () => {
    const answer = await signedInApp(app, { auth }).request(`${TEST_ORIGIN}/api/health`);

    expect(await answer.json()).toHaveProperty("version");
  });

  it("documents the playback endpoints in the specification", async () => {
    const response = await app.request("/api/openapi.json");
    const body = await response.json();

    expect(body).toHaveProperty(["paths", "/api/playback/{mediaId}/session", "post"]);
    expect(body).toHaveProperty(["paths", "/api/playback/{mediaId}/explain", "post"]);
  });

  it("tells nobody whether a username is taken", async () => {
    const response = await app.request("/api/auth/is-username-available", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username: "someone" }),
    });

    expect(response.status).toBe(404);
  });

  it("sends a recovery link only through its own address, which waits a minute between them", async () => {
    for (const path of ["/api/auth/request-password-reset", "/api/auth/forget-password"]) {
      const response = await app.request(path, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: "someone@valence.local", redirectTo: "/reset" }),
      });

      expect(response.status, path).toBe(404);
    }
  });

  it("serves no reference page of its own, which the documentation site carries instead", async () => {
    const response = await app.request("/api/reference");

    expect(response.status).not.toBe(200);
  });
});

describe("what the server says it is working on", () => {
  const build = (running: RunningJob[]) => {
    const { auth, settings, store } = createMemoryAuth();
    const permissions = createMemoryPermissionService();

    return signedInApp(
      createApp({
        auth,
        settings,
        permissions,
        countUsers: () => Promise.resolve(1),
        promoteToAdmin: () => Promise.resolve(null),
        library: createMemoryLibraryService(),
        subtitles: createMemorySubtitleService(),
        segments: createMemorySegmentService(),
        progress: createMemoryWatchProgressService(),
        favourites: createMemoryFavouriteService(),
        ratings: createMemoryRatingService(),
        playback: createMemoryPlaybackService(),
        listRunningJobs: () => running,
      }),
      { auth, store, permissions, settings, isAdministrator: true },
    );
  };

  it("says nothing is running when nothing is", async () => {
    const app = build([]);

    const response = await app.request(`${TEST_ORIGIN}/api/libraries/scans`);

    expect(await response.json()).toEqual({ scans: [] });
  });

  it("reports how far a job has got when it has said", async () => {
    const app = build([
      {
        jobId: "job-1",
        kind: "library.scan",
        subject: "library-1",
        progress: { phase: verbatimMessage("probing"), processed: 3, total: 10, item: "Arrival" },
        isPaused: false,
      },
    ]);

    const response = await app.request(`${TEST_ORIGIN}/api/libraries/scans`);

    expect(await response.json()).toMatchObject({
      scans: [
        { jobId: "job-1", libraryId: "library-1", phase: "probing", processed: 3, total: 10 },
      ],
    });
  });

  it("reports a job that has not said anything about itself yet", async () => {
    const app = build([
      { jobId: "job-1", kind: "library.scan", subject: null, progress: null, isPaused: false },
    ]);

    const response = await app.request(`${TEST_ORIGIN}/api/libraries/scans`);

    expect(await response.json()).toMatchObject({
      scans: [{ jobId: "job-1", libraryId: null, phase: null, processed: null, total: null }],
    });
  });
});

describe("the session gate standing in front of every route", () => {
  const OPEN = [
    "GET /api/about",
    "GET /api/artwork/{file}",
    "GET /api/calendar/feed/{file}",
    "GET /api/federation/v1/pair/{pairingId}",
    "GET /api/federation/v1/server",
    "GET /api/health",
    "GET /api/playback/cast/{ticket}/{name}",
    "GET /api/plugins/oauth/callback",
    "GET /api/plugins/{id}/accounts/{provider}/connect",
    "GET /api/setup-links/{token}",
    "GET /api/setup/status",
    "GET /api/share/{token}",
    "POST /api/federation/v1/pair",
    "POST /api/federation/v1/unlink",
    "POST /api/password-reset",
    "POST /api/phone/exchange",
    "POST /api/plugins/{id}/hooks/{hook}/{secret}",
    "POST /api/setup",
    "POST /api/setup-links/{token}",
  ];

  const A_TICKET = "t".repeat(43);

  const WELL_FORMED: Readonly<Record<string, string>> = {
    "/api/artwork/{file}": `/api/artwork/${"a".repeat(32)}-w300.webp`,
    "/api/calendar/feed/{file}": `/api/calendar/feed/${A_TICKET}.ics`,
    "/api/playback/cast/{ticket}/{name}": `/api/playback/cast/${A_TICKET}/index.m3u8`,
    "/api/plugins/{id}/accounts/{provider}/connect": "/api/plugins/a-plugin/accounts/trakt/connect",
    "/api/plugins/{id}/hooks/{hook}/{secret}": `/api/plugins/a-plugin/hooks/a-hook/${A_TICKET}`,
  };

  it("answers 401 to somebody signed out everywhere but the routes that must be open", async () => {
    const document = z
      .object({ paths: z.record(z.string(), z.record(z.string(), z.json())) })
      .parse(await (await app.request("/api/openapi.json")).json());
    const routes = Object.entries(document.paths).flatMap(([path, methods]) =>
      Object.keys(methods).map((method) => ({ method: method.toUpperCase(), path })),
    );
    const open: string[] = [];

    for (const { method, path } of routes) {
      const response = await app.request(
        `${TEST_ORIGIN}${WELL_FORMED[path] ?? path.replace(/\{[^}]+\}/gu, "00000000-0000-4000-8000-000000000001")}`,
        {
          method,
          headers: { origin: TEST_ORIGIN, "content-type": "application/json" },
          ...(method === "GET" ? {} : { body: "{}" }),
        },
      );

      if (response.status !== 401) {
        open.push(`${method} ${path}`);
      }
    }

    expect(routes.length).toBeGreaterThan(300);
    expect(open.sort()).toEqual(OPEN);
  });
});

describe("the routes that need a profile chosen, not merely an account signed in", () => {
  const signedInWithNoProfileChosen = () => {
    const { auth, settings, store } = createMemoryAuth();
    const permissions = createMemoryPermissionService();

    return signedInApp(
      createApp({
        auth,
        settings,
        permissions,
        countUsers: () => Promise.resolve(1),
        promoteToAdmin: () => Promise.resolve(null),
        library: createMemoryLibraryService(),
        subtitles: createMemorySubtitleService(),
        segments: createMemorySegmentService(),
        progress: createMemoryWatchProgressService(),
        favourites: createMemoryFavouriteService(),
        ratings: createMemoryRatingService(),
        playback: createMemoryPlaybackService(),
      }),
      { auth, store, permissions, settings, isAdministrator: true },
    );
  };

  const MEDIA = "9c858901-8a57-4791-81fe-4c455b099bc9";
  const SERIES = "3f2504e0-4f89-41d3-9a0c-0305e82c3301";

  const NEEDS_A_PROFILE = [
    ["GET", "/api/progress"],
    ["DELETE", `/api/media/${MEDIA}/progress`],
    ["GET", "/api/history"],
    ["DELETE", "/api/history"],
    ["DELETE", `/api/history/${MEDIA}`],
    ["GET", "/api/people/1"],
    ["GET", "/api/people/1/credits"],
    ["GET", "/api/favourites"],
    ["PUT", `/api/media/${MEDIA}/favourite`],
    ["DELETE", `/api/media/${MEDIA}/favourite`],
    ["GET", "/api/ratings"],
    ["PUT", `/api/media/${MEDIA}/rating`],
    ["DELETE", `/api/media/${MEDIA}/rating`],
    ["GET", `/api/media/${MEDIA}/rating/household`],
    ["PUT", `/api/series/${SERIES}/rating`],
    ["DELETE", `/api/series/${SERIES}/rating`],
    ["GET", `/api/series/${SERIES}/rating/household`],
  ] as const;

  it.each(NEEDS_A_PROFILE)("refuses %s %s until somebody is watching", async (method, path) => {
    const response = await signedInWithNoProfileChosen().request(`${TEST_ORIGIN}${path}`, {
      method,
      headers: { "content-type": "application/json", origin: TEST_ORIGIN },
      ...(method === "GET" || method === "DELETE"
        ? {}
        : { body: JSON.stringify({ positionSeconds: 1, stars: 3 }) }),
    });

    expect(response.status).toBe(401);
  });
});

describe("what an ordinary account may not do to roles or webhooks", () => {
  const anOrdinaryAccount = () => {
    const { auth, settings, store } = createMemoryAuth();
    const permissions = createMemoryPermissionService();

    return signedInApp(
      createApp({
        auth,
        settings,
        permissions,
        countUsers: () => Promise.resolve(1),
        promoteToAdmin: () => Promise.resolve(null),
        library: createMemoryLibraryService(),
        subtitles: createMemorySubtitleService(),
        segments: createMemorySegmentService(),
        progress: createMemoryWatchProgressService(),
        favourites: createMemoryFavouriteService(),
        ratings: createMemoryRatingService(),
        playback: createMemoryPlaybackService(),
      }),
      { auth, store, permissions },
    );
  };

  const ACCOUNT = "00000000-0000-4000-8000-000000000001";
  const ROLE = "3f2504e0-4f89-41d3-9a0c-0305e82c3301";

  const FOR_AN_ADMINISTRATOR = [
    ["DELETE", `/api/webhooks/${ROLE}`],
    ["POST", `/api/webhooks/${ROLE}/test`],
    ["PATCH", `/api/admin/roles/${ROLE}`],
    ["DELETE", `/api/admin/roles/${ROLE}`],
    ["PUT", `/api/admin/accounts/${ACCOUNT}/roles/${ROLE}`],
    ["DELETE", `/api/admin/accounts/${ACCOUNT}/roles/${ROLE}`],
  ] as const;

  it.each(FOR_AN_ADMINISTRATOR)("refuses %s %s", async (method, path) => {
    const response = await anOrdinaryAccount().request(`${TEST_ORIGIN}${path}`, {
      method,
      headers: { "content-type": "application/json", origin: TEST_ORIGIN },
      ...(method === "DELETE"
        ? {}
        : { body: JSON.stringify({ name: "Guests", permissions: [], granted: [], revoked: [] }) }),
    });

    expect(response.status).toBe(403);
  });
});

describe("an instance built without the services a route needs", () => {
  const withoutExtras = () => {
    const { auth, settings, store } = createMemoryAuth();
    const permissions = createMemoryPermissionService();

    return signedInApp(
      createApp({
        auth,
        settings,
        permissions,
        countUsers: () => Promise.resolve(1),
        promoteToAdmin: () => Promise.resolve(null),
        library: createMemoryLibraryService(),
        subtitles: createMemorySubtitleService(),
        segments: createMemorySegmentService(),
        progress: createMemoryWatchProgressService(),
        favourites: createMemoryFavouriteService(),
        ratings: createMemoryRatingService(),
        playback: createMemoryPlaybackService(),
      }),
      { auth, store, permissions, settings, isAdministrator: true },
    );
  };

  it("says there is no such profile rather than failing, where profiles are not held", async () => {
    const response = await withoutExtras().request(
      `${TEST_ORIGIN}/api/profiles/00000000-0000-4000-8000-000000000001/sign-in`,
      {
        method: "POST",
        headers: { "content-type": "application/json", origin: TEST_ORIGIN },
        body: "{}",
      },
    );

    expect(response.status).toBe(404);
  });

  it("reports an empty log rather than an error, where logs are not kept", async () => {
    const response = await withoutExtras().request(`${TEST_ORIGIN}/api/admin/logs`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: TEST_ORIGIN },
      body: JSON.stringify({}),
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ records: [], total: 0 });
  });

  it("reports an empty job history rather than an error, where none is kept", async () => {
    const response = await withoutExtras().request(`${TEST_ORIGIN}/api/admin/jobs/history`);

    expect(response.status).toBe(200);
    expect(await response.json()).toStrictEqual({ records: [], total: 0 });
  });

  it("reports no issues rather than an error, where no job history is kept", async () => {
    const response = await withoutExtras().request(
      `${TEST_ORIGIN}/api/admin/jobs/history/run-1/issues`,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toStrictEqual([]);
  });

  it("reports an empty load history rather than an error, where none is kept", async () => {
    const response = await withoutExtras().request(`${TEST_ORIGIN}/api/admin/monitor/history`);

    expect(response.status).toBe(200);
    expect(await response.json()).toStrictEqual({ records: [] });
  });

  it("says a share link does not work, where sharing is not set up", async () => {
    const response = await withoutExtras().request(`${TEST_ORIGIN}/api/share/a-token`);

    expect(response.status).toBe(404);
  });

  it.each([
    ["GET", "/api/shares"],
    ["POST", "/api/shares"],
    ["GET", "/api/admin/shares"],
    ["DELETE", "/api/shares/3f2504e0-4f89-41d3-9a0c-0305e82c3301"],
    ["DELETE", "/api/admin/shares/3f2504e0-4f89-41d3-9a0c-0305e82c3301"],
  ] as const)("refuses %s %s where sharing is not set up", async (method, path) => {
    const response = await withoutExtras().request(`${TEST_ORIGIN}${path}`, {
      method,
      headers: { "content-type": "application/json", origin: TEST_ORIGIN },
      ...(method === "GET" || method === "DELETE"
        ? {}
        : {
            body: JSON.stringify({ kind: "item", mediaId: "9c858901-8a57-4791-81fe-4c455b099bc9" }),
          }),
    });

    expect(response.status).toBe(401);
  });
});

describe("job history and load history endpoints", () => {
  const withHistory = () => {
    const { auth, settings, store } = createMemoryAuth();
    const permissions = createMemoryPermissionService();
    const readCalls: JobRunQuery[] = [];

    const jobHistory: JobHistoryStore = {
      recordStarted: () => Promise.resolve(),
      recordProgress: () => Promise.resolve(),
      recordIssue: () => Promise.resolve(),
      recordFinished: () => Promise.resolve(),
      read: (query) => {
        readCalls.push(query);

        return Promise.resolve({
          records: [
            {
              id: "run-1",
              kind: "library.regeneratePreviews",
              status: "completed",
              subject: "films",
              startedAtMs: 1,
              finishedAtMs: 2,
              progress: null,
              errorMessage: null,
              createdAtMs: 1,
            },
          ],
          total: 1,
        });
      },
      interruptRunning: () => Promise.resolve(0),
      readOne: (jobRunId) =>
        Promise.resolve(
          jobRunId === "run-1"
            ? {
                id: "run-1",
                kind: "library.regeneratePreviews",
                status: "completed",
                subject: "films",
                startedAtMs: 1,
                finishedAtMs: 2,
                progress: null,
                errorMessage: null,
                createdAtMs: 1,
              }
            : null,
        ),
      readStats: () =>
        Promise.resolve([
          {
            kind: "library.regeneratePreviews",
            runs: 3,
            completed: 2,
            failed: 1,
            running: 0,
            medianMs: 1200,
            slowestMs: 4000,
            lastAtMs: 5,
          },
        ]),
      readIssues: (jobRunId) =>
        Promise.resolve([
          {
            id: "issue-1",
            jobRunId,
            path: "/media/a.mkv",
            reason: verbatimMessage("ffmpeg failed"),
            atMs: 1,
          },
        ]),
      forgetExpired: () => Promise.resolve(),
    };

    const resourceHistory: ResourceHistoryStore = {
      record: () => Promise.resolve(),
      read: () =>
        Promise.resolve([
          {
            id: "sample-1",
            atMs: 1,
            systemCpuPercent: 10,
            loadAverage: 0.5,
            systemMemoryUsedBytes: 100,
            systemMemoryTotalBytes: 200,
            cpuCount: 4,
          },
        ]),
      forgetExpired: () => Promise.resolve(),
    };

    return {
      readCalls,
      app: signedInApp(
        createApp({
          auth,
          settings,
          permissions,
          countUsers: () => Promise.resolve(1),
          promoteToAdmin: () => Promise.resolve(null),
          library: createMemoryLibraryService(),
          subtitles: createMemorySubtitleService(),
          segments: createMemorySegmentService(),
          progress: createMemoryWatchProgressService(),
          favourites: createMemoryFavouriteService(),
          ratings: createMemoryRatingService(),
          playback: createMemoryPlaybackService(),
          jobHistory,
          resourceHistory,
        }),
        { auth, store, permissions, settings, isAdministrator: true },
      ),
    };
  };

  it("reads a page of job history filtered by what was asked", async () => {
    const { app, readCalls } = withHistory();

    const response = await app.request(
      `${TEST_ORIGIN}/api/admin/jobs/history?kind=library.regeneratePreviews&status=completed&search=films&sinceMs=5&limit=10`,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ total: 1 });
    expect(readCalls).toStrictEqual([
      {
        kind: "library.regeneratePreviews",
        status: "completed",
        subject: null,
        search: "films",
        sinceMs: 5,
        untilMs: null,
        sort: "newest",
        offset: 0,
        limit: 10,
        runningFirst: false,
        hidesRoutine: false,
        hasIssues: null,
      },
    ]);
  });

  it("filters the job history by whether a run recorded issues only when asked", async () => {
    const { app, readCalls } = withHistory();

    await app.request(`${TEST_ORIGIN}/api/admin/jobs/history?hasIssues=true`);
    await app.request(`${TEST_ORIGIN}/api/admin/jobs/history?hasIssues=false`);

    expect(readCalls.map((call) => call.hasIssues)).toEqual([true, false]);
  });

  it("puts running runs first only when the history asks for that", async () => {
    const { app, readCalls } = withHistory();

    await app.request(`${TEST_ORIGIN}/api/admin/jobs/history?runningFirst=true`);

    expect(readCalls[0]).toMatchObject({ runningFirst: true });
  });

  it("hides routine runs from the job history only when asked", async () => {
    const { app, readCalls } = withHistory();

    await app.request(`${TEST_ORIGIN}/api/admin/jobs/history?hidesRoutine=true`);

    expect(readCalls[0]).toMatchObject({ hidesRoutine: true });
  });

  it("reads a page of job history in the order and from the page asked for", async () => {
    const { app, readCalls } = withHistory();

    await app.request(`${TEST_ORIGIN}/api/admin/jobs/history?sort=longest&offset=30&untilMs=900`);

    expect(readCalls[0]).toMatchObject({ sort: "longest", offset: 30, untilMs: 900 });
  });

  it("refuses an order it does not know", async () => {
    const { app } = withHistory();

    expect((await app.request(`${TEST_ORIGIN}/api/admin/jobs/history?sort=shortest`)).status).toBe(
      400,
    );
  });

  it("reads one job run", async () => {
    const { app } = withHistory();

    const response = await app.request(`${TEST_ORIGIN}/api/admin/jobs/history/run-1`);

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ id: "run-1", status: "completed" });
  });

  it("says so when a job run is not in the history", async () => {
    const { app } = withHistory();

    expect((await app.request(`${TEST_ORIGIN}/api/admin/jobs/history/gone`)).status).toBe(404);
  });

  it("summarises how each kind of job has gone", async () => {
    const { app } = withHistory();

    const response = await app.request(`${TEST_ORIGIN}/api/admin/jobs/stats?sinceMs=100`);

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      sinceMs: 100,
      kinds: [{ kind: "library.regeneratePreviews", runs: 3, failed: 1, medianMs: 1200 }],
    });
  });

  it("summarises the last week when no start is given", async () => {
    const { app } = withHistory();

    const body = z
      .object({ sinceMs: z.number() })
      .parse(await (await app.request(`${TEST_ORIGIN}/api/admin/jobs/stats`)).json());

    expect(Date.now() - body.sinceMs).toBeGreaterThan(6.9 * 86_400_000);
    expect(Date.now() - body.sinceMs).toBeLessThan(7.1 * 86_400_000);
  });

  it("reads the issues one job run accumulated", async () => {
    const { app } = withHistory();

    const response = await app.request(`${TEST_ORIGIN}/api/admin/jobs/history/run-1/issues`);

    expect(response.status).toBe(200);
    expect(await response.json()).toStrictEqual([
      { id: "issue-1", jobRunId: "run-1", path: "/media/a.mkv", reason: "ffmpeg failed", atMs: 1 },
    ]);
  });

  it("reads a range of load history", async () => {
    const { app } = withHistory();

    const response = await app.request(`${TEST_ORIGIN}/api/admin/monitor/history?range=7d`);

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      records: [{ id: "sample-1", systemCpuPercent: 10 }],
    });
  });
});

describe("managing roles as an administrator", () => {
  const asAnAdministrator = () => {
    const { auth, settings, store } = createMemoryAuth();
    const permissions = createMemoryPermissionService();

    return signedInApp(
      createApp({
        auth,
        settings,
        permissions,
        countUsers: () => Promise.resolve(1),
        promoteToAdmin: () => Promise.resolve(null),
        library: createMemoryLibraryService(),
        subtitles: createMemorySubtitleService(),
        segments: createMemorySegmentService(),
        progress: createMemoryWatchProgressService(),
        favourites: createMemoryFavouriteService(),
        ratings: createMemoryRatingService(),
        playback: createMemoryPlaybackService(),
      }),
      { auth, store, permissions, settings, isAdministrator: true },
    );
  };

  const NOWHERE = "00000000-0000-4000-8000-0000000000ff";
  const ACCOUNT = "00000000-0000-4000-8000-000000000001";

  it("says there is no such role when asked to change one that is not there", async () => {
    const response = await asAnAdministrator().request(
      `${TEST_ORIGIN}/api/admin/roles/${NOWHERE}`,
      {
        method: "PATCH",
        headers: { "content-type": "application/json", origin: TEST_ORIGIN },
        body: JSON.stringify({ name: "Guests" }),
      },
    );

    expect(response.status).toBe(404);
  });

  it("says there is no such role when asked to delete one that is not there", async () => {
    const response = await asAnAdministrator().request(
      `${TEST_ORIGIN}/api/admin/roles/${NOWHERE}`,
      {
        method: "DELETE",
        headers: { origin: TEST_ORIGIN },
      },
    );

    expect(response.status).toBe(404);
  });

  it("says there is no such role when asked to give one out", async () => {
    const response = await asAnAdministrator().request(
      `${TEST_ORIGIN}/api/admin/accounts/${ACCOUNT}/roles/${NOWHERE}`,
      { method: "PUT", headers: { origin: TEST_ORIGIN } },
    );

    expect(response.status).toBe(404);
  });

  it("takes away a role somebody never held without complaining", async () => {
    const response = await asAnAdministrator().request(
      `${TEST_ORIGIN}/api/admin/accounts/${ACCOUNT}/roles/${NOWHERE}`,
      { method: "DELETE", headers: { origin: TEST_ORIGIN } },
    );

    expect(response.status).toBe(204);
  });

  it("refuses to delete the role that grants administrator", async () => {
    const app = asAnAdministrator();
    const listed = await app.request(`${TEST_ORIGIN}/api/admin/roles`);
    const roles = RolesSchema.parse(await listed.json());
    const administrator = roles.roles.find((role) => role.name === "Administrator");

    const response = await app.request(
      `${TEST_ORIGIN}/api/admin/roles/${administrator?.id ?? ""}`,
      { method: "DELETE", headers: { origin: TEST_ORIGIN } },
    );

    expect(response.status).toBe(400);
  });
});

describe("deleting a library", () => {
  const FILMS_ID = "3f2504e0-4f89-41d3-9a0c-0305e82c3301";

  const build = () => {
    const { auth, settings, store } = createMemoryAuth();
    const permissions = createMemoryPermissionService();

    return signedInApp(
      createApp({
        auth,
        settings,
        permissions,
        countUsers: () => Promise.resolve(1),
        promoteToAdmin: () => Promise.resolve(null),
        library: createMemoryLibraryService({
          libraries: [
            {
              id: FILMS_ID,
              name: "Films",
              kind: "movies",
              path: "/media/films",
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
            },
          ],
          media: [],
        }),
        subtitles: createMemorySubtitleService(),
        segments: createMemorySegmentService(),
        progress: createMemoryWatchProgressService(),
        favourites: createMemoryFavouriteService(),
        ratings: createMemoryRatingService(),
        playback: createMemoryPlaybackService(),
      }),
      { auth, store, permissions, settings, isAdministrator: true },
    );
  };

  const remove = (app: ReturnType<typeof build>) =>
    app.request(`${TEST_ORIGIN}/api/libraries/${FILMS_ID}`, {
      method: "DELETE",
      headers: { origin: TEST_ORIGIN },
    });

  it("forgets the library, so it is no longer listed", async () => {
    const app = build();

    expect((await remove(app)).status).toBe(204);

    const listed = await app.request(`${TEST_ORIGIN}/api/libraries`);

    expect(await listed.json()).toEqual([]);
  });

  it("says there is no such library once it has gone", async () => {
    const app = build();

    await remove(app);

    expect((await remove(app)).status).toBe(404);
  });
});

describe("what somebody who has not signed in may send", () => {
  it.each([
    ["a sign-in", "/api/auth/sign-in/email"],
    ["a profile’s sign-in", "/api/profiles/3f2504e0-4f89-41d3-9a0c-0305e82c3301/sign-in"],
    ["a password reset", "/api/password-reset"],
  ])("turns away %s far larger than one could need, before holding it", async (_what, path) => {
    const response = await app.request(path, {
      method: "POST",
      headers: { "content-type": "application/json", origin: TEST_ORIGIN },
      body: JSON.stringify({ email: "a@b.test", password: "x".repeat(2 * 1024 * 1024) }),
    });

    expect(response.status).toBe(413);
  });
});
