import { cn } from "@ValenceLabs/core/functions/cn";
import { ChevronLeft, ChevronRight } from "@keyline-icons/react";
import { Children, useEffect, useLayoutEffect, useRef, useState, type UIEvent } from "react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ButtonGroup } from "@ValenceLabs/core/components/ButtonGroup/ButtonGroup";
import { Link } from "@ValenceLabs/core/components/Link/Link";
import { Pagination } from "@ValenceLabs/core/components/Pagination/Pagination";
import { BOUNCE } from "@ValenceLabs/core/components/Rail/BOUNCE";
import type { RailProps } from "@ValenceLabs/core/components/Rail/Rail.types";
import { reduced } from "@ValenceLabs/core/animations/reduced";

const BATCH = 24;
const LEAD_SCREENS = 2;
const RISE = 18;
const POP = 0.92;
const STAGGER_STEP = 45;
const STAGGER_CEILING = 420;
const HEADING_LEAD = 60;
const STILL = { duration: 180, easing: "ease-out" };
const SCROLL_FRACTION = 0.85;

/** How far one turn moves the row: as many whole cards as fit, so every page lands on whole cards and the front of the next one shows past the edge. */
const stepOf = (track: HTMLElement): number => {
  const first = track.firstElementChild;
  if (!(first instanceof HTMLElement) || first.offsetWidth === 0)
    return Math.max(1, track.clientWidth * SCROLL_FRACTION);
  const style = getComputedStyle(track);
  const gap = Number.parseFloat(style.columnGap) || 0;
  const card = first.offsetWidth + gap;
  return Math.max(1, Math.max(1, Math.floor((track.clientWidth + gap) / card)) * card);
};

/** Plays a card into the row: rising from a little smaller on the app's bouncy spring, each just after the one before, or only fading in for someone who asked for less motion. */
const arrive = (el: HTMLElement, index: number, heading: boolean) => {
  const delay = Math.min(index * STAGGER_STEP, STAGGER_CEILING);
  if (reduced()) {
    el.animate([{ opacity: 0 }, { opacity: 1 }], { ...STILL, delay, fill: "backwards" });
    return;
  }
  const from = heading
    ? { opacity: 0, transform: `translateY(${RISE}px)` }
    : { opacity: 0, transform: `translateY(${RISE}px) scale(${POP})` };
  el.animate([from, { opacity: 1, transform: "none" }], {
    duration: BOUNCE.duration,
    easing: BOUNCE.easing,
    delay: heading ? 0 : HEADING_LEAD + delay,
    fill: "backwards",
  });
};

