import { describe, expect, it } from "vitest";
import { ResolveAnswerSchema } from "@ValenceSDK/sources/ResolveAnswerSchema";

describe("ResolveAnswerSchema", () => {
  it("reads a link that is ready, with no expiry where none was given", () => {
    expect(
      ResolveAnswerSchema.parse({
        kind: "ready",
        url: "https://eu1.files.example.com/f/abc",
        fileName: "film.mkv",
        sizeBytes: 1024,
      }),
    ).toEqual({
      kind: "ready",
      url: "https://eu1.files.example.com/f/abc",
      fileName: "film.mkv",
      sizeBytes: 1024,
      expiresAt: null,
    });
  });

  it("refuses a link that is not https", () => {
    expect(
      ResolveAnswerSchema.safeParse({
        kind: "ready",
        url: "http://files.example.com/f/abc",
        fileName: "film.mkv",
        sizeBytes: 1024,
      }).success,
    ).toBe(false);
  });
});
