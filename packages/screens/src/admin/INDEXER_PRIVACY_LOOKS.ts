import { t } from "@ValenceI18n/t";
import type { BadgeTone } from "@ValenceLabs/core/components/Badge/Badge.types";
import type { IndexerPrivacy } from "@ValenceContracts/schemas/IndexerDefinition";

const INDEXER_PRIVACY_LOOKS: Readonly<Record<IndexerPrivacy, { label: string; tone: BadgeTone }>> =
  {
    public: { label: t("screens.adminArea.indexerCatalogueDialog.public"), tone: "success" },
    "semi-private": { label: t("screens.admin.indexerPrivacy.semiPrivate"), tone: "warning" },
    private: { label: t("screens.adminArea.indexerCatalogueDialog.private"), tone: "warning" },
  };

export { INDEXER_PRIVACY_LOOKS };
