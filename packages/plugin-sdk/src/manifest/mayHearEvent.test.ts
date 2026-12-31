import { describe, expect, it } from "vitest";
import { mayHearEvent } from "@ValenceSDK/manifest/mayHearEvent";

describe("mayHearEvent", () => {
  it("tells a plugin about watching only with its viewing permission", () => {
    expect(mayHearEvent([{ kind: "viewing", access: "read" }], "playback.finished")).toBe(true);
    expect(mayHearEvent([{ kind: "library", access: "read" }], "playback.started")).toBe(false);
  });

  it("tells a plugin about the library only with its library permission", () => {
    expect(mayHearEvent([{ kind: "library", access: "read" }], "media.added")).toBe(true);
    expect(mayHearEvent([{ kind: "viewing", access: "write" }], "library.scanned")).toBe(false);
    expect(mayHearEvent([], "requests.available")).toBe(false);
  });

  it("tells a plugin about sessions with its viewing permission, and requests with its requests one", () => {
    expect(mayHearEvent([{ kind: "viewing", access: "read" }], "session.started")).toBe(true);
    expect(mayHearEvent([{ kind: "viewing", access: "read" }], "playback.paused")).toBe(true);
    expect(mayHearEvent([{ kind: "requests", access: "create" }], "requests.refused")).toBe(true);
    expect(mayHearEvent([{ kind: "library", access: "read" }], "requests.made")).toBe(false);
  });
});
