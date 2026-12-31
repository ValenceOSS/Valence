import { motion, useReducedMotionConfig } from "motion/react";
import { cn } from "@ValenceUI/cn";
import type { DownloadCardProps } from "@ValenceLanding/components/DownloadsPage/components/DownloadSection/components/DownloadCard/DownloadCard.types";

const TONES = {
  back: "bg-[var(--home-back)]",
  grey: "bg-[var(--home-features)]",
  light:
    "bg-[var(--home-light)] text-[var(--home-ink)] [--color-border:color-mix(in_oklab,var(--home-ink)_16%,transparent)] [--color-text-muted:color-mix(in_oklab,var(--home-ink)_62%,transparent)] [--color-text:var(--home-ink)] [--surface-active:color-mix(in_oklab,var(--home-ink)_14%,transparent)] [--surface-hover:color-mix(in_oklab,var(--home-ink)_7%,transparent)] [--surface-line:color-mix(in_oklab,var(--home-ink)_16%,transparent)]",
} as const;

/**
 * One of the places Valence is got from, as a full-width band of the downloads page on the home page's grounds: its mark and name as a section heading with a line on what it is beneath, anything set across from the heading, then whatever there is to fetch, rising in gently as it scrolls into view.
 *
 * @param title - Its name.
 * @param description - One line on what it is.
 * @param mark - The mark drawn beside its name.
 * @param tone - Which of the home page's grounds it sits on.
 * @param aside - Anything set across from the heading.
 * @param children - What it offers.
 */
const DownloadCard = ({
  title,
  description,
  mark,
  tone = "back",
  aside,
  children,
}: DownloadCardProps) => {
  const isStill = useReducedMotionConfig() === true;

  return (
    <article aria-label={title} className={cn("text-text", TONES[tone])}>
      <motion.div
        initial={isStill ? false : { opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.5, ease: [0.23, 1, 0.32, 1] }}
        className="flex flex-col gap-8 p-6 sm:p-8"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-2">
            <h2 className="flex items-center gap-3 text-balance text-3xl font-semibold leading-[1.05] tracking-[-0.03em] sm:text-4xl">
              <span className="flex shrink-0 text-text-muted">{mark}</span>
              {title}
            </h2>
            <p className="max-w-2xl text-pretty text-[0.9375rem] text-text-muted">{description}</p>
          </div>
          {aside}
        </div>

        {children}
      </motion.div>
    </article>
  );
};

DownloadCard.displayName = "DownloadCard";

export { DownloadCard };
