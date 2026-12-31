import { describe, expect, it } from "vitest";
import { describePermission } from "@ValenceLanding/content/plugins/describePermission";

describe("describePermission", () => {
  it("says each permission in plain words", () => {
    expect(
      describePermission({ kind: "network", hosts: ["api.spotify.com", "accounts.spotify.com"] }),
    ).toBe("Talks to api.spotify.com and accounts.spotify.com");
    expect(describePermission({ kind: "links", hosts: ["*.files.example.test"] })).toBe(
      "Fetches files from *.files.example.test",
    );
    expect(describePermission({ kind: "library", access: "read" })).toBe("Reads your library");
    expect(describePermission({ kind: "routes", public: false })).toBe(
      "Answers apps you sign in with an app password",
    );
    expect(describePermission({ kind: "routes", public: true })).toBe(
      "Answers anybody outside Valence",
    );
    expect(describePermission({ kind: "library", access: "everything" })).toBe(
      "Reads every library, locked ones included",
    );
    expect(describePermission({ kind: "viewing", access: "read" })).toBe(
      "Reads what you have watched, kept and rated",
    );
    expect(describePermission({ kind: "viewing", access: "write" })).toBe(
      "Reads what you have watched, kept and rated, and updates what you have watched",
    );
    expect(describePermission({ kind: "viewing", access: "read", household: true })).toBe(
      "Hears whenever anybody on the server watches or listens, and reads what they have watched",
    );
    expect(describePermission({ kind: "requests", access: "create" })).toBe(
      "Asks for titles you do not have yet",
    );
    expect(describePermission({ kind: "playlists", access: "read" })).toBe("Reads your playlists");
    expect(describePermission({ kind: "playlists", access: "write" })).toBe(
      "Creates and fills playlists",
    );
    expect(describePermission({ kind: "notifications" })).toBe("Sends you notifications");
  });

  it("rounds storage to whole megabytes, never below one", () => {
    expect(describePermission({ kind: "storage", quotaBytes: 5_000_000 })).toBe(
      "Keeps up to 5 MB of its own data",
    );
    expect(describePermission({ kind: "storage", quotaBytes: 1000 })).toBe(
      "Keeps up to 1 MB of its own data",
    );
  });

  it("names the accounts it connects to", () => {
    expect(
      describePermission({
        kind: "accounts",
        providers: [
          {
            id: "anilist",
            name: "AniList",
            authorizeUrl: "https://anilist.co/api/v2/oauth/authorize",
            tokenUrl: "https://anilist.co/api/v2/oauth/token",
            scopes: [],
            clientIdSetting: "anilistClientId",
          },
          {
            id: "mal",
            name: "MyAnimeList",
            authorizeUrl: "https://myanimelist.net/v1/oauth2/authorize",
            tokenUrl: "https://myanimelist.net/v1/oauth2/token",
            scopes: [],
            clientIdSetting: "malClientId",
          },
        ],
      }),
    ).toBe("Connects to your AniList and MyAnimeList account");
  });

  it("says a plugin talks to a service on your own network", () => {
    expect(describePermission({ kind: "local", setting: "server" })).toBe(
      "Talks to one service on your own network, at the address you give it",
    );
  });
});
