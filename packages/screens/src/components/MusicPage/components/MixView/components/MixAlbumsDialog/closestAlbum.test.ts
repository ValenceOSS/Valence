import { describe, expect, it } from "vitest";
import type { CatalogueTitle } from "@ValenceContracts/schemas/CatalogueTitle";
import { closestAlbum } from "@ValenceScreens/components/MusicPage/components/MixView/components/MixAlbumsDialog/closestAlbum";

const titled = (title: string): CatalogueTitle => ({
  kind: "album",
  id: title,
  title,
  subtitle: null,
  year: null,
  overview: null,
  posterUrl: null,
  standing: { status: "askable", mediaId: null, requestId: null, requestState: null },
});

describe("closestAlbum", () => {
  it("takes the album with the same title", () => {
    expect(closestAlbum([titled("Lover (Live)"), titled("Lover")], "lover")?.id).toBe("Lover");
  });

  it("sets aside what is in brackets where no title is the same", () => {
    expect(
      closestAlbum([titled("Reputation"), titled("Bangerz")], "Bangerz (Deluxe Version)")?.id,
    ).toBe("Bangerz");
  });

  it("falls back to what the catalogue put first", () => {
    expect(closestAlbum([titled("Something Else")], "Midnights")?.id).toBe("Something Else");
  });

  it("finds nothing where the catalogue found nothing", () => {
    expect(closestAlbum([], "Midnights")).toBeNull();
  });
});
