import type { StatusTone } from "@ValenceClient/status/StatusTone";
import { t } from "@ValenceI18n/t";

const STATUS_LOOK = {
  queued: { label: t("common.queued"), tone: "waiting" },
  working: { label: t("common.inProgress"), tone: "busy" },
  attention: { label: t("common.needsAttention"), tone: "warning" },
  done: { label: t("common.done"), tone: "success" },
  failed: { label: t("common.failed"), tone: "danger" },
  stopped: { label: t("common.stopped"), tone: "ended" },
} as const satisfies Record<string, { label: string; tone: StatusTone }>;

export { STATUS_LOOK };
