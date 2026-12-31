import { cn } from '@ValenceLabs/core/functions/cn';
import type { OnColourProps } from '@ValenceLabs/core/components/OnColour/OnColour.types';

/**
 * Lays controls over a colour or a picture rather than the page. Words on the colour turn white;
 * fields, cards, alerts and buttons are near-solid white with dark words in the light theme and
 * see-through black with white words in the dark one, and what is chosen is marked in the theme's
 * own primary colour.
 *
 * @param children - The controls laid over the colour.
 * @param className - Extra classes for the caller's own layout.
 */
const OnColour = ({ children, className }: OnColourProps) => (
  <div
    data-on-colour=""
    className={cn(
      'v-on-colour [--ghost:light-dark(color-mix(in_oklab,var(--color-white)_92%,transparent),color-mix(in_oklab,var(--color-black)_30%,transparent))] [--ghost-hover:light-dark(var(--color-white),color-mix(in_oklab,var(--color-black)_42%,transparent))] [--ghost-track:color-mix(in_oklab,var(--color-black)_30%,transparent)] [--ghost-mark:var(--color-primary)] [--ghost-mark-on:var(--color-on-primary)] [--ghost-ink:light-dark(var(--color-ink),var(--color-cloud))] [--ghost-ink-muted:light-dark(color-mix(in_oklab,var(--color-ink)_62%,transparent),color-mix(in_oklab,var(--color-cloud)_72%,transparent))] [--color-field:var(--ghost)] [--color-raised:var(--ghost)] [--color-wash:var(--ghost)] [--color-wash-hover:var(--ghost-hover)] [--color-panel-card:light-dark(var(--ghost),transparent)] [--card-fill:light-dark(var(--ghost),transparent)] [--card-raised-shadow:none] [--color-line:light-dark(color-mix(in_oklab,var(--color-black)_10%,transparent),color-mix(in_oklab,var(--color-white)_12%,transparent))] [--color-border:var(--color-line)] [--color-text:var(--color-cloud)] [--color-muted:color-mix(in_oklab,var(--color-cloud)_72%,transparent)] [--color-text-muted:var(--color-muted)] [--color-primary:light-dark(var(--color-ink),var(--color-cloud))] [--color-on-primary:light-dark(var(--color-white),var(--color-void))] [&_:is(.v-card,.v-input,.v-input-group,.v-select,.v-alert,.v-toggle-group,.v-btn,.v-badge,.v-choice-tile,.v-editable-list,.v-radio-card)]:[--color-text:var(--ghost-ink)] [&_:is(.v-card,.v-input,.v-input-group,.v-select,.v-alert,.v-toggle-group,.v-btn,.v-badge,.v-choice-tile,.v-editable-list,.v-radio-card)]:[--color-muted:var(--ghost-ink-muted)] [&_:is(.v-card,.v-input,.v-input-group,.v-select,.v-alert,.v-toggle-group,.v-btn,.v-badge,.v-choice-tile,.v-editable-list,.v-radio-card)]:[--color-text-muted:var(--ghost-ink-muted)] text-text',
      className,
    )}
  >
    {children}
  </div>
);

OnColour.displayName = 'OnColour';

export { OnColour };
