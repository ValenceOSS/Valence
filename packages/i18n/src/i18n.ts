import i18next from "i18next";
import type { i18n as I18n } from "i18next";
import English from "@ValenceI18n/locales/en.json";
import { GAP_FILLER } from "@ValenceI18n/GAP_FILLER";
import { STOPS } from "@ValenceI18n/STOPS";

const i18n: I18n = i18next.createInstance();

void i18n
  .use(GAP_FILLER)
  .use(STOPS)
  .init({
    lng: "en",
    fallbackLng: "en",
    initAsync: false,
    resources: { en: { translation: English } },
    keySeparator: false,
    nsSeparator: false,
    pluralSeparator: ".",
    postProcess: [STOPS.name],
    interpolation: {
      prefix: "{",
      suffix: "}",
      escapeValue: false,
      alwaysFormat: true,
    },
  });

export { i18n };
