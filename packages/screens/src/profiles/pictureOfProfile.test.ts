import { describe, expect, it } from "vitest";
import { AvatarSchema } from "@ValenceContracts/schemas/ViewerProfile";
import { pictureOfProfile } from "@ValenceScreens/profiles/pictureOfProfile";

describe("pictureOfProfile", () => {
  it("finds the picture of a profile with a face of its own", () => {
    expect(
      pictureOfProfile({
        id: "sam",
        updatedAt: "2026-12-01",
        avatar: AvatarSchema.parse({ kind: "photo" }),
      }),
    ).toBe("/api/profiles/sam/avatar?v=2026-12-01");
  });

  it("has none for a profile whose face is its initial, or one it does not know", () => {
    expect(
      pictureOfProfile({
        id: "sam",
        updatedAt: "2026-12-01",
        avatar: AvatarSchema.parse({ kind: "initial" }),
      }),
    ).toBeNull();
    expect(pictureOfProfile({ id: "sam" })).toBeNull();
    expect(pictureOfProfile(undefined)).toBeNull();
  });
});
