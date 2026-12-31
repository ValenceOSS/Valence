import { describe, expect, it } from "vitest";
import { isAndroidAsAComputer } from "@ValenceCore/functions/isAndroidAsAComputer";

const CHROME_ON_LINUX =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";

const SAMSUNG_DESKTOP_SITE =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/28.0 Chrome/130.0.0.0 Safari/537.36";

describe("isAndroidAsAComputer", () => {
  it("knows Samsung Internet asking for the desktop site from its user agent alone", () => {
    expect(isAndroidAsAComputer(SAMSUNG_DESKTOP_SITE)).toBe(true);
  });

  it("knows another browser on Android by the platform its page reads", () => {
    expect(
      isAndroidAsAComputer(
        "Mozilla/5.0 (X11; Linux x86_64; rv:162.0) Gecko/20100101 Firefox/162.0",
        ["Linux armv81"],
      ),
    ).toBe(true);
    expect(isAndroidAsAComputer(CHROME_ON_LINUX, ["Linux armv81"])).toBe(true);
    expect(isAndroidAsAComputer(CHROME_ON_LINUX, ["Linux x86_64", "Android"])).toBe(true);
  });

  it("keeps a Linux computer one", () => {
    expect(isAndroidAsAComputer(CHROME_ON_LINUX)).toBe(false);
    expect(isAndroidAsAComputer(CHROME_ON_LINUX, ["Linux x86_64", "Linux"])).toBe(false);
    expect(
      isAndroidAsAComputer("Mozilla/5.0 (X11; Linux aarch64; rv:140.0) Firefox/140.0", [
        "Linux aarch64",
      ]),
    ).toBe(false);
  });

  it("leaves alone Samsung Internet on Windows, on a television, and where it says Android", () => {
    expect(
      isAndroidAsAComputer(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) SamsungBrowser/29.0 Chrome/136.0 Safari/537.36",
      ),
    ).toBe(false);
    expect(
      isAndroidAsAComputer(
        "Mozilla/5.0 (SMART-TV; Linux; Tizen 8.0) SamsungBrowser/7.4 Chrome/108.0 TV Safari/537.36",
      ),
    ).toBe(false);
    expect(
      isAndroidAsAComputer(
        "Mozilla/5.0 (Linux; Android 10; K) SamsungBrowser/28.0 Chrome/130.0 Mobile Safari/537.36",
      ),
    ).toBe(false);
  });
});
