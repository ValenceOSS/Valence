import { describe, expect, it, vi } from "vitest";
import { A_MUSIC_TRACK_FOR_TEST } from "@ValenceServer/music/A_MUSIC_TRACK_FOR_TEST";
import { createOnScreenService } from "@ValenceServer/onScreen/createOnScreenService";

const VIEWER = { kind: "server" } as const;

const STRETCH = { startSeconds: 1, endSeconds: 2 };

const member = (personId: number | null, name: string) => ({
  personId,
  name,
  role: "Somebody",
  imageUrl: null,
});

const song = (title: string) => ({ title, artist: "The Tide", album: "Harbour", ...STRETCH });

const aService = (wanted = { faces: true, songs: true }) => {
  const options = {
    store: {
      read: vi.fn(() =>
        Promise.resolve({
          cast: [
            member(1, "Seen"),
            member(2, "Unseen"),
            member(1, "Seen again"),
            member(null, "?"),
          ],
          faces: [{ personId: 1, appearances: [STRETCH] }],
          songs: [song("Ebb"), song("Low Water")],
        }),
      ),
    },
    wants: () => Promise.resolve(wanted),
    findSongs: vi.fn(() => Promise.resolve([A_MUSIC_TRACK_FOR_TEST.id, null])),
    listTracks: vi.fn(() => Promise.resolve([A_MUSIC_TRACK_FOR_TEST])),
  };

  return { ...options, service: createOnScreenService(options) };
};

describe("createOnScreenService", () => {
  it("names whoever was seen once, and leads to a song only where the library has it", async () => {
    const { service, findSongs } = aService();
    const read = await service.read(VIEWER, "film");

    expect(read.people).toEqual([{ ...member(1, "Seen"), appearances: [STRETCH] }]);
    expect(read.songs.map((one) => [one.title, one.track?.id ?? null])).toEqual([
      ["Ebb", A_MUSIC_TRACK_FOR_TEST.id],
      ["Low Water", null],
    ]);
    expect(findSongs).toHaveBeenCalledWith(VIEWER, expect.anything());
  });

  it("leaves the track out where this viewer cannot hear it", async () => {
    const { service, listTracks } = aService();
    listTracks.mockResolvedValue([]);

    expect((await service.read(VIEWER, "film")).songs[0]?.track).toBeNull();
  });

  it("hides whichever of the two is off", async () => {
    const { service, findSongs } = aService({ faces: true, songs: false });

    await expect(service.read(VIEWER, "film")).resolves.toMatchObject({
      people: [{ personId: 1 }],
      songs: [],
    });
    expect(findSongs).not.toHaveBeenCalled();
  });

  it("reads nothing while both are off", async () => {
    const { service, store } = aService({ faces: false, songs: false });

    await expect(service.read(VIEWER, "film")).resolves.toEqual({ people: [], songs: [] });
    expect(store.read).not.toHaveBeenCalled();
  });
});
