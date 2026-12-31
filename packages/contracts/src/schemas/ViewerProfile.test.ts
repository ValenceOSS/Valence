import { describe, expect, it } from "vitest";
import {
  ViewerProfileSchema,
  ViewerProfileRequestSchema,
  AvatarSchema,
  PROFILE_COLOURS,
  NAME_MAX,
  profileInitial,
  profileAvatarUrl,
} from "@ValenceContracts/schemas/ViewerProfile";
import { PLUS_JAKARTA_SANS_AS_STORED } from "@ValenceContracts/schemas/LetterFont";

const PROFILE = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "Marques",
  colour: PROFILE_COLOURS[0],
  avatar: { kind: "initial", font: PLUS_JAKARTA_SANS_AS_STORED },
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
} as const;

describe("ViewerProfileSchema", () => {
  it("takes any colour written as six hex digits, and keeps it in lower case", () => {
    expect(ViewerProfileSchema.parse({ ...PROFILE, colour: "#12AB56" }).colour).toBe("#12ab56");
  });

  it("refuses a colour that is not six hex digits", () => {
    expect(ViewerProfileSchema.safeParse({ ...PROFILE, colour: "red" }).success).toBe(false);
    expect(ViewerProfileSchema.safeParse({ ...PROFILE, colour: "#12345" }).success).toBe(false);
  });

  it("refuses a name too long to be drawn under a portrait", () => {
    expect(
      ViewerProfileSchema.safeParse({ ...PROFILE, name: "x".repeat(NAME_MAX + 1) }).success,
    ).toBe(false);
  });
});

describe("AvatarSchema", () => {
  it("reads a photograph, and assumes it neither moves nor is framed by the server unless told", () => {
    const parsed = AvatarSchema.parse({ kind: "photo" });

    expect(parsed).toEqual({ kind: "photo", isVideo: false, frame: null, hasFramedPicture: false });
  });
});

describe("ViewerProfileRequestSchema", () => {
  it("leaves out what was left out, so an edit that says nothing changes nothing", () => {
    expect(
      ViewerProfileRequestSchema.parse({ name: "Sam", colour: PROFILE_COLOURS[1] }),
    ).not.toHaveProperty("askStillWatchingAfter");
  });

  it("trims a name, so leading space is not part of what somebody is called", () => {
    expect(
      ViewerProfileRequestSchema.parse({ name: "  Sam ", colour: PROFILE_COLOURS[1] }),
    ).toEqual({ name: "Sam", colour: PROFILE_COLOURS[1] });
  });

  it("refuses a name of nothing but space", () => {
    expect(
      ViewerProfileRequestSchema.safeParse({ name: "   ", colour: PROFILE_COLOURS[1] }).success,
    ).toBe(false);
  });
});

describe("profileInitial", () => {
  it("draws one large letter rather than two small ones", () => {
    expect(profileInitial("Margaret Anne Fitzgerald")).toBe("M");
  });

  it("draws it as a capital, whatever the name was typed as", () => {
    expect(profileInitial("sam")).toBe("S");
  });

  it("ignores the space somebody left in front of their name", () => {
    expect(profileInitial("  Sam")).toBe("S");
  });

  it("has something to draw even for a name that is nothing", () => {
    expect(profileInitial("   ")).toBe("?");
  });
});

describe("profileAvatarUrl", () => {
  it("serves a picture through Valence rather than from wherever it was drawn", () => {
    expect(profileAvatarUrl(PROFILE).startsWith("/api/profiles/")).toBe(true);
  });

  it("changes address when the picture changes", () => {
    expect(profileAvatarUrl(PROFILE)).not.toBe(
      profileAvatarUrl({ ...PROFILE, updatedAt: "2026-02-02T00:00:00.000Z" }),
    );
  });

  it("escapes the version, which carries colons", () => {
    expect(profileAvatarUrl(PROFILE)).toContain("%3A");
  });
});
