import { generateKeyPairSync } from "node:crypto";
import { createTrustedKeys } from "@ValenceServer/plugins/keys/createTrustedKeys";
import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { createApp } from "@ValenceServer/App";
import { createMemoryAuth } from "@ValenceServer/auth/createMemoryAuth";
import { signUpForTest, makeAdministrator, TEST_ORIGIN } from "@ValenceServer/auth/signUpForTest";
import { createMemoryPermissionService } from "@ValenceServer/auth/createMemoryPermissionService";
import { createMemoryLibraryService } from "@ValenceServer/library/createMemoryLibraryService";
import { createMemoryPlaybackService } from "@ValenceServer/playback/createMemoryPlaybackService";
import { createMemoryWatchProgressService } from "@ValenceServer/progress/createMemoryWatchProgressService";
import { createMemoryFavouriteService } from "@ValenceServer/favourites/createMemoryFavouriteService";
import { createMemoryRatingService } from "@ValenceServer/ratings/createMemoryRatingService";
import { createMemorySegmentService } from "@ValenceServer/segments/createMemorySegmentService";
import { createMemorySubtitleService } from "@ValenceServer/subtitles/createMemorySubtitleService";
import { createMemoryProfileService } from "@ValenceServer/profiles/createMemoryProfileService";
import { createMemoryPluginStore } from "@ValenceServer/plugins/store/createMemoryPluginStore";
import { createPluginService } from "@ValenceServer/plugins/service/createPluginService";
import { aPluginHostForTest } from "@ValenceServer/plugins/broker/aPluginHostForTest";
import { packPlugin } from "@ValenceSDK/package/packPlugin";
import { PluginManifestSchema } from "@ValenceSDK/manifest/PluginManifestSchema";
import {
  InstalledPluginSchema,
  InstalledPluginsSchema,
  InstallPreviewSchema,
  PluginActAnswerSchema,
  PluginContributionsSchema,
  PluginRemovalSchema,
  AppPasswordsSchema,
  MadeAppPasswordSchema,
} from "@ValenceContracts/schemas/Plugin";
import type { Permission } from "@ValenceContracts/schemas/Permission";

const MANIFEST = PluginManifestSchema.parse({
  manifestVersion: 2,
  id: "route-test",
  name: "Route Test",
  version: "1.0.0",
  apiVersion: "^1.0",
  author: { name: "Tester" },
  description: "Is reached through the API.",
  entry: "dist/plugin.js",
  permissions: [
    { kind: "network", hosts: ["anilist.co"] },
    {
      kind: "accounts",
      providers: [
        {
          id: "anilist",
          name: "AniList",
          authorizeUrl: "https://anilist.co/api/v2/oauth/authorize",
          tokenUrl: "https://anilist.co/api/v2/oauth/token",
          scopes: [],
          clientIdSetting: "clientId",
        },
      ],
    },
    { kind: "webhooks" },
  ],
  settings: [{ id: "clientId", label: "Client id", kind: "text" }],
  contributes: {
    pages: [
      { id: "home", title: "Home", placement: "account" },
      { id: "prefs", title: "Preferences", placement: "account" },
    ],
    webhooks: [{ id: "ping", title: "Pings" }],
  },
});

const CODE = `globalThis.valencePlugin = {
  pages: {
    home: { render: async ({ viewer }) => ({ blocks: [{ type: 'text', text: 'Hello ' + viewer.profileId }] }) },
    prefs: {
      render: async () => ({ blocks: [{ type: 'toggle', field: 'on', label: 'On', value: true, action: { id: 'save' } }] }),
      act: async () => ({ blocks: [{ type: 'toggle', field: 'on', label: 'On', value: false, action: { id: 'save' } }] }),
    },
  },
  webhooks: { ping: async () => {} },
};`;

const PACKAGE = packPlugin({ format: 1, manifest: MANIFEST, code: CODE, assets: {} });

const PreviewAnswer = InstallPreviewSchema;

const ROUTES_PACKAGE = packPlugin({
  format: 1,
  manifest: PluginManifestSchema.parse({
    manifestVersion: 2,
    id: "music-apps",
    name: "Music apps",
    version: "1.0.0",
    apiVersion: "^1.4",
    author: { name: "Tester" },
    description: "Answers music apps.",
    entry: "dist/plugin.js",
    permissions: [{ kind: "routes" }],
    contributes: {
      routes: [
        {
          id: "rest",
          title: "Music apps",
          methods: ["GET", "POST"],
          signIn: [{ kind: "basic" }, { kind: "query", login: "u", secret: "p" }],
        },
      ],
    },
  }),
  code: `globalThis.valencePlugin = {
  routes: {
    rest: async (context, request) =>
      request.path === 'page'
        ? { status: 200, contentType: 'text/html', body: '<p>' }
        : { status: 200, contentType: 'application/json', body: JSON.stringify({ path: request.path, query: request.query }) },
  },
};`,
  assets: {},
});

