import { describe, expect, it } from "vitest";
import { PLAIN_LOOK } from "@ValenceContracts/schemas/ProfileLook";
import { aViewerProfile } from "@ValenceClient/testing/aViewerProfile";
import { faceOfDraft } from "@ValenceScreens/components/ProfileStudio/faceOfDraft";

const PROFILE = aViewerProfile({ name: "Marques" });

describe("faceOfDraft", () => {
  it("draws the profile as kept while no new picture is chosen", () => {
    expect(faceOfDraft(PROFILE, { look: PLAIN_LOOK, face: null })).toEqual({
      profile: PROFILE,
      pending: null,
    });
  });

  it("draws the chosen picture, and holds its file until it is sent", () => {
    const photo = new File(["x"], "me.png", { type: "image/png" });
    const avatar = { ...PROFILE.avatar };
    const drawn = faceOfDraft(PROFILE, {
      look: PLAIN_LOOK,
      face: { avatar, photo, colour: "#3ac2e8" },
    });

    expect(drawn.profile.colour).toBe("#3ac2e8");
    expect(drawn.profile.avatar).toBe(avatar);
    expect(drawn.pending).toBe(photo);
  });
});
