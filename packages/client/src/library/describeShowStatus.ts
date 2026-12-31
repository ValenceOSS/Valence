import { t } from "@ValenceI18n/t";

type ShowStatusKind = "returning" | "production" | "planned" | "ended" | "cancelled";

type ShowStatusTone = "success" | "busy" | "accent" | "quiet" | "danger";

type ShowStatusLook = { kind: ShowStatusKind; label: string; tone: ShowStatusTone };

const LOOKS: Readonly<Record<string, ShowStatusLook>> = {
  "returning series": {
    kind: "returning",
    label: t("screens.showStatusBadge.returning"),
    tone: "success",
  },
  "in production": {
    kind: "production",
    label: t("screens.showStatusBadge.inProduction"),
    tone: "busy",
  },
  planned: { kind: "planned", label: t("screens.showStatusBadge.planned"), tone: "accent" },
  pilot: { kind: "planned", label: t("screens.showStatusBadge.pilot"), tone: "accent" },
  ended: { kind: "ended", label: t("common.ended"), tone: "quiet" },
  canceled: { kind: "cancelled", label: t("screens.showStatusBadge.cancelled"), tone: "danger" },
  cancelled: { kind: "cancelled", label: t("screens.showStatusBadge.cancelled"), tone: "danger" },
};

/**
 * How a programme's status is shown, the same on every client: what it is called in Valence's own
 * words, how loudly it is coloured, and which kind it is, so each client can mark it with its own
 * icon — or nothing where the catalogue said something Valence does not know.
 *
 * @param status - The status as the catalogue gives it, such as Returning Series.
 * @returns How to show it, or nothing for a status Valence does not know.
 */
const describeShowStatus = (status: string): ShowStatusLook | null =>
  LOOKS[status.trim().toLowerCase()] ?? null;

export type { ShowStatusKind, ShowStatusLook, ShowStatusTone };

export { describeShowStatus };
