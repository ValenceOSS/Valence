import { cn } from "@ValenceUI/cn";
import type { MetricsSectionProps } from "@ValenceMetrics/components/MetricsSection/MetricsSection.types";

/**
 * A full-width band of a statistics page, set like a section of getvalence.app's home page: the
 * same edges, a large heading with a muted line beneath, and what it holds below, on the page's
 * ground or the grey one so bands alternate.
 *
 * @param id - The heading's id, which names the band.
 * @param title - The band's heading.
 * @param description - A line beneath the heading.
 * @param ground - Which ground the band sits on.
 * @param children - What the band holds.
 */
const MetricsSection = ({
  id,
  title,
  description,
  ground = "back",
  children,
}: MetricsSectionProps) => (
  <section
    aria-labelledby={id}
    className={cn(
      "flex flex-col gap-8 p-6 sm:p-8",
      ground === "features" ? "bg-[var(--home-features)]" : "bg-[var(--home-back)]",
    )}
  >
    <div className="flex flex-col gap-2">
      <h2
        id={id}
        className="text-3xl font-semibold leading-[1.05] tracking-[-0.03em] text-text sm:text-4xl"
      >
        {title}
      </h2>

      {description === undefined ? null : (
        <p className="text-[0.9375rem] text-text-muted">{description}</p>
      )}
    </div>

    {children}
  </section>
);

MetricsSection.displayName = "MetricsSection";

export { MetricsSection };
