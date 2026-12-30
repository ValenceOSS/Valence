import type { ChartTone } from "@ValenceLabs/graphs/components/Chart/Chart.types";

const TONE_COLOURS: Record<ChartTone, string> = {
  accent: "var(--color-accent)",
  success: "var(--color-success)",
  info: "var(--color-info)",
  warning: "var(--color-warning)",
  attention: "var(--color-attention)",
  error: "var(--color-error)",
  quiet: "var(--color-muted)",
};

export { TONE_COLOURS };
