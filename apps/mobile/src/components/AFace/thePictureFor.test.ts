import { NO_PROFILE_CONTROLS } from "@ValenceContracts/constants/NO_PROFILE_CONTROLS";
import { forgetPlatform, installPlatform } from "@ValenceClient/platform/installPlatform";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { thePictureFor } from "@ValenceMobile/components/AFace/thePictureFor";
import type { ViewerProfile } from "@ValenceContracts/schemas/ViewerProfile";
import { DEFAULT_DISCORD_PRESENCE } from "@ValenceContracts/schemas/DiscordPresence";

const aProfile = (overrides: Partial<ViewerProfile> = {}): ViewerProfile => ({
  id: "176acd29-9b53-4193-831d-291bc7a9d4eb",
  name: "Dan",
  colour: "#e8503a",
  avatar: { kind: "photo", isVideo: false, frame: null, hasFramedPicture: false },
  askStillWatchingAfter: 4,
  showsWhatIamWatching: false,
  discordPresence: DEFAULT_DISCORD_PRESENCE,
  prefersBestCopy: false,
  showsSeasonalRows: true,
  skipsIntros: false,
  showsOnScreen: true,
  language: null,
  isOwner: true,
  hasPin: false,
  ...NO_PROFILE_CONTROLS,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-09-22T10:00:00.000Z",
  ...overrides,
});

afterEach(() => {
  forgetPlatform();
});

describe("thePictureFor", () => {
  it("gives the whole address, since the system fetches an image itself", () => {
    installPlatform(aFakePlatform({ serverAddress: () => "http://192.168.1.36:8420" }));

    expect(
      (thePictureFor(aProfile())?.uri ?? "").startsWith("http://192.168.1.36:8420/api/profiles/"),
    ).toBe(true);
  });

  it("carries the time the face changed, so a new picture is not read from the cache", () => {
    installPlatform(aFakePlatform({ serverAddress: () => "http://192.168.1.36:8420" }));

    expect(thePictureFor(aProfile())?.uri ?? "").toContain("v=2026-09-22T10");
  });

  it("asks for the square the server framed, where it frames them", () => {
    installPlatform(aFakePlatform({ serverAddress: () => "http://192.168.1.36:8420" }));

    expect(
      thePictureFor(
        aProfile({
          avatar: { kind: "photo", isVideo: false, frame: null, hasFramedPicture: true },
        }),
      )?.uri ?? "",
    ).toMatch(/[?&]framed=1$/u);
    expect(thePictureFor(aProfile())?.uri ?? "").not.toContain("framed");
  });

  it("manages on a client that is served by its own valence", () => {
    installPlatform(aFakePlatform());

    expect((thePictureFor(aProfile())?.uri ?? "").startsWith("/api/profiles/")).toBe(true);
  });
});