const signedInWith = async (
  granted: readonly Permission[],
  {
    plugin = PACKAGE,
    apiVersion = "1.0.0",
    profiles,
  }: {
    plugin?: Uint8Array;
    apiVersion?: string;
    profiles?: ReturnType<typeof createMemoryProfileService>;
  } = {},
) => {
  const { auth, settings, store } = createMemoryAuth();
  const permissions = createMemoryPermissionService();
  const service = createPluginService({
    store: createMemoryPluginStore(),
    host: aPluginHostForTest(),
    catalogue: {
      read: () =>
        Promise.resolve({ catalogue: null, problem: verbatimMessage("offline"), signedBy: null }),
      fetchPackage: () => Promise.resolve({ problem: verbatimMessage("offline") }),
    },
    keys: {},
    trustedKeys: createTrustedKeys({ official: {}, variable: "", settings, log: vi.fn() }),
    sealingKey: Buffer.alloc(32, 3),
    redirectUri: `${TEST_ORIGIN}/api/plugins/oauth/callback`,
    apiVersion,
    enqueueSchedule: vi.fn(() => Promise.resolve()),
    log: vi.fn(),
  });
  const app = createApp({
    auth,
    settings,
    permissions,
    ...(profiles === undefined ? {} : { profiles }),
    plugins: () => service,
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
  const cookie = await signUpForTest(app, auth);
  const accountId = store.user[0]?.id ?? "";

  if (granted.includes("administrator")) {
    await makeAdministrator(permissions, accountId);
  } else {
    const role = await permissions.createRole({
      name: "Purpose-made",
      position: 200,
      color: null,
      permissions: [...granted],
    });

    await permissions.assignRole(accountId, role.id);
  }

  const request = (path: string, init: RequestInit = {}, withCookie = true) =>
    app.request(`${TEST_ORIGIN}${path}`, {
      ...init,
      headers: {
        ...(withCookie ? { cookie } : {}),
        origin: TEST_ORIGIN,
        ...init.headers,
      },
    });

  const install = async () => {
    const preview = PreviewAnswer.parse(
      await (await request("/api/plugins/upload", { method: "POST", body: plugin })).json(),
    );

    return request("/api/plugins/install", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        token: preview.token,
        acceptedPermissionsHash: preview.permissionsHash,
        acceptUnsigned: true,
      }),
    });
  };

  return { request, install, service, accountId };
};

