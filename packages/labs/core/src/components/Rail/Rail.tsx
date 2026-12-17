import { ChevronLeft, ChevronRight } from '@keyline-icons/react';
import { Children, useEffect, useLayoutEffect, useRef, useState, type UIEvent } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { ButtonGroup } from '@ValenceLabs/core/components/ButtonGroup/ButtonGroup';
import { Link } from '@ValenceLabs/core/components/Link/Link';
import { Pagination } from '@ValenceLabs/core/components/Pagination/Pagination';
import { BOUNCE } from './springOf';
import type { RailProps } from './Rail.types';
import './rail.css';

const BATCH = 24;
const LEAD_SCREENS = 2;
const RISE = 18;
const POP = 0.92;
const STAGGER_STEP = 45;
const STAGGER_CEILING = 420;
const HEADING_LEAD = 60;
const STILL = { duration: 180, easing: 'ease-out' };
const SCROLL_FRACTION = 0.85;

const stillNow = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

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
  if (stillNow()) {
    el.animate([{ opacity: 0 }, { opacity: 1 }], { ...STILL, delay, fill: 'backwards' });
    return;
  }
  const from = heading
    ? { opacity: 0, transform: `translateY(${RISE}px)` }
    : { opacity: 0, transform: `translateY(${RISE}px) scale(${POP})` };
  el.animate([from, { opacity: 1, transform: 'none' }], {
    duration: BOUNCE.duration,
    easing: BOUNCE.easing,
    delay: heading ? 0 : HEADING_LEAD + delay,
    fill: 'backwards',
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
  cards = 'wide',
  turns = 'arrows',
  look = 'title',
  titleHidden = false,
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
    const sign = getComputedStyle(track).direction === 'rtl' ? -1 : 1;
    track.scrollTo({
      left: sign * Math.max(0, page * stepOf(track)),
      behavior: stillNow() ? 'auto' : 'smooth',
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
    href === undefined ? (
      title
    ) : (
      <Link href={href} look="bare" className="v-rail-lead">
        {title}
        <ChevronRight aria-hidden="true" />
      </Link>
    );

  return (
    <section
      aria-label={title}
      className={['v-rail', className].filter(Boolean).join(' ')}
      data-cards={cards}
      data-arrived={arrived || undefined}
    >
      <header ref={headRef} className="v-rail-head" data-hidden={titleHidden || undefined}>
        <div className="v-rail-named">
          <div className="v-rail-titled">
            <h2 className="v-rail-title" data-look={look}>
              {named}
              {count === undefined ? null : (
                <span className="v-rail-count">{count.toLocaleString()}</span>
              )}
            </h2>
            {tag === undefined ? null : <span className="v-rail-tag">{tag}</span>}
          </div>
          {about === undefined ? null : <p className="v-rail-about">{about}</p>}
        </div>
        <div className="v-rail-end">
          {action}
          {!many || turns === 'dots' ? null : (
            <ButtonGroup label={`Turn ${title}`} variant="glass">
              <Button
                variant="glass"
                size="md"
                icon={ChevronLeft}
                label={`Back a page of ${title}`}
                tooltip={false}
                disabled={ends.start}
                onClick={() => scrollTo(pages.at - 1)}
              />
              <Button
                variant="glass"
                size="md"
                icon={ChevronRight}
                label={`Forward a page of ${title}`}
                tooltip={false}
                disabled={ends.end}
                onClick={() => scrollTo(pages.at + 1)}
              />
            </ButtonGroup>
          )}
        </div>
      </header>
      <ul ref={trackRef} className="v-rail-track" onScroll={onScroll}>
        {shown.map((card, i) => (
          <li key={i}>{card}</li>
        ))}
      </ul>
      {!many || turns !== 'dots' ? null : (
        <div className="v-rail-dots">
          <Pagination label={title} count={pages.count} page={pages.at} onPageChange={scrollTo} />
        </div>
      )}
    </section>
  );
};
Rail.displayName = 'Rail';

export { Rail };
