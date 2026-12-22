import type { BadgeTone } from '@ValenceLabs/core/components/Badge/Badge.types';

const QUIET_BAR = { bar: 'bg-text/10 ring-text/20', out: 'bg-text/70', coming: 'border-text/70' };

const BAR_LOOKS: Partial<Record<BadgeTone, { bar: string; out: string; coming: string }>> = {
  quiet: QUIET_BAR,
  success: { bar: 'bg-success/25 ring-success/50', out: 'bg-success', coming: 'border-success' },
  working: { bar: 'bg-busy/25 ring-busy/50', out: 'bg-busy', coming: 'border-busy' },
  info: { bar: 'bg-info/25 ring-info/50', out: 'bg-info', coming: 'border-info' },
  warning: { bar: 'bg-warning/25 ring-warning/50', out: 'bg-warning', coming: 'border-warning' },
  accent: { bar: 'bg-accent/25 ring-accent/50', out: 'bg-accent', coming: 'border-accent' },
};

export { BAR_LOOKS, QUIET_BAR };
