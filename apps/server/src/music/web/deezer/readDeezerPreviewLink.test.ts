import { describe, expect, it } from "vitest";
import { aWebThatAnswers } from "@ValenceServer/testing/aWebThatAnswers";
import { readDeezerPreviewLink } from "@ValenceServer/music/web/deezer/readDeezerPreviewLink";

describe("readDeezerPreviewLink", () => {
  it("reads a fresh link to the track’s preview", async () => {
    const web = aWebThatAnswers({
      "api.deezer.com/track/42": {
        id: 42,
        preview: "https://cdnt-preview.dzcdn.net/a.mp3?hdnea=1",
      },
    });

    expect(await readDeezerPreviewLink(web, 42)).toBe(
      "https://cdnt-preview.dzcdn.net/a.mp3?hdnea=1",
    );
  });

  it("answers nothing where there is no preview, it is not Deezer’s, or Deezer could not be asked", async () => {
    expect(
      await readDeezerPreviewLink(aWebThatAnswers({ "track/1": { id: 1, preview: "" } }), 1),
    ).toBeNull();
    expect(
      await readDeezerPreviewLink(
        aWebThatAnswers({ "track/1": { id: 1, preview: "https://example.com/a.mp3" } }),
        1,
      ),
    ).toBeNull();
    expect(await readDeezerPreviewLink(aWebThatAnswers({}), 1)).toBeNull();
  });
});
