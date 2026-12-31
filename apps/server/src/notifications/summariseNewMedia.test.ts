import { describe, expect, it } from "vitest";
import { summariseNewMedia } from "@ValenceServer/notifications/summariseNewMedia";
import type { AddedItem } from "@ValenceServer/notifications/summariseNewMedia";

const film = (id: string, title: string): AddedItem => ({
  id,
  title,
  seriesId: null,
  seriesTitle: null,
  albumId: null,
  albumTitle: null,
});

const episode = (id: string, seriesId: string, seriesTitle: string): AddedItem => ({
  id,
  title: `${seriesTitle} episode`,
  seriesId,
  seriesTitle,
  albumId: null,
  albumTitle: null,
});

const song = (id: string, albumId: string, albumTitle: string): AddedItem => ({
  id,
  title: `${albumTitle} song`,
  seriesId: null,
  seriesTitle: null,
  albumId,
  albumTitle,
});

describe("summariseNewMedia", () => {
  it("says nothing about a window in which nothing arrived", () => {
    expect(summariseNewMedia([])).toBeNull();
  });

  it("collapses a whole series into one thing arriving", () => {
    const items = Array.from({ length: 12 }, (_unused, index) =>
      episode(`e${index.toString()}`, "series-1", "The Office"),
    );

    const summary = summariseNewMedia(items);

    expect(summary?.body.message).toContain("12 episodes");
    expect(summary?.body.message).toContain("The Office");
  });

  it("does not turn four hundred files into four hundred messages", () => {
    const items = Array.from({ length: 400 }, (_unused, index) =>
      episode(
        `e${index.toString()}`,
        `series-${(index % 5).toString()}`,
        `Programme ${(index % 5).toString()}`,
      ),
    );

    const summary = summariseNewMedia(items);

    expect(summary).not.toBeNull();
    expect(summary?.body.message).toContain("400 episodes");
  });

  it("names a few and counts the rest", () => {
    const items = [
      episode("a", "s1", "The Office"),
      episode("b", "s2", "Taskmaster"),
      episode("c", "s3", "Poirot"),
      episode("d", "s4", "Ghosts"),
      episode("e", "s5", "Peep Show"),
    ];

    const summary = summariseNewMedia(items);

    expect(summary?.body.message).toContain("The Office, Taskmaster and Poirot");
    expect(summary?.body.message).toContain("2 more");
    expect(summary?.body.message).not.toContain("Peep Show");
  });

  it("counts films and episodes as the different things they are", () => {
    const summary = summariseNewMedia([film("f1", "Heat"), episode("e1", "s1", "The Office")]);

    expect(summary?.body.message).toContain("1 episode and 1 film");
  });

  it("speaks of one film in the singular", () => {
    const summary = summariseNewMedia([film("f1", "Heat")]);

    expect(summary?.body.message).toContain("1 film");
    expect(summary?.body.message).toContain("Heat");
  });

  it("speaks of several films in the plural", () => {
    const summary = summariseNewMedia([film("f1", "Heat"), film("f2", "Sicario")]);

    expect(summary?.body.message).toContain("2 films");
    expect(summary?.body.message).toContain("Heat and Sicario");
  });

  it("points at the one film it is about", () => {
    expect(summariseNewMedia([film("f1", "Heat")])?.link).toBe("/?item=f1");
  });

  it("points at the one programme it is about", () => {
    const items = [episode("a", "s1", "The Office"), episode("b", "s1", "The Office")];

    expect(summariseNewMedia(items)?.link).toBe("/?show=s1");
  });

  it("points nowhere when it is about several things", () => {
    const items = [film("f1", "Heat"), episode("e1", "s1", "The Office")];

    expect(summariseNewMedia(items)?.link).toBeNull();
  });

  it("falls back to the episode title where a programme has no name", () => {
    const orphan: AddedItem = {
      id: "e1",
      title: "Unnamed episode",
      seriesId: "s1",
      seriesTitle: null,
      albumId: null,
      albumTitle: null,
    };

    expect(summariseNewMedia([orphan])?.body?.message).toContain("Unnamed episode");
  });

  it("counts songs as songs and names the album they came on", () => {
    const summary = summariseNewMedia(
      Array.from({ length: 15 }, (_, at) => song(`s${at.toString()}`, "a1", "Even In Arcadia")),
    );

    expect(summary).toEqual({
      title: "New music",
      body: "15 songs · Even In Arcadia",
      link: "/audio?listen=album:a1",
      picture: { kind: "album", albumId: "a1" },
    });
  });

  it("says only that something is new when songs arrive with films", () => {
    const summary = summariseNewMedia([film("f1", "Arrival"), song("s1", "a1", "Even In Arcadia")]);

    expect(summary?.title).toEqual("New in your library");
    expect(summary?.body).toEqual("1 film and 1 song · Even In Arcadia and Arrival");
    expect(summary?.link).toBeNull();
  });

  it("is shown with the first thing it names: a programme by an episode, then an album, then a film", () => {
    expect(summariseNewMedia([film("f1", "Arrival"), song("s1", "a1", "Even")])?.picture).toEqual({
      kind: "album",
      albumId: "a1",
    });
    expect(summariseNewMedia([film("f1", "Arrival")])?.picture).toEqual({
      kind: "title",
      mediaId: "f1",
    });
  });
});
