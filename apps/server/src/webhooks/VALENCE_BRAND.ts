import { t } from "@ValenceI18n/t";
import type { WebhookBrand } from "@ValenceServer/webhooks/WebhookBrand";

const VALENCE_BRAND: WebhookBrand = {
  name: t("common.valence"),
  url: null,
  iconUrl: null,
  accent: null,
};

export { VALENCE_BRAND };
