import { describe, expect, it } from "vitest";
import { fakeXtreamArguments } from "@ValenceTranscoder/xtream/fakeXtreamArguments";

describe("fakeXtreamArguments", () => {
  it("serves a small, active, two-stream account unless told otherwise", () => {
    expect(fakeXtreamArguments([])).toStrictEqual({
      kind: "serve",
      port: 8440,
      username: "valence",
      password: "valence",
      channels: 120,
      categories: 12,
      connections: 2,
      account: "active",
      redirects: false,
      delayMs: 0,
    });
  });

  it("reads every option", () => {
    expect(
      fakeXtreamArguments([
        "--port",
        "9000",
        "--username",
        "someone",
        "--password",
        "secret",
        "--channels",
        "50000",
        "--categories",
        "300",
        "--connections",
        "1",
        "--account",
        "expired",
        "--redirects",
        "--delay",
        "0",
      ]),
    ).toStrictEqual({
      kind: "serve",
      port: 9000,
      username: "someone",
      password: "secret",
      channels: 50_000,
      categories: 300,
      connections: 1,
      account: "expired",
      redirects: true,
      delayMs: 0,
    });
  });

  it("refuses a number that is not a whole number in range", () => {
    expect(fakeXtreamArguments(["--connections", "0"]).kind).toBe("refused");
    expect(fakeXtreamArguments(["--channels", "1.5"]).kind).toBe("refused");
    expect(fakeXtreamArguments(["--port", "70000"]).kind).toBe("refused");
    expect(fakeXtreamArguments(["--delay"]).kind).toBe("refused");
    expect(fakeXtreamArguments(["--delay", "1e3"]).kind).toBe("refused");
  });

  it("refuses a name or password with anything a URL would have to escape", () => {
    expect(fakeXtreamArguments(["--username", "some one"]).kind).toBe("refused");
    expect(fakeXtreamArguments(["--password", "a/b"]).kind).toBe("refused");
    expect(fakeXtreamArguments(["--password"]).kind).toBe("refused");
  });

  it("refuses an account state it does not know", () => {
    expect(fakeXtreamArguments(["--account", "banned"])).toStrictEqual({
      kind: "refused",
      message: "--account takes one of active, expired, disabled.",
    });
  });

  it("refuses more categories than channels", () => {
    expect(fakeXtreamArguments(["--channels", "5", "--categories", "6"]).kind).toBe("refused");
  });

  it("refuses an option it does not know, with the usage", () => {
    const refused = fakeXtreamArguments(["--connections=1"]);

    expect(refused.kind === "refused" && refused.message).toContain("Usage: pnpm xtream:fake");
  });

  it("answers --help with the usage", () => {
    const refused = fakeXtreamArguments(["--help"]);

    expect(refused.kind === "refused" && refused.message).toMatch(/Usage: pnpm xtream:fake/u);
  });
});
