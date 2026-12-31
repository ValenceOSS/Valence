import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchHeldVersions } from "@ValenceCore/apple/fetchHeldVersions";

const APPS = { data: [{ id: "app-1" }] };

const NONE = { data: [] };

/**
 * Stands in for App Store Connect, answering each request with the first answer whose part of the
 * address it contains.
 *
 * @param answers - Parts of an address, each with what is answered to it.
 * @returns The stand-in, for vi.stubGlobal.
 */
const appleAnswering = (answers: [string, object][]) =>
  vi.fn((address: string, _init?: RequestInit) =>
    Promise.resolve(Response.json(answers.find(([part]) => address.includes(part))?.[1] ?? NONE)),
  );

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchHeldVersions", () => {
  it("reads the App Store versions and TestFlight trains on the platform asked for", async () => {
    const apple = appleAnswering([
      [
        "/appStoreVersions",
        {
          data: [
            {
              attributes: {
                versionString: "1.10.0",
                appVersionState: "READY_FOR_DISTRIBUTION",
                appStoreState: "READY_FOR_SALE",
              },
            },
            { attributes: { versionString: "1.9.0", appStoreState: "REPLACED_WITH_NEW_VERSION" } },
            { attributes: { versionString: "1.11.0", appStoreState: null } },
          ],
        },
      ],
      [
        "/preReleaseVersions",
        { data: [{ attributes: { version: "1.11.0" } }, { attributes: { version: "1.10.1" } }] },
      ],
      ["/apps?", APPS],
    ]);

    vi.stubGlobal("fetch", apple);

    await expect(fetchHeldVersions("token", "app.valence.ios", "TV_OS")).resolves.toEqual([
      { version: "1.10.0", state: "READY_FOR_DISTRIBUTION" },
      { version: "1.9.0", state: "REPLACED_WITH_NEW_VERSION" },
      { version: "1.11.0", state: "UNKNOWN" },
      { version: "1.11.0", state: "TESTFLIGHT_TRAIN" },
      { version: "1.10.1", state: "TESTFLIGHT_TRAIN" },
    ]);

    const asked = apple.mock.calls.map(([address]) => address);

    expect(asked[0]).toContain("filter[bundleId]=app.valence.ios");
    expect(asked[1]).toContain("/apps/app-1/appStoreVersions?filter[platform]=TV_OS");
    expect(asked[2]).toContain("/preReleaseVersions?filter[app]=app-1&filter[platform]=TV_OS");
    expect(apple.mock.calls[0]?.[1]).toEqual(
      expect.objectContaining({ headers: { authorization: "Bearer token" } }),
    );
  });

  it("reads every page Apple splits the versions across", async () => {
    vi.stubGlobal(
      "fetch",
      appleAnswering([
        [
          "cursor=two",
          {
            data: [{ attributes: { versionString: "1.199.1", appStoreState: "READY_FOR_SALE" } }],
            links: { next: null },
          },
        ],
        [
          "/appStoreVersions",
          {
            data: [{ attributes: { versionString: "1.199.0", appStoreState: "READY_FOR_SALE" } }],
            links: {
              next: "https://api.appstoreconnect.apple.com/v1/apps/app-1/appStoreVersions?cursor=two",
            },
          },
        ],
        ["/apps?", APPS],
      ]),
    );

    await expect(fetchHeldVersions("token", "app.valence.ios", "IOS")).resolves.toEqual([
      { version: "1.199.0", state: "READY_FOR_SALE" },
      { version: "1.199.1", state: "READY_FOR_SALE" },
    ]);
  });

  it("never sends its token to a next page somewhere other than App Store Connect", async () => {
    const apple = appleAnswering([
      ["/appStoreVersions", { data: [], links: { next: "https://elsewhere.example/v1/apps" } }],
      ["/apps?", APPS],
    ]);

    vi.stubGlobal("fetch", apple);

    await expect(fetchHeldVersions("token", "app.valence.ios", "IOS")).rejects.toThrow(
      "pointed away from itself",
    );
    expect(apple).toHaveBeenCalledTimes(2);
  });

  it("says so where Apple turns the request down or holds no such app", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response(null, { status: 401 }))),
    );

    await expect(fetchHeldVersions("token", "app.valence.ios", "IOS")).rejects.toThrow("401");

    vi.stubGlobal("fetch", appleAnswering([]));

    await expect(fetchHeldVersions("token", "app.valence.ios", "IOS")).rejects.toThrow(
      "holds no app called app.valence.ios",
    );
  });
});
