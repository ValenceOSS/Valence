import { useEffect, useState } from "react";
import { useQueries } from "@tanstack/react-query";
import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import { Info as InfoIcon } from "@keyline-icons/react";
import {
  CircleCheck as CircleCheckIcon,
  Clock as ClockIcon,
  Plus as PlusIcon,
} from "@keyline-icons/react/fill";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Pagination } from "@ValenceLabs/core/components/Pagination/Pagination";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import { askingOf } from "@ValenceScreens/requests/askingOf";
import { TitleLogo } from "@ValenceScreens/components/TitleLogo/TitleLogo";
import type { DiscoverHeroProps } from "@ValenceScreens/components/RequestsPage/components/DiscoverHero/DiscoverHero.types";
import { t } from "@ValenceI18n/t";

const ROTATE_AFTER_MILLISECONDS = 9000;

const LINES = { hidden: {}, shown: { transition: { staggerChildren: 0.06 } } };

const RISE = { type: "spring", duration: 0.5, bounce: 0.2 } as const;

const LOGO_BOX =
  "max-h-[calc(22*var(--app-svh,1svh))] w-auto max-w-[min(76vw,36rem)] object-contain object-left";

/**
 * The top of Discover, as Home's hero is the top of the library: the titles trending this week,
 * each over its backdrop with its title logo, what it is and whether it is here or asked for, to
 * request or read more about, moving on by itself and by its dots.
 *
 * @param titles - The titles trending, the first few of which it shows.
 * @param onAsk - Told the title to open, as its address names it.
 * @param rotateAfterMilliseconds - How long each title holds the screen.
 */
const DiscoverHero = ({
  titles,
  onAsk,
  rotateAfterMilliseconds = ROTATE_AFTER_MILLISECONDS,
}: DiscoverHeroProps) => {
  const prefersReducedMotion = useReducedMotionConfig();
  const line = {
    hidden: { opacity: 0, y: prefersReducedMotion === true ? 0 : 14 },
    shown: {
      opacity: 1,
      y: 0,
      transition: prefersReducedMotion === true ? { duration: 0.2 } : RISE,
    },
  };
  const [at, setAt] = useState(0);
  const [unlettered, setUnlettered] = useState<ReadonlySet<string>>(new Set());
  const described = useQueries({
    queries: titles.map((title) => requestsQueries.askable(title.kind, title.id)),
  });
  const shown = described.flatMap((one) =>
    one.data === undefined || one.data.backdropUrl === null ? [] : [one.data],
  );
  const featured = shown[at % Math.max(shown.length, 1)];

  useEffect(() => {
    if (shown.length < 2 || rotateAfterMilliseconds <= 0) {
      return undefined;
    }

    const timer = setTimeout(() => {
      setAt((now) => now + 1);
    }, rotateAfterMilliseconds);

    return () => {
      clearTimeout(timer);
    };
  }, [at, shown.length, rotateAfterMilliseconds]);

  if (featured === undefined) {
    return null;
  }

  const { status } = featured.standing;
  const key = `${featured.kind}:${featured.id}`;
  const logo = featured.logoUrl ?? null;
  const facts = [
    featured.year?.toString() ?? null,
    featured.genres.slice(0, 2).join(", ") || null,
  ].filter((fact) => fact !== null);

  return (
    <section className="relative flex h-[min(calc(64*var(--app-svh,1svh)),44rem)] min-h-[26rem] flex-col justify-end overflow-hidden rounded-[calc(28px*var(--round))] bg-wash ring-1 ring-border">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.img
          key={key}
          alt=""
          src={featured.backdropUrl ?? ""}
          initial={{ opacity: 0, scale: prefersReducedMotion === true ? 1 : 1.06 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion === true ? 0.2 : 1.1, ease: "easeOut" }}
          className="absolute inset-0 size-full object-cover"
        />
      </AnimatePresence>

      <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-void/85 via-void/35 to-transparent" />
      <div className="pointer-events-none absolute inset-0 bg-linear-to-r from-void/60 via-transparent to-transparent" />

      <motion.div
        key={key}
        variants={LINES}
        initial="hidden"
        animate="shown"
        className="relative flex flex-col gap-4 self-start px-6 pb-10 pt-24 sm:px-12 sm:pb-14"
      >
        <motion.span variants={line} className="text-sm font-medium text-cloud/80">
          {featured.kind === "film"
            ? t("screens.requestsPage.discoverHero.trendingFilmThisWeek")
            : t("screens.requestsPage.discoverHero.trendingSeriesThisWeek")}
        </motion.span>

        <motion.h1
          variants={line}
          className={
            logo !== null && !unlettered.has(key)
              ? "flex"
              : "max-w-[16ch] text-[clamp(2.75rem,5.5vw,5.5rem)] font-semibold leading-[0.95] tracking-[-0.035em] text-cloud"
          }
        >
          {logo !== null && !unlettered.has(key) ? (
            <TitleLogo
              src={logo}
              alt={featured.title}
              className={LOGO_BOX}
              onError={() => {
                setUnlettered((known) => new Set(known).add(key));
              }}
            />
          ) : (
            featured.title
          )}
        </motion.h1>

        <motion.p
          variants={line}
          className="flex flex-wrap items-center gap-2 text-base text-cloud/90"
        >
          {facts.map((fact, index) => (
            <span key={fact} className="flex items-center gap-2">
              {index === 0 ? null : <span aria-hidden>·</span>}
              {fact}
            </span>
          ))}
          {status === "askable" ? null : (
            <Badge
              tone="overlay"
              icon={status === "library" ? CircleCheckIcon : ClockIcon}
              className="ms-2"
            >
              {status === "library" ? t("common.inTheLibrary") : t("common.requested")}
            </Badge>
          )}
        </motion.p>

        {featured.overview === null ? null : (
          <motion.p
            variants={line}
            className="line-clamp-3 max-w-[56ch] text-lg leading-relaxed text-cloud/90 drop-shadow-[var(--shadow-legible-tight)]"
          >
            {featured.overview}
          </motion.p>
        )}

        <motion.div variants={line} className="flex flex-wrap items-center gap-3 pt-3">
          {status === "askable" ? (
            <Button
              variant="primary"
              size="lg"
              icon={PlusIcon}
              onClick={() => {
                onAsk(askingOf(featured));
              }}
            >
              {t("common.request")}
            </Button>
          ) : null}
          <Button
            variant="glass"
            size="lg"
            icon={InfoIcon}
            onClick={() => {
              onAsk(askingOf(featured));
            }}
          >
            {t("common.moreInfo")}
          </Button>
        </motion.div>
      </motion.div>

      {shown.length < 2 ? null : (
        <Pagination
          look="dots"
          count={shown.length}
          page={at % shown.length}
          names={shown.map((one) => one.title)}
          label={t("screens.requestsPage.discoverHero.trendingTitles")}
          tone="overlay"
          onPageChange={setAt}
          className="mb-8 me-6 self-end sm:absolute sm:bottom-14 sm:end-12 sm:mb-0 sm:me-0"
        />
      )}
    </section>
  );
};

DiscoverHero.displayName = "DiscoverHero";

export { DiscoverHero };
