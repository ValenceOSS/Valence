import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderInAnAddress } from "@ValenceScreens/testing/renderInAnAddress";
import { aFakeMusicPlayer } from "@ValenceClient/testing/aFakeMusicPlayer";
import { aTrack } from "@ValenceClient/testing/aTrack";
import { answerMusicRequests } from "@ValenceScreens/testing/answerMusicRequests";
import { ArtistView } from "./ArtistView";

vi.mock("@ValenceClient/music/theMusicPlayer", () => ({
  theMusicPlayer: () => fake.player,
}));

const { mayEditTitles, opened, matching } = vi.hoisted(() => ({
  mayEditTitles: { value: false },
  opened: vi.fn(),
  matching: vi.fn((_artistId: string, _musicBrainzId: string | null) =>
    Promise.resolve({ artistId: "00000000-0000-4000-8000-00000000b0b0" }),
  ),
}));

vi.mock("@ValenceScreens/music/useMusicNavigation", () => ({
  useMusicNavigation: () => ({ view: { kind: "home" }, open: opened }),
}));

vi.mock("@ValenceClient/admin/matchArtist", () => ({ matchArtist: matching }));

vi.mock("@ValenceClient/admin/searchArtistMatches", () => ({
  searchArtistMatches: () =>
    Promise.resolve([
      {
        kind: "artist",
        musicBrainzId: "00000000-0000-4000-8000-0000000000aa",
        title: "Sleep Token",
        artist: null,
        disambiguation: "UK rock band",
        type: null,
        year: 2016,
        coverUrl: null,
      },
    ]),
}));

vi.mock("@ValenceClient/session/useWhatIMayDo", () => ({
  useWhatIMayDo: () => ({
    may: (permission: string) => mayEditTitles.value && permission === "media.override",
    mayAdminister: false,
    isLoading: false,
  }),
}));

let fake = aFakeMusicPlayer();

const ARTIST_ID = "00000000-0000-4000-8000-00000000a7a7";

const ARTIST = {
  id: ARTIST_ID,
  libraryId: "00000000-0000-4000-8000-00000000f1f1",
  name: "Sleep Token",
  hasImage: false,
  imageAlbumId: null,
  albumCount: 1,
  trackCount: 10,
  isFavourite: false,
};

const ALBUM = {
  id: "00000000-0000-4000-8000-00000000a1b1",
  libraryId: ARTIST.libraryId,
  title: "Even In Arcadia",
  artist: { id: ARTIST_ID, name: "Sleep Token" },
  year: 2025,
  genres: [],
  hasArtwork: false,
  isCompilation: false,
  trackCount: 10,
  durationSeconds: 3000,
  addedAt: "2026-09-18T00:00:00.000Z",
};

const POPULAR = [aTrack(1), aTrack(2)];

let requests = answerMusicRequests();

beforeEach(() => {
  mayEditTitles.value = false;
  fake = aFakeMusicPlayer();
  requests = answerMusicRequests({
    [`/api/music/artists/${ARTIST_ID}`]: {
      artist: ARTIST,
      albums: [ALBUM],
      appearsOn: [],
      popular: POPULAR,
    },
  });
  vi.stubGlobal("fetch", requests);
});

