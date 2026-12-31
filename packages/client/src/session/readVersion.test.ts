import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readVersion, describeVersion, LOCAL } from "@ValenceClient/session/readVersion";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const answerWith = (body: JsonValue, ok = true) => {
  fetchMock.mockResolvedValue({ ok, json: () => Promise.resolve(body) });
};

describe("describeVersion", () => {
  it("says a released version as it is", () => {
    expect(describeVersion("1.4.2")).toBe("1.4.2");
  });

  it("says a build that was never released is a local one", () => {
    expect(describeVersion("0.0.0")).toBe(LOCAL);
    expect(describeVersion("dev")).toBe(LOCAL);
    expect(describeVersion("")).toBe(LOCAL);
  });

  it("does not let surrounding space hide an unreleased version", () => {
    expect(describeVersion("  0.0.0 ")).toBe(LOCAL);
  });
});

describe("readVersion", () => {
  it("asks the server rather than trusting the page it came from", async () => {
    answerWith({ version: "1.4.2" });

    await readVersion();

    expect(fetchMock).toHaveBeenCalledWith("/api/health", expect.anything());
  });

  it("describes an unreleased build rather than printing a nought", async () => {
    answerWith({ version: "0.0.0" });

    await expect(readVersion()).resolves.toBe(LOCAL);
  });

  it("says nothing where the server keeps its version from somebody not signed in", async () => {
    answerWith({ status: "ok", transcoderReachable: true });

    await expect(readVersion()).resolves.toBeNull();
  });
});