describe("the plugin routes", () => {
  it("keeps managing plugins to whoever holds server.plugins", async () => {
    const { request } = await signedInWith([]);

    expect((await request("/api/plugins")).status).toBe(403);
    expect((await request("/api/plugins", {}, false)).status).toBe(401);
    expect((await request("/api/plugins/upload", { method: "POST", body: PACKAGE })).status).toBe(
      403,
    );
  });

  it("gives a child only what a plugin suitable for children adds, until it is turned off", async () => {
    const suitable = packPlugin({
      format: 1,
      manifest: PluginManifestSchema.parse({
        ...MANIFEST,
        apiVersion: "^1.7",
        suitableForChildren: true,
      }),
      code: CODE,
      assets: {},
    });

    for (const { plugin, status, pages } of [
      { plugin: PACKAGE, status: 404, pages: 0 },
      { plugin: suitable, status: 200, pages: 2 },
    ]) {
      const profiles = createMemoryProfileService();
      const { request, install, service } = await signedInWith(["administrator"], {
        profiles,
        plugin,
        apiVersion: "1.7.0",
      });

      expect((await install()).status).toBe(201);

      await request("/api/profiles");

      const childId = profiles.state[0]?.profile.id ?? "";

      await profiles.setControls(childId, { isKids: true });

      const offered = async () =>
        PluginContributionsSchema.parse(await (await request("/api/plugins/contributions")).json());

      expect((await offered()).pages).toHaveLength(pages);
      expect((await request("/api/plugins/route-test/pages/home")).status).toBe(status);

      const connecting = await request("/api/plugins/route-test/accounts/anilist/connect");

      expect(connecting.status).toBe(422);
      expect(await connecting.text()).toContain("No such plugin");
      expect((await request("/api/plugins/route-test/app-passwords")).status).toBe(404);

      await service.allowForChild("route-test", childId, false);

      expect((await offered()).pages).toHaveLength(0);
      expect((await request("/api/plugins/route-test/pages/home")).status).toBe(404);

      service.stop();
    }
  }, 60_000);

  it("answers home rows only to someone signed in, and changes nothing without a profile or a row", async () => {
    const { request } = await signedInWith([]);
    const choose = (path: string, isChosen: boolean, signedIn = true) =>
      request(
        path,
        {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ isChosen }),
        },
        signedIn,
      );

    expect((await request("/api/plugins/home-rows", {}, false)).status).toBe(401);
    expect((await request("/api/plugins/home-row-choices", {}, false)).status).toBe(401);
    expect(await (await request("/api/plugins/home-rows")).json()).toEqual({ rows: [] });
    expect(await (await request("/api/plugins/home-row-choices")).json()).toEqual({ rows: [] });
    expect((await choose("/api/plugins/nothing-here/home-rows/hot", true, false)).status).toBe(401);
    expect((await choose("/api/plugins/nothing-here/home-rows/hot", true)).status).toBe(404);
    expect((await choose("/api/plugins/nothing-here/home-rows/hot", false)).status).toBe(404);
  });

  it("uploads marked unsigned, installs, and lists the plugin with the redirect address", async () => {
    const { request, install, service } = await signedInWith(["server.plugins"]);
    const preview = PreviewAnswer.parse(
      await (await request("/api/plugins/upload", { method: "POST", body: PACKAGE })).json(),
    );

    expect(preview.trust).toBe("unsigned");
    expect(preview.warnings).toEqual([]);

    const installed = await install();

    expect(installed.status).toBe(201);
    expect(InstalledPluginSchema.parse(await installed.json()).id).toBe("route-test");
    const listed = InstalledPluginsSchema.parse(await (await request("/api/plugins")).json());

    expect(listed.plugins).toHaveLength(1);
    expect(listed.redirectUri).toBe(`${TEST_ORIGIN}/api/plugins/oauth/callback`);

    service.stop();
  });

  it("keeps the signing keys an administrator trusts, and lists them with the plugins", async () => {
    const { request } = await signedInWith(["server.plugins"]);
    const publicKey = generateKeyPairSync("ed25519")
      .publicKey.export({ type: "spki", format: "pem" })
      .toString();
    const save = (keys: object[]) =>
      request("/api/plugins/trusted-keys", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ keys }),
      });

    expect((await save([{ id: "home-lab", publicKey }])).status).toBe(200);
    expect(
      InstalledPluginsSchema.parse(await (await request("/api/plugins")).json()).trustedKeys,
    ).toEqual([{ id: "home-lab", publicKey, isFromVariable: false }]);
    expect((await save([{ id: "broken", publicKey: "AAAA" }])).status).toBe(422);
    expect((await save([{ id: "Not An Id", publicKey }])).status).toBe(400);
  });

  it("lets nobody else change the trusted signing keys", async () => {
    const { request } = await signedInWith([]);

    expect(
      (
        await request("/api/plugins/trusted-keys", {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ keys: [] }),
        })
      ).status,
    ).toBe(403);
  });

  it("refuses an upload that is not a plugin", async () => {
    const { request } = await signedInWith(["server.plugins"]);

    expect(
      (await request("/api/plugins/upload", { method: "POST", body: new Uint8Array([1, 2]) }))
        .status,
    ).toBe(422);
  });

  it("draws a page for the person asking, and answers act with a surface and where to go", async () => {
    const { request, install, service, accountId } = await signedInWith(["server.plugins"]);

    await install();

    const contributions = PluginContributionsSchema.parse(
      await (await request("/api/plugins/contributions")).json(),
    );

    expect(contributions.pages.map((page) => page.pageId)).toEqual(["home", "prefs"]);
    expect(await (await request("/api/plugins/route-test/pages/home")).json()).toEqual({
      blocks: [{ type: "text", text: `Hello ${accountId}` }],
    });

    const connect = PluginActAnswerSchema.parse(
      await (
        await request("/api/plugins/route-test/pages/home/act", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            action: { id: "valence.accounts.connect", payload: { provider: "anilist" } },
            fields: {},
          }),
        })
      ).json(),
    );

    expect(connect.navigate).toMatch(
      /^\/api\/plugins\/route-test\/accounts\/anilist\/connect\?ticket=/,
    );
    expect(connect.surface).toEqual({ blocks: [{ type: "text", text: `Hello ${accountId}` }] });
    expect((await request("/api/plugins/route-test/pages/home", {}, false)).status).toBe(401);
    expect((await request("/api/plugins/nothing-here/pages/home")).status).toBe(404);

    service.stop();
  }, 30_000);

  it("sends a switch that acts as it flips whole to an app that draws one, and with a Save button to one that does not", async () => {
    const { request, install, service } = await signedInWith(["server.plugins"]);
    const flip = {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: { id: "save" }, fields: { on: false } }),
    };

    await install();

    expect(
      await (await request("/api/plugins/route-test/pages/prefs?draws=toggleActions")).json(),
    ).toEqual({
      blocks: [{ type: "toggle", field: "on", label: "On", value: true, action: { id: "save" } }],
    });
    expect(await (await request("/api/plugins/route-test/pages/prefs")).json()).toEqual({
      blocks: [
        { type: "toggle", field: "on", label: "On", value: true },
        { type: "button", label: "Save", action: { id: "save" }, tone: "secondary" },
      ],
    });
    expect(
      PluginActAnswerSchema.parse(
        await (
          await request("/api/plugins/route-test/pages/prefs/act?draws=toggleActions", flip)
        ).json(),
      ).surface,
    ).toEqual({
      blocks: [{ type: "toggle", field: "on", label: "On", value: false, action: { id: "save" } }],
    });
    expect(
      PluginActAnswerSchema.parse(
        await (await request("/api/plugins/route-test/pages/prefs/act", flip)).json(),
      ).surface?.blocks,
    ).toEqual([
      { type: "toggle", field: "on", label: "On", value: false },
      { type: "button", label: "Save", action: { id: "save" }, tone: "secondary" },
    ]);

    service.stop();
  }, 30_000);

  it("connects from a browser with no session, by ticket, and binds the callback to that browser", async () => {
    const { request, install, service } = await signedInWith(["server.plugins"]);

    await install();
    await request("/api/plugins/route-test", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ settings: { clientId: "client-1" } }),
    });

    const acted = PluginActAnswerSchema.parse(
      await (
        await request("/api/plugins/route-test/pages/home/act", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            action: { id: "valence.accounts.connect", payload: { provider: "anilist" } },
            fields: {},
          }),
        })
      ).json(),
    );
    const started = await request(acted.navigate ?? "", {}, false);

    expect(started.status).toBe(302);
    expect(started.headers.get("location")).toMatch(
      /^https:\/\/anilist\.co\/api\/v2\/oauth\/authorize\?/,
    );
    const cookie = started.headers.get("set-cookie") ?? "";

    expect(cookie).toMatch(/^valence-plugin-connect=[\w-]{20,};/);
    expect(cookie).toContain("Max-Age=600");
    expect(cookie).toContain("Path=/api/plugins/oauth");
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");

    const again = await request(acted.navigate ?? "", {}, false);

    expect(again.status).toBe(422);
    expect(again.headers.get("content-type")).toContain("text/html");
    expect(await again.text()).toContain("That link has expired");

    const state = new URL(started.headers.get("location") ?? "").searchParams.get("state") ?? "";
    const elsewhere = await request(
      `/api/plugins/oauth/callback?state=${state}&code=abc`,
      {},
      false,
    );

    expect(elsewhere.status).toBe(422);
    expect(await elsewhere.text()).toContain("started in another browser");
    expect(elsewhere.headers.get("content-security-policy")).toContain("default-src 'none'");

    const turnedDown = await request("/api/plugins/oauth/callback?error=access_denied", {}, false);

    expect(turnedDown.status).toBe(422);
    expect(await turnedDown.text()).toContain("was declined");

    service.stop();
  }, 30_000);

  it("will not connect with no ticket and no session", async () => {
    const { request, install } = await signedInWith(["server.plugins"]);

    await install();

    const refused = await request("/api/plugins/route-test/accounts/anilist/connect", {}, false);

    expect(refused.status).toBe(422);
    expect(await refused.text()).toContain("Sign in to Valence first");
  });

  it("uninstalls, and forgets the plugin", async () => {
    const { request, install } = await signedInWith(["server.plugins"]);

    await install();

    const removal = await request("/api/plugins/route-test/removal");

    expect(removal.status).toBe(200);
    expect(PluginRemovalSchema.parse(await removal.json())).toMatchObject({
      bytesKept: 0,
      people: 0,
      accounts: [],
    });

    expect((await request("/api/plugins/route-test", { method: "DELETE" })).status).toBe(204);
    expect((await request("/api/plugins/route-test", { method: "DELETE" })).status).toBe(404);
    expect((await request("/api/plugins/route-test/removal")).status).toBe(404);
  });

  it("documents itself in the specification, a surface’s blocks nesting by reference", async () => {
    const { request } = await signedInWith(["server.plugins"]);

    const answer = await request("/api/openapi.json");
    const spec = z
      .object({
        paths: z.record(z.string(), z.object({})),
        components: z.object({ schemas: z.record(z.string(), z.json()) }),
      })
      .parse(await answer.json());

    expect(answer.status).toBe(200);
    expect(Object.keys(spec.paths)).toContain("/api/plugins/{id}/pages/{page}");
    expect(JSON.stringify(spec.components.schemas["PluginSurfaceBlock"])).toContain(
      "#/components/schemas/PluginSurfaceBlock",
    );
  });

  it("takes a webhook at the plugin’s private address from anybody, and nothing at a wrong one", async () => {
    const { request, install, service } = await signedInWith(["server.plugins"]);

    await install();

    const listed = InstalledPluginsSchema.parse(await (await request("/api/plugins")).json());
    const address = new URL(listed.plugins[0]?.webhooks[0]?.url ?? "");
    const path = address.pathname;
    const post = (at: string, body: string) =>
      request(at, { method: "POST", body, headers: { "content-type": "application/json" } }, false);

    expect((await post(path, '{"hello":true}')).status).toBe(204);
    expect((await post(`${path.slice(0, -4)}abcd`, "{}")).status).toBe(404);
    expect((await post(path.replace("/ping/", "/pong/"), "{}")).status).toBe(404);
    expect((await post(path, "x".repeat(300 * 1024))).status).toBe(413);

    service.stop();
  }, 30_000);

  it("makes app passwords for the person asking, and answers an app signed in with one", async () => {
    const { request, install, service } = await signedInWith(["server.plugins"], {
      plugin: ROUTES_PACKAGE,
      apiVersion: "1.4.0",
    });

    expect((await install()).status).toBe(201);
    expect(
      PluginContributionsSchema.parse(await (await request("/api/plugins/contributions")).json())
        .apps,
    ).toEqual([{ pluginId: "music-apps", pluginName: "Music apps" }]);
    expect((await request("/api/plugins/music-apps/app-passwords", {}, false)).status).toBe(401);
    expect((await request("/api/plugins/nothing-here/app-passwords")).status).toBe(404);

    const made = MadeAppPasswordSchema.parse(
      await (
        await request("/api/plugins/music-apps/app-passwords", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ label: "Phone" }),
        })
      ).json(),
    );
    const base = new URL(made.address).pathname;
    const asApp = (path: string, init: RequestInit = {}) => request(`${base}${path}`, init, false);
    const answered = await asApp(
      `/rest/ping.view?u=${made.password.login}&p=${made.secret}&f=json`,
    );

    expect(answered.status).toBe(200);
    expect(answered.headers.get("content-type")).toBe("application/json; charset=utf-8");
    expect(answered.headers.get("x-content-type-options")).toBe("nosniff");
    expect(answered.headers.get("content-security-policy")).toContain("sandbox");
    expect(answered.headers.get("access-control-allow-origin")).toBe("*");
    expect(await answered.json()).toEqual({
      path: "ping.view",
      query: { u: [made.password.login], f: ["json"] },
    });

    const refused = await asApp(`/rest/ping.view?u=${made.password.login}&p=wrong`);

    expect(refused.status).toBe(401);
    expect(refused.headers.get("www-authenticate")).toBe(
      'Basic realm="Music apps", charset="UTF-8"',
    );
    expect((await asApp(`/rest/ping.view`, { method: "DELETE" })).status).toBe(405);
    expect((await asApp(`/rest/page?u=${made.password.login}&p=${made.secret}`)).status).toBe(502);
    expect(
      (
        await asApp(`/rest/ping.view?u=${made.password.login}&p=${made.secret}`, {
          method: "POST",
          body: "x".repeat(300 * 1024),
        })
      ).status,
    ).toBe(413);

    const listed = AppPasswordsSchema.parse(
      await (await request("/api/plugins/music-apps/app-passwords")).json(),
    );

    expect(listed.passwords.map((password) => password.label)).toEqual(["Phone"]);
    expect(listed.routes).toEqual([{ id: "rest", title: "Music apps" }]);
    expect(
      (
        await request(`/api/plugins/music-apps/app-passwords/${made.password.id}`, {
          method: "DELETE",
        })
      ).status,
    ).toBe(204);
    expect((await asApp(`/rest/ping.view?u=${made.password.login}&p=${made.secret}`)).status).toBe(
      401,
    );

    service.stop();
  }, 30_000);
});
