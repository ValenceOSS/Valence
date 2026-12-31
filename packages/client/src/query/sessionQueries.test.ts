import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { sessionQueries } from "@ValenceClient/query/sessionQueries";

const fetchSession = vi.hoisted(() => vi.fn());
const readVersion = vi.hoisted(() => vi.fn());
const fetchProfiles = vi.hoisted(() => vi.fn());
const fetchEveryone = vi.hoisted(() => vi.fn());
const fetchWayIn = vi.hoisted(() => vi.fn());
const fetchSetupStatus = vi.hoisted(() => vi.fn());
const fetchMyStreamLimit = vi.hoisted(() => vi.fn());

vi.mock("@ValenceClient/session/auth", () => ({ fetchSession }));
vi.mock("@ValenceClient/session/readVersion", () => ({ readVersion }));
vi.mock("@ValenceClient/profiles/fetchProfiles", () => ({ fetchProfiles }));
vi.mock("@ValenceClient/profiles/fetchEveryone", () => ({ fetchEveryone }));
vi.mock("@ValenceClient/profiles/fetchWayIn", () => ({ fetchWayIn }));
vi.mock("@ValenceClient/setup/fetchSetupStatus", () => ({ fetchSetupStatus }));
vi.mock("@ValenceClient/streams/fetchMyStreamLimit", () => ({ fetchMyStreamLimit }));

const aCache = (): QueryClient =>
  new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });

beforeEach(() => {
  vi.clearAllMocks();

  fetchSession.mockResolvedValue({ id: "somebody" });
  readVersion.mockResolvedValue("1.4.2");
  fetchProfiles.mockResolvedValue([{ id: "face" }]);
  fetchEveryone.mockResolvedValue([{ id: "anybody" }]);
  fetchWayIn.mockResolvedValue({ profiles: [{ id: "anybody" }], splashscreen: null });
  fetchSetupStatus.mockResolvedValue({ isComplete: true });
  fetchMyStreamLimit.mockResolvedValue({ maxQuality: "720p", limitsDownloads: true });
});

describe("sessionQueries", () => {
  it("keeps the way in under the faces, so reading the faces again reads it again too", async () => {
    const cache = aCache();

    await cache.fetchQuery(sessionQueries.wayIn());
    await cache.invalidateQueries({ queryKey: sessionQueries.everyone().queryKey });

    expect(cache.getQueryState(sessionQueries.wayIn().queryKey)?.isInvalidated).toBe(true);
  });

  it("holds everything about a session under one key, so signing in throws the lot away", () => {
    expect(sessionQueries.who().queryKey.slice(0, 1)).toEqual(sessionQueries.key);
    expect(sessionQueries.profiles().queryKey.slice(0, 1)).toEqual(sessionQueries.key);
    expect(sessionQueries.streamLimit().queryKey.slice(0, 1)).toEqual(sessionQueries.key);
  });
});
