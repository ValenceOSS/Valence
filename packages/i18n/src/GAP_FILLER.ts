import type { FormatterModule } from "i18next";
import { fillValue } from "@ValenceI18n/fillValue";

const GAP_FILLER: FormatterModule = {
  type: "formatter",
  init: () => undefined,
  add: () => undefined,
  addCached: () => undefined,
  format: fillValue,
};

export { GAP_FILLER };
