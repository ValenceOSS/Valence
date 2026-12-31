import { ON_GREY } from "@ValenceLanding/tokens/ON_GREY";
import { cn } from "@ValenceUI/cn";
import type { BrandSectionProps } from "@ValenceLanding/components/BrandPage/components/BrandSection/BrandSection.types";

const TONES = {
  back: "bg-[var(--home-back)] [--brand-tile:var(--home-card)]",
  grey: cn(
    ON_GREY,
    "bg-[var(--home-features)] [--brand-tile:color-mix(in_oklab,var(--color-on-scrim)_8%,transparent)]",
  ),
  light:
    "bg-[var(--home-light)] text-[var(--home-ink)] [--brand-tile:color-mix(in_oklab,var(--home-ink)_6%,transparent)] [--color-border:color-mix(in_oklab,var(--home-ink)_16%,transparent)] [--color-text-muted:color-mix(in_oklab,var(--home-ink)_60%,transparent)] [--color-text:var(--home-ink)] [--surface-active:color-mix(in_oklab,var(--home-ink)_14%,transparent)] [--surface-hover:color-mix(in_oklab,var(--home-ink)_8%,transparent)] [--surface-line:color-mix(in_oklab,var(--home-ink)_12%,transparent)]",
} as const;

/**
 * One part of the brand page as a full-width band on the home page's dark, grey or light ground: a title and a line saying what the part is for, anything to download beside them, and the part itself beneath.
 *
 * @param id - Where a link can jump to it.
 * @param tone - Which of the home page's grounds the band sits on.
 * @param actions - What can be downloaded from it, set beside the title on a wide screen.
 */
const BrandSection = ({ id, title, text, tone = "back", actions, children }: BrandSectionProps) => (
  <section
    id={id}
    aria-label={title}
    className={cn("flex scroll-mt-28 flex-col gap-8 p-6 sm:p-8", TONES[tone])}
  >
    <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="flex max-w-3xl flex-col gap-2">
        <h2 className="text-balance text-3xl font-semibold leading-[1.05] tracking-[-0.03em] text-text sm:text-4xl">
          {title}
        </h2>
        <p className="text-pretty text-[0.9375rem] leading-relaxed text-text-muted">{text}</p>
      </div>
      {actions === undefined ? null : <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
    {children}
  </section>
);

BrandSection.displayName = "BrandSection";

export { BrandSection };
