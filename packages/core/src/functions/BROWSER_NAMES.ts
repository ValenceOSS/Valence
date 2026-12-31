import type { Browser } from "@ValenceContracts/schemas/Browser";
import { t } from "@ValenceI18n/t";

const BROWSER_NAMES: Readonly<Record<Browser, string>> = {
  chrome: t("common.chrome"),
  chromium: t("common.chromium"),
  edge: t("common.edge"),
  opera: t("common.opera"),
  brave: t("common.brave"),
  vivaldi: t("common.vivaldi"),
  samsungInternet: t("common.samsungInternet"),
  yandex: t("common.yandexBrowser"),
  duckDuckGo: t("common.duckDuckGo"),
  firefox: t("common.firefox"),
  safari: t("common.safari"),
};

export { BROWSER_NAMES };