describe("ArtistView", () => {
  it("offers merging other artists into this one only to somebody who may edit titles", async () => {
    renderInAnAddress(<ArtistView artistId={ARTIST_ID} />);

    expect(await screen.findByRole("heading", { name: "Sleep Token" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "More for Sleep Token" })).toBeNull();

    mayEditTitles.value = true;
    renderInAnAddress(<ArtistView artistId={ARTIST_ID} />);

    await userEvent.click(await screen.findByRole("button", { name: "More for Sleep Token" }));

    expect(await screen.findByRole("menuitem", { name: /Merge artists/u })).toBeInTheDocument();
  });

  it("fixes which MusicBrainz artist this is, opening the artist it was merged into", async () => {
    mayEditTitles.value = true;
    renderInAnAddress(<ArtistView artistId={ARTIST_ID} />);

    await userEvent.click(await screen.findByRole("button", { name: "More for Sleep Token" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Fix match" }));
    await userEvent.click(await screen.findByRole("button", { name: /UK rock band/u }));

    await waitFor(() => {
      expect(opened).toHaveBeenCalledWith({
        kind: "artist",
        id: "00000000-0000-4000-8000-00000000b0b0",
      });
    });
    expect(matching).toHaveBeenCalledWith(ARTIST_ID, "00000000-0000-4000-8000-0000000000aa");
  });

  it("names the artist and how much of theirs there is", async () => {
    renderInAnAddress(<ArtistView artistId={ARTIST_ID} />);

    expect(await screen.findByRole("heading", { name: "Sleep Token" })).toBeInTheDocument();
    expect(screen.getByText(/1 album/)).toBeInTheDocument();
  });

  it("lists their songs and their albums", async () => {
    renderInAnAddress(<ArtistView artistId={ARTIST_ID} />);

    expect(await screen.findByRole("list", { name: "Songs by Sleep Token" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Albums" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Appears on" })).not.toBeInTheDocument();
  });

  it("plays their songs", async () => {
    renderInAnAddress(<ArtistView artistId={ARTIST_ID} />);

    await userEvent.click(await screen.findByRole("button", { name: "Play" }));

    expect(fake.player.play).toHaveBeenCalledWith(POPULAR, 0, expect.anything());
  });

  it("lists only their most played songs on Deezer, those not held able to be left out", async () => {
    requests = answerMusicRequests({
      [`/api/music/artists/${ARTIST_ID}`]: {
        artist: ARTIST,
        albums: [ALBUM],
        appearsOn: [],
        popular: POPULAR,
      },
      "/api/music/catalogue/top-songs": {
        songs: [
          {
            title: "Caramel",
            album: "Even In Arcadia",
            seconds: 300,
            previewUrl: null,
            coverUrl: null,
            track: null,
          },
          {
            title: aTrack(2).title,
            album: null,
            seconds: null,
            previewUrl: null,
            coverUrl: null,
            track: aTrack(2),
          },
        ],
      },
    });
    vi.stubGlobal("fetch", requests);
    renderInAnAddress(<ArtistView artistId={ARTIST_ID} />);

    expect(await screen.findByText("Caramel")).toBeInTheDocument();
    expect(requests).toHaveBeenCalledWith(
      "/api/music/catalogue/top-songs?artist=Sleep+Token",
      expect.anything(),
    );

    await userEvent.click(await screen.findByRole("button", { name: "Play" }));

    expect(fake.player.play).toHaveBeenCalledWith([aTrack(2)], 0, expect.anything());
    expect(screen.queryByText(aTrack(1).title)).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("switch", { name: "Only songs in your library" }));

    expect(screen.queryByText("Caramel")).not.toBeInTheDocument();
    expect(screen.getByText(aTrack(2).title)).toBeInTheDocument();
  });

  it("shows ten of their songs at first, and all of them when asked", async () => {
    requests = answerMusicRequests({
      [`/api/music/artists/${ARTIST_ID}`]: {
        artist: ARTIST,
        albums: [ALBUM],
        appearsOn: [],
        popular: POPULAR,
      },
      "/api/music/catalogue/top-songs": {
        songs: Array.from({ length: 12 }, (_unused, at) => ({
          title: `Lost Song ${at.toString()}`,
          album: null,
          seconds: null,
          previewUrl: null,
          coverUrl: null,
          track: null,
        })),
      },
    });
    vi.stubGlobal("fetch", requests);
    renderInAnAddress(<ArtistView artistId={ARTIST_ID} />);

    expect(await screen.findByText("Lost Song 9")).toBeInTheDocument();
    expect(screen.queryByText("Lost Song 10")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Show all" }));

    expect(screen.getByText("Lost Song 11")).toBeInTheDocument();

    const section = screen.getByRole("region", { name: "Songs" });
    const scrolled = vi.fn();

    section.scrollIntoView = scrolled;
    vi.spyOn(section, "getBoundingClientRect").mockReturnValue(new DOMRect(0, -800, 800, 4000));

    await userEvent.click(screen.getByRole("button", { name: "Show fewer" }));

    expect(screen.queryByText("Lost Song 11")).not.toBeInTheDocument();
    expect(scrolled).toHaveBeenCalledWith({ block: "start", behavior: "smooth" });
  });

  it("says a top song they lack that somebody asked for already is requested", async () => {
    requests = answerMusicRequests({
      [`/api/music/artists/${ARTIST_ID}`]: {
        artist: ARTIST,
        albums: [ALBUM],
        appearsOn: [],
        popular: POPULAR,
      },
      "/api/music/catalogue/top-songs": {
        songs: [
          {
            title: "Caramel",
            album: "Even In Arcadia",
            seconds: 300,
            previewUrl: null,
            coverUrl: null,
            track: null,
            isRequested: true,
          },
        ],
      },
    });
    vi.stubGlobal("fetch", requests);
    renderInAnAddress(<ArtistView artistId={ARTIST_ID} />);

    expect(await screen.findByText("Requested")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Request the album Caramel is on" }),
    ).not.toBeInTheDocument();
  });

  it("follows them", async () => {
    renderInAnAddress(<ArtistView artistId={ARTIST_ID} />);

    await userEvent.click(await screen.findByRole("button", { name: "Follow" }));

    expect(await screen.findByRole("button", { name: "Following" })).toBeInTheDocument();
    await waitFor(() => {
      expect(requests).toHaveBeenCalledWith(
        `/api/music/artists/${ARTIST_ID}/favourite`,
        expect.objectContaining({ method: "PUT" }),
      );
    });
  });

  it("shows everything a guest artist put out, where none of the albums held is their own", async () => {
    requests = answerMusicRequests({
      [`/api/music/artists/${ARTIST_ID}`]: {
        artist: { ...ARTIST, albumCount: 0 },
        albums: [],
        appearsOn: [ALBUM],
        popular: POPULAR,
      },
      [`/api/music/artists/${ARTIST_ID}/discography`]: {
        musicBrainzId: "00000000-0000-4000-8000-0000000000aa",
        releases: [
          {
            id: "00000000-0000-4000-8000-0000000000bb",
            title: "Sundowning",
            type: "album",
            year: 2019,
            coverUrl: null,
            albumId: null,
          },
        ],
      },
    });
    vi.stubGlobal("fetch", requests);

    renderInAnAddress(<ArtistView artistId={ARTIST_ID} />);

    expect(
      await screen.findByRole("button", { name: "SundowningSundowning2019 · Album" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Full discography" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Library only" })).not.toBeInTheDocument();
  });

  it("sets a display name so devtools can identify it", () => {
    expect(ArtistView.displayName).toBe("ArtistView");
  });
});
