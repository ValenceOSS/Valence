import { describe, expect, it, vi } from "vitest";
import { createFaceFinder } from "@ValenceServer/onScreen/createFaceFinder";

const aTitle = (role = "Somebody") => ({
  path: "/films/one.mkv",
  foundIn: "1",
  title: "One",
  cast: [{ personId: 7, name: "A name", role, imageUrl: "https://image.tmdb.org/t/p/w185/a.jpg" }],
  hasFaces: false,
  hasSongs: false,
});

const aFinder = (photo: { body: ArrayBuffer } | null = { body: Buffer.from("photo").buffer }) => {
  const findFaces = vi.fn(() => Promise.resolve([{ personId: "7", seconds: 100, likeness: 0.6 }]));
  const readPhoto = vi.fn(() => Promise.resolve(photo));

  return { findFaces, readPhoto, find: createFaceFinder({ transcoder: { findFaces }, readPhoto }) };
};

describe("createFaceFinder", () => {
  it("looks for the cast by a larger copy of their photos", async () => {
    const { find, findFaces, readPhoto } = aFinder();

    await expect(find(aTitle(), "job")).resolves.toEqual([
      { personId: 7, appearances: [{ startSeconds: 92, endSeconds: 108 }] },
    ]);
    expect(readPhoto).toHaveBeenCalledWith("https://image.tmdb.org/t/p/h632/a.jpg");
    expect(findFaces).toHaveBeenCalledWith(
      expect.objectContaining({ inputPath: "/films/one.mkv", correlationId: "job" }),
    );
  });

  it("finds nobody in an animated film without looking through it", async () => {
    const { find, findFaces } = aFinder();

    await expect(find(aTitle("A bear (voice)"), "job")).resolves.toEqual([]);
    expect(findFaces).not.toHaveBeenCalled();
  });

  it("leaves a title for later where most of the photos could not be had", async () => {
    const { find, readPhoto, findFaces } = aFinder();
    const title = aTitle();
    const cast = [1, 2, 3].flatMap((personId) =>
      title.cast.map((member) => ({ ...member, personId })),
    );
    readPhoto.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(null);

    await expect(find({ ...title, cast }, "job")).resolves.toBeNull();
    expect(findFaces).not.toHaveBeenCalled();
  });

  it("leaves a title for later where no photo could be had or it has no cast yet", async () => {
    const { find } = aFinder(null);

    await expect(find(aTitle(), "job")).resolves.toBeNull();
    await expect(find({ ...aTitle(), cast: [] }, "job")).resolves.toBeNull();
  });
});
