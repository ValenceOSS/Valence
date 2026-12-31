import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createEditorsShelvesFile } from "@ValenceServer/music/editors/createEditorsShelvesFile";

const KEPT = {
  shelves: [
    {
      title: "Christmas is Coming",
      playlists: [
        {
          id: "apple:pl.1",
          url: "https://music.apple.com/gb/playlist/x/pl.1",
          title: "Christmas Hits",
          curator: null,
          coverUrl: null,
          source: "apple" as const,
          leadArtist: null,
          chart: null,
        },
      ],
    },
  ],
  at: 1000,
  leads: { "apple:pl.1": "Mariah Carey" },
};

describe("createEditorsShelvesFile", () => {
  it("gives back what it saved", async () => {
    const file = createEditorsShelvesFile(
      join(await mkdtemp(join(tmpdir(), "valence-editors-")), "nested", "editors.json"),
    );

    await file.save(KEPT);

    expect(await file.load()).toEqual(KEPT);
  });

  it("loads nothing where there is no file, or it cannot be read", async () => {
    const directory = await mkdtemp(join(tmpdir(), "valence-editors-"));
    const broken = join(directory, "broken.json");

    await writeFile(broken, "{ not json");

    expect(await createEditorsShelvesFile(join(directory, "none.json")).load()).toBeNull();
    expect(await createEditorsShelvesFile(broken).load()).toBeNull();
  });
});
