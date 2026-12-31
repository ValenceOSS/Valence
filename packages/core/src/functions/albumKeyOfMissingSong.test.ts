import { describe, expect, it } from "vitest";
import { albumKeyOfMissingSong } from "@ValenceCore/functions/albumKeyOfMissingSong";

describe("albumKeyOfMissingSong", () => {
  it("keys a song by the release it was named on, where the service said", () => {
    expect(
      albumKeyOfMissingSong({
        title: "Espresso",
        artist: "Sabrina Carpenter",
        album: "Short n’ Sweet",
        releaseId: "8a103b36-a632-425f-8980-da934b0c1eb3",
      }),
    ).toBe("8a103b36-a632-425f-8980-da934b0c1eb3");
  });

  it("keys it by its artist and album otherwise, or its own title, whatever their case", () => {
    expect(
      albumKeyOfMissingSong({
        title: "Espresso",
        artist: "Sabrina Carpenter",
        album: "Short n’ Sweet",
        releaseId: null,
      }),
    ).toBe("sabrina carpenter\u0000short n’ sweet");
    expect(
      albumKeyOfMissingSong({
        title: "Espresso",
        artist: "Sabrina Carpenter",
        album: null,
        releaseId: null,
      }),
    ).toBe("sabrina carpenter\u0000espresso");
  });
});
