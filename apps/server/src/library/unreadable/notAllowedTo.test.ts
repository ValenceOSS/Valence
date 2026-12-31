import { describe, expect, it } from "vitest";
import { notAllowedTo } from "@ValenceServer/library/unreadable/notAllowedTo";

describe("notAllowedTo", () => {
  it("names the user and group that need the permission, for a file and a folder", () => {
    expect(notAllowedTo("file", { uid: 1000, gid: 100 }).message).toBe(
      "Valence isn’t allowed to read this file. Give user 1000 (group 100) permission to read it, and to open every folder above it.",
    );
    expect(notAllowedTo("folder", { uid: 1000, gid: 100 }).message).toBe(
      "Valence isn’t allowed to open this folder, so nothing in it was read. Give user 1000 (group 100) permission to open it.",
    );
  });

  it("says to check the permissions where the system has no user to name", () => {
    expect(notAllowedTo("file", null).code).toBe("server.library.unreadable.fileNotAllowed");
    expect(notAllowedTo("folder", null).code).toBe("server.library.unreadable.folderNotAllowed");
  });
});
