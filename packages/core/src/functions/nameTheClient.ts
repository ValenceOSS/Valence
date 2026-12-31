import type {
  DeviceIdentity,
  DeviceSystem,
  InAppBrowser,
} from "@ValenceContracts/schemas/DeviceIdentity";
import { BROWSER_NAMES } from "@ValenceCore/functions/BROWSER_NAMES";
import { nameTheSystem } from "@ValenceCore/functions/nameTheSystem";
import type { Message } from "@ValenceI18n/MessageSchema";
import { t } from "@ValenceI18n/t";
import { toMessage } from "@ValenceI18n/toMessage";
import { verbatimMessage } from "@ValenceI18n/verbatimMessage";

/* oxlint-disable valence/no-hard-coded-strings -- apps' own product names, which are not translated */
const APP_NAMES: Readonly<Record<Exclude<InAppBrowser, "unnamed">, string>> = {
  facebook: "Facebook",
  messenger: "Messenger",
  instagram: "Instagram",
  whatsapp: "WhatsApp",
  tiktok: "TikTok",
  snapchat: "Snapchat",
  linkedin: "LinkedIn",
  line: "LINE",
  pinterest: "Pinterest",
};
/* oxlint-enable valence/no-hard-coded-strings */

const TELEVISION_BROWSERS: ReadonlySet<DeviceSystem> = new Set(["webos", "tizen"]);

/**
 * The name one of Valence's own apps is made for: the television it runs on rather than the system
 * underneath it, since nobody calls an Apple TV app a tvOS one.
 *
 * @param system - The system the app runs on.
 * @returns What the app is for.
 */
const madeFor = (system: DeviceSystem): string => {
  if (system === "tvos") {
    return t("common.appleTV");
  }

  return system === "fireOs" ? t("common.fireTV") : nameTheSystem(system);
};

/**
 * What a browser is called: by the app it lives inside where it is an app's own, by its own name
 * where it is one this knows, and as unknown where it is neither.
 *
 * @param identity - What the device is.
 * @param system - The name of the system it runs on, where it is known.
 * @returns The browser's name.
 */
const nameTheBrowser = (identity: DeviceIdentity, system: string | null): Message => {
  if (identity.inApp === "unnamed") {
    return system === null
      ? toMessage("core.nameTheClient.inAppBrowser")
      : toMessage("core.nameTheClient.inAppBrowserOn", { system });
  }

  if (identity.inApp !== null) {
    const app = APP_NAMES[identity.inApp];

    return system === null
      ? toMessage("core.nameTheClient.appsInAppBrowser", { app })
      : toMessage("core.nameTheClient.appsInAppBrowserOn", { app, system });
  }

  if (identity.browser === null) {
    return system === null
      ? toMessage("core.nameTheClient.unknownBrowser")
      : toMessage("core.nameTheClient.unknownBrowserOn", { system });
  }

  const browser = BROWSER_NAMES[identity.browser];

  return system === null
    ? verbatimMessage(browser)
    : toMessage("core.nameTheClient.browserOn", { browser, system });
};

/**
 * What a device is reaching Valence through, said under its name: one of Valence's own apps by the
 * system it is made for, Valence's add-on for Kodi as Kodi, Valence opened from a home screen as the
 * web app, a television's browser as that, and any other browser by its name and the system it runs
 * on.
 *
 * @param identity - What the device is.
 * @returns What it reaches Valence through.
 */
const nameTheClient = (identity: DeviceIdentity): Message => {
  if (identity.app === "kodi") {
    return identity.system === null
      ? toMessage("core.nameTheClient.kodi")
      : toMessage("core.nameTheClient.kodiOn", { system: madeFor(identity.system) });
  }

  const isTelevisionBrowser =
    (identity.system !== null && TELEVISION_BROWSERS.has(identity.system)) ||
    (identity.system === null && identity.form === "tv" && identity.app !== "tv");

  if (isTelevisionBrowser) {
    return toMessage("core.nameTheClient.tvBrowser");
  }

  if (identity.app === "phone" || identity.app === "tv" || identity.app === "desktop") {
    return identity.system === null
      ? toMessage("core.nameTheClient.theValenceApp")
      : toMessage("common.valenceForSystem", { system: madeFor(identity.system) });
  }

  const system = identity.system === null ? null : nameTheSystem(identity.system);

  if (identity.app === "webApp") {
    return system === null
      ? toMessage("core.nameTheClient.valenceWebApp")
      : toMessage("core.nameTheClient.valenceWebAppOn", { system });
  }

  return nameTheBrowser(identity, system);
};

export { nameTheClient };
