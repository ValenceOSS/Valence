import { describe, expect, it } from "vitest";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { androidFormOf } from "@ValenceWeb/platform/androidFormOf";

const CHROME_DESKTOP_SITE =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";

const SAMSUNG_DESKTOP_SITE =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/28.0 Chrome/130.0.0.0 Safari/537.36";

const PHONE_SCREEN = { width: 915, height: 412 };

const TABLET_SCREEN = { width: 800, height: 1280 };

describe("androidFormOf", () => {
  it("reads the shape from a user agent that says Android", () => {
    const phone = "Mozilla/5.0 (Linux; Android 10; K) Chrome/140.0.0.0 Mobile Safari/537.36";
    const tablet = "Mozilla/5.0 (Linux; Android 10; K) Chrome/140.0.0.0 Safari/537.36";

    expect(androidFormOf({ navigator: { userAgent: phone } })).toBe("phone");
    expect(androidFormOf({ navigator: { userAgent: tablet } })).toBe("tablet");
  });

  it("reads the shape from the screen where Samsung Internet asks for the desktop site", () => {
    const samsung = { userAgent: SAMSUNG_DESKTOP_SITE };

    expect(androidFormOf({ navigator: samsung, screen: PHONE_SCREEN })).toBe("phone");
    expect(androidFormOf({ navigator: samsung, screen: TABLET_SCREEN })).toBe("tablet");
    expect(androidFormOf({ navigator: samsung })).toBe("phone");
  });

  it("knows another browser asking for the desktop site by its platform or its client hint", () => {
    expect(
      androidFormOf({
        navigator: { userAgent: CHROME_DESKTOP_SITE, platform: "Linux armv81" },
        screen: PHONE_SCREEN,
      }),
    ).toBe("phone");
    expect(
      androidFormOf({
        navigator: {
          userAgent: CHROME_DESKTOP_SITE,
          platform: "Linux x86_64",
          userAgentData: { platform: "Android" },
        },
        screen: PHONE_SCREEN,
      }),
    ).toBe("phone");
  });

  it("keeps a phone a phone once it shows on a monitor", () => {
    const { store } = aFakePlatform();
    const navigator = { userAgent: SAMSUNG_DESKTOP_SITE };
    const monitor = { width: 1920, height: 1080 };

    expect(androidFormOf({ navigator, screen: PHONE_SCREEN }, store)).toBe("phone");
    expect(androidFormOf({ navigator, screen: monitor }, store)).toBe("phone");
  });

  it("keeps nothing in mind for a tablet or a Linux computer", () => {
    const { store } = aFakePlatform();
    const tablet = { navigator: { userAgent: SAMSUNG_DESKTOP_SITE }, screen: TABLET_SCREEN };

    expect(androidFormOf(tablet, store)).toBe("tablet");
    expect(androidFormOf(tablet, store)).toBe("tablet");
    expect(
      androidFormOf(
        { navigator: { userAgent: CHROME_DESKTOP_SITE, platform: "Linux x86_64" } },
        store,
      ),
    ).toBeNull();
    expect(androidFormOf(tablet, store)).toBe("tablet");
  });

  it("says nothing for a Linux computer or a television", () => {
    expect(
      androidFormOf({
        navigator: {
          userAgent: CHROME_DESKTOP_SITE,
          platform: "Linux x86_64",
          userAgentData: { platform: "Linux" },
        },
      }),
    ).toBeNull();
    expect(
      androidFormOf({
        navigator: {
          userAgent: "Mozilla/5.0 (Linux; Android 11; VIDAA/6.0(Hisense;SmartTV)) Chrome/88.0",
        },
      }),
    ).toBeNull();
  });
});
