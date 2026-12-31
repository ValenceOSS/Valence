import { describe, expect, it, vi } from "vitest";
import { mapClientPath } from "@ValenceRequests/mediaRequests/mapClientPath";

const MAPPED = { remotePath: "/downloads", localPath: "/Users/marques/Downloads/Valence" };

describe("mapClientPath", () => {
  it("swaps the client’s name for the folder for this service’s", () => {
    expect(mapClientPath("/downloads/valence-films/Dune", MAPPED)).toBe(
      "/Users/marques/Downloads/Valence/valence-films/Dune",
    );
    expect(mapClientPath("/downloads", MAPPED)).toBe("/Users/marques/Downloads/Valence");
    expect(mapClientPath("/", { remotePath: "/", localPath: "/data" })).toBe("/data");
    expect(mapClientPath("/films/Dune", { remotePath: "/", localPath: "/data" })).toBe(
      "/data/films/Dune",
    );
  });

  it("leaves a path alone that is elsewhere, or where nothing is set", () => {
    expect(mapClientPath("/downloadsElsewhere/Dune", MAPPED)).toBe("/downloadsElsewhere/Dune");
    expect(mapClientPath("/downloads/Dune", { remotePath: "", localPath: "" })).toBe(
      "/downloads/Dune",
    );
  });

  it("swaps a Windows client’s folder for this service’s, whichever way its slashes lean", () => {
    const windows = { remotePath: "C:\\Users\\sean\\Downloads\\Valence", localPath: "/downloads" };

    expect(mapClientPath("C:\\Users\\sean\\Downloads\\Valence\\Film.2026.mkv", windows)).toBe(
      "/downloads/Film.2026.mkv",
    );
    expect(
      mapClientPath("C:\\Users\\sean\\Downloads\\Valence\\Show S01\\Show S01E01.mkv", windows),
    ).toBe("/downloads/Show S01/Show S01E01.mkv");
    expect(mapClientPath("C:/Users/sean/Downloads/Valence/Film.2026.mkv", windows)).toBe(
      "/downloads/Film.2026.mkv",
    );
    expect(mapClientPath("C:\\Users\\sean\\Downloads\\Valence", windows)).toBe("/downloads");
  });

  it("matches a Windows folder whatever the case of its letters, or a slash at its end", () => {
    expect(
      mapClientPath("c:\\users\\SEAN\\downloads\\valence\\Film.mkv", {
        remotePath: "C:\\Users\\sean\\Downloads\\Valence\\",
        localPath: "/downloads",
      }),
    ).toBe("/downloads/Film.mkv");
    expect(mapClientPath("D:\\Film.mkv", { remotePath: "D:\\", localPath: "/drive-d" })).toBe(
      "/drive-d/Film.mkv",
    );
    expect(
      mapClientPath("\\\\nas\\media\\Film.mkv", {
        remotePath: "\\\\nas\\media",
        localPath: "/media",
      }),
    ).toBe("/media/Film.mkv");
  });

  it("matches the case of a Windows folder the same whatever language the server runs in", () => {
    const turkish = vi.spyOn(String.prototype, "localeCompare").mockImplementation(function (
      this: string,
      other: string,
    ) {
      return this === other ? 0 : 1;
    });

    expect(
      mapClientPath("c:\\films\\Film.mkv", { remotePath: "C:\\FILMS", localPath: "/films" }),
    ).toBe("/films/Film.mkv");
    expect(
      mapClientPath("C:\\Fílms\\Film.mkv", { remotePath: "C:\\Films", localPath: "/films" }),
    ).toBe("C:\\Fílms\\Film.mkv");

    turkish.mockRestore();
  });

  it("leaves a Windows path alone that is outside the client’s folder", () => {
    expect(
      mapClientPath("C:\\Users\\sean\\DownloadsElsewhere\\Film.mkv", {
        remotePath: "C:\\Users\\sean\\Downloads",
        localPath: "/downloads",
      }),
    ).toBe("C:\\Users\\sean\\DownloadsElsewhere\\Film.mkv");
  });
});