/** One titled row of a library that scrolls sideways rather than wrapping, turned a page of whole cards at a time by arrows beside its title or by dots under it, landing the first time it comes into view with its heading first and its cards one after another. */
const Rail = ({
  title,
  children,
  count,
  about,
  tag,
  action,
  href,
  onOpen,
  cards = "wide",
  turns = "arrows",
  look = "title",
  titleHidden = false,
  turnLabels,
  className,
}: RailProps) => {
  const every = Children.toArray(children);
  const [drawn, setDrawn] = useState(BATCH);
  const shown = every.length > drawn ? every.slice(0, drawn) : every;
  const trackRef = useRef<HTMLUListElement>(null);
  const headRef = useRef<HTMLElement>(null);
  const [pages, setPages] = useState({ count: 1, at: 0 });
  const [ends, setEnds] = useState({ start: true, end: true });
  const [arrived, setArrived] = useState(false);
  const played = useRef(new WeakSet<Element>());

  const measure = () => {
    const track = trackRef.current;
    if (track === null) return;
    const step = stepOf(track);
    const beyond = Math.max(0, track.scrollWidth - track.clientWidth);
    const left = Math.abs(track.scrollLeft);
    const found = { count: Math.max(1, Math.ceil(beyond / step) + 1), at: Math.round(left / step) };
    setPages((now) => (now.count === found.count && now.at === found.at ? now : found));
    setEnds((now) => {
      const next = { start: left <= 1, end: left >= beyond - 1 };
      return now.start === next.start && now.end === next.end ? now : next;
    });
  };

  const scrollTo = (page: number) => {
    const track = trackRef.current;
    if (track === null) return;
    const sign = getComputedStyle(track).direction === "rtl" ? -1 : 1;
    track.scrollTo({
      left: sign * Math.max(0, page * stepOf(track)),
      behavior: reduced() ? "auto" : "smooth",
    });
  };

  useEffect(() => {
    measure();
    const track = trackRef.current;
    if (track === null) return undefined;
    const sizes = new ResizeObserver(measure);
    sizes.observe(track);
    return () => sizes.disconnect();
  }, [shown.length]);

  useEffect(() => {
    const track = trackRef.current;
    if (track === null || arrived) return undefined;
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting === true) {
          setArrived(true);
          seen.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    seen.observe(track);
    return () => seen.disconnect();
  }, [arrived]);

  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!arrived || track === null) return;
    const head = headRef.current;
    if (head !== null && !played.current.has(head)) {
      played.current.add(head);
      arrive(head, 0, true);
    }
    let fresh = 0;
    [...track.children].forEach((card) => {
      if (!(card instanceof HTMLElement) || played.current.has(card)) return;
      played.current.add(card);
      arrive(card, fresh, false);
      fresh += 1;
    });
  }, [arrived, shown.length]);

  const onScroll = (event: UIEvent<HTMLUListElement>) => {
    measure();
    const track = event.currentTarget;
    if (
      drawn < every.length &&
      track.scrollWidth - Math.abs(track.scrollLeft) - track.clientWidth <
        track.clientWidth * LEAD_SCREENS
    )
      setDrawn((now) => now + BATCH);
  };

  const many = pages.count > 1;
  const named =
    href !== undefined ? (
      <Link
        href={href}
        look="bare"
        {...(onOpen === undefined ? {} : { onNavigate: onOpen })}
        className="inline-flex items-center gap-1 [&>svg]:size-5 [&>svg]:text-muted [&>svg]:[transition:translate_0.15s_var(--ease-out)] pointer-fine:[&:hover>svg]:[translate:2px_0] [&:dir(rtl)>svg]:[scale:-1_1]"
      >
        {title}
        <ChevronRight aria-hidden="true" />
      </Link>
    ) : onOpen === undefined ? (
      title
    ) : (
      <Button
        variant="plain"
        tooltip={false}
        onClick={onOpen}
        className="inline-flex items-center gap-1 [&>svg]:size-5 [&>svg]:text-muted [&>svg]:[transition:translate_0.15s_var(--ease-out)] pointer-fine:[&:hover>svg]:[translate:2px_0] [&:dir(rtl)>svg]:[scale:-1_1]"
      >
        {title}
        <ChevronRight aria-hidden="true" />
      </Button>
    );

  return (
    <section
      aria-label={title}
      className={cn(
        "v-rail @container flex min-w-0 flex-col gap-3 [--rail-gap:16px] [--rail-lane:0px] [--rail-per:5] data-[cards=wide]:[--rail-per:2] data-[cards=poster]:[--rail-per:3] data-[cards=square]:[--rail-per:2] data-[cards=person]:[--rail-per:4] data-[cards=banner]:[--rail-per:1]",
        className,
      )}
      data-cards={cards}
      data-arrived={arrived || undefined}
    >
      <header
        ref={headRef}
        className="relative z-1 flex items-end justify-between gap-4 px-(--rail-lane) [.v-rail:not([data-arrived])_&]:opacity-0 data-hidden:absolute data-hidden:size-px data-hidden:overflow-hidden data-hidden:[clip-path:inset(50%)] data-hidden:whitespace-nowrap"
        data-hidden={titleHidden || undefined}
      >
        <div className="flex min-w-0 flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <h2
              className="m-0 flex items-baseline gap-2 [font:600_18px/1.3_var(--font-sans)] tracking-[-0.015em] text-text data-[look=section]:text-[14px] data-[look=section]:font-medium data-[look=section]:tracking-[0] data-[look=section]:text-muted"
              data-look={look}
            >
              {named}
              {count === undefined ? null : (
                <span className="text-[14px] font-normal text-[color-mix(in_oklab,var(--color-muted)_70%,transparent)] tabular-nums">
                  {count.toLocaleString()}
                </span>
              )}
            </h2>
            {tag === undefined ? null : (
              <span className="rounded-[999px] [border:1px_solid_var(--color-border)] [padding:2px_8px] text-[12px] font-medium text-muted">
                {tag}
              </span>
            )}
          </div>
          {about === undefined ? null : <p className="m-0 text-[14px] text-muted">{about}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-2 [&:dir(rtl)_.v-btn_svg]:[scale:-1_1]">
          {action}
          {!many || turns === "dots" ? null : (
            <ButtonGroup label={turnLabels?.group ?? `Turn ${title}`} variant="glass">
              <Button
                variant="glass"
                size="md"
                icon={ChevronLeft}
                label={turnLabels?.back ?? `Back a page of ${title}`}
                tooltip={false}
                disabled={ends.start}
                onClick={() => scrollTo(pages.at - 1)}
              />
              <Button
                variant="glass"
                size="md"
                icon={ChevronRight}
                label={turnLabels?.forward ?? `Forward a page of ${title}`}
                tooltip={false}
                disabled={ends.end}
                onClick={() => scrollTo(pages.at + 1)}
              />
            </ButtonGroup>
          )}
        </div>
      </header>
      <ul
        ref={trackRef}
        className="v-rail-track flex list-none gap-(--rail-gap) overflow-x-auto overscroll-x-contain [margin:-24px_0] [padding:24px_var(--rail-lane)] [scroll-padding-inline:var(--rail-lane)] [scroll-snap-type:x_mandatory] [scrollbar-width:none] motion-reduce:scroll-auto [&::-webkit-scrollbar]:hidden [&>li]:w-[calc((100%_-_(var(--rail-per)_-_1)_*_var(--rail-gap))_/_var(--rail-per))] [&>li]:min-w-0 [&>li]:shrink-0 [&>li]:snap-start [.v-rail:not([data-arrived])_&>li]:opacity-0 @min-[36rem]:[--rail-per:var(--per-md)] @min-[48rem]:[--rail-per:var(--per-lg)] @min-[72rem]:[--rail-per:var(--per-xl)] [.v-rail[data-cards=wide]_&]:[--per-md:3] [.v-rail[data-cards=wide]_&]:[--per-lg:4] [.v-rail[data-cards=wide]_&]:[--per-xl:5] [.v-rail[data-cards=poster]_&]:[--per-md:4] [.v-rail[data-cards=poster]_&]:[--per-lg:6] [.v-rail[data-cards=poster]_&]:[--per-xl:8] [.v-rail[data-cards=square]_&]:[--per-md:4] [.v-rail[data-cards=square]_&]:[--per-lg:5] [.v-rail[data-cards=square]_&]:[--per-xl:7] [.v-rail[data-cards=person]_&]:[--per-md:6] [.v-rail[data-cards=person]_&]:[--per-lg:8] [.v-rail[data-cards=person]_&]:[--per-xl:10] [.v-rail[data-cards=banner]_&]:[--per-md:2] [.v-rail[data-cards=banner]_&]:[--per-lg:3] [.v-rail[data-cards=banner]_&]:[--per-xl:4]"
        onScroll={onScroll}
      >
        {shown.map((card, i) => (
          <li key={i}>{card}</li>
        ))}
      </ul>
      {!many || turns !== "dots" ? null : (
        <div className="flex justify-center">
          <Pagination label={title} count={pages.count} page={pages.at} onPageChange={scrollTo} />
        </div>
      )}
    </section>
  );
};
Rail.displayName = "Rail";

export { Rail };
