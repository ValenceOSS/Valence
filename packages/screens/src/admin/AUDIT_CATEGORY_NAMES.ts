import type { AuditCategory } from "@ValenceContracts/schemas/Audit";
import { t } from "@ValenceI18n/t";

const AUDIT_CATEGORY_NAMES: Readonly<Record<AuditCategory, string>> = {
  auth: t("screens.admin.auditCategoryNames.auth"),
  account: t("common.accounts"),
  profile: t("common.profiles"),
  role: t("common.roles"),
  library: t("common.libraries"),
  media: t("screens.adminArea.cataloguePanel.titles"),
  files: t("common.files"),
  request: t("common.requests"),
  share: t("common.sharedLinks"),
  stream: t("screens.admin.auditCategoryNames.stream"),
  job: t("common.jobs"),
  settings: t("common.settings"),
  plugin: t("common.plugins"),
  webhook: t("common.webhooks"),
  backup: t("screens.adminArea.adminSections.backups"),
};

export { AUDIT_CATEGORY_NAMES };
