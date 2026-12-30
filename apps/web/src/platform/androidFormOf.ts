import type { DeviceForm } from "@ValenceContracts/schemas/DeviceIdentity";
import type { DeviceStore } from "@ValenceClient/platform/Platform.types";
import { isAndroidAsAComputer } from "@ValenceCore/functions/isAndroidAsAComputer";
import { systemOf } from "@ValenceCore/functions/systemOf";
import { tvBrowserOf } from "@ValenceCore/functions/tvBrowserOf";

type AndroidPage = {
  navigator: {
    userAgent: string;
    platform?: string;
    userAgentData?: { platform?: string } | undefined;
  };
  screen?: { width: number; height: number };
};

const NARROWEST_TABLET = 600;

const KEY = "valence.isAPhone";

/**
 * The shape an Android device shows itself in now. Its user agent says, unless the page asks for the
 * desktop site, when the device calls itself a Linux computer and the short side of its screen says
 * instead: Android itself calls anything 600 across or more a tablet.
 *
 * @param page - The page.
 * @returns The shape, or nothing where the page is not on an Android phone or tablet.
 */
const formNow = ({ navigator, screen }: AndroidPage): DeviceForm | null => {
  const { userAgent, platform = "", userAgentData } = navigator;

  if (isAndroidAsAComputer(userAgent, [platform, userAgentData?.platform ?? ""])) {
    return screen !== undefined && Math.min(screen.width, screen.height) >= NARROWEST_TABLET
      ? "tablet"
      : "phone";
  }

  const seen = tvBrowserOf(userAgent) === null ? systemOf(userAgent) : null;

  return seen?.system === "android" ? seen.form : null;
};

/**
 * Whether the Android device a page is open on is a phone or a tablet. A browser that has once been on
 * a phone is kept in mind as on one, so a phone showing on a monitor, or a folding one opened out, is
 * still the phone it was rather than a tablet.
 *
 * @param page - The page.
 * @param store - Where this device keeps what it remembers, where there is anywhere.
 * @returns The shape, or nothing where the page is not on an Android phone or tablet.
 */
const androidFormOf = (page: AndroidPage, store?: DeviceStore): DeviceForm | null => {
  const form = formNow(page);

  if (form === null || store === undefined) {
    return form;
  }

  if (store.read(KEY) === "true") {
    return "phone";
  }

  if (form === "phone") {
    store.write(KEY, "true");
  }

  return form;
};

export type { AndroidPage };

export { androidFormOf };
