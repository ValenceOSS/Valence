import { describe, expect, it } from "vitest";
import { AnnouncementDraftSchema } from "@ValenceContracts/schemas/Announcement";

describe("AnnouncementDraftSchema", () => {
  it("reads an announcement as information that never ends, unless told otherwise", () => {
    expect(AnnouncementDraftSchema.parse({ text: "Back at six" })).toEqual({
      text: "Back at six",
      severity: "info",
      endsAt: null,
    });
  });

  it("refuses an empty announcement, or one of a severity it does not know", () => {
    expect(AnnouncementDraftSchema.safeParse({ text: " " }).success).toBe(false);
    expect(AnnouncementDraftSchema.safeParse({ text: "Hi", severity: "loud" }).success).toBe(false);
  });
});
