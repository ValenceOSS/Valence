import { useEffect, useRef, useState } from 'react';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { Pagination } from '@ValenceLabs/core/components/Pagination/Pagination';

const SLIDES = ['Arrival', 'Dune: Part Two', 'Blade Runner 2049', 'Sicario'];
const SLIDE_MS = 6000;

const Hero = () => {
  const [page, setPage] = useState(0);
  const [progress, setProgress] = useState(0);
  const [held, setHeld] = useState(false);
  const started = useRef(performance.now());
  const kept = useRef(0);
  useEffect(() => {
    started.current = performance.now() - kept.current * SLIDE_MS;
    if (held) return;
    let frame = 0;
    const tick = (now: number) => {
      const done = (now - started.current) / SLIDE_MS;
      if (done >= 1) {
        kept.current = 0;
        setProgress(0);
        setPage((p) => (p + 1) % SLIDES.length);
        return;
      }
      kept.current = done;
      setProgress(done);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [page, held]);
  const choose = (next: number) => {
    kept.current = 0;
    setProgress(0);
    setPage(next);
  };
  return (
    <div
      className="pg-hero"
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
    >
      <p className="pg-title">{SLIDES[page]}</p>
      <Pagination
        label="Featured"
        count={SLIDES.length}
        page={page}
        onPageChange={choose}
        names={SLIDES}
        tone="overlay"
        progress={progress}
      />
    </div>
  );
};
Hero.displayName = 'Hero';

const ROWS = 240;
const PER = 25;

const Table = () => {
  const [page, setPage] = useState(0);
  const pages = Math.ceil(ROWS / PER);
  const from = page * PER + 1;
  const to = Math.min((page + 1) * PER, ROWS);
  return (
    <div className="pg-table">
      <div className="pg-rows">
        Rows {from}–{to}
      </div>
      <Pagination
        look="arrows"
        label="Jobs"
        count={pages}
        page={page}
        onPageChange={setPage}
        summary={`Rows ${from}–${to} of ${ROWS}`}
      />
    </div>
  );
};
Table.displayName = 'Table';

const DotsSection = () => {
  const [page, setPage] = useState(1);
  return (
    <Section
      title="Dots"
      note="Pagination's dots replace PageDots: the current page widens into a pill, the rest brighten on hover, and a carousel can pass progress to fill the pill as its slide plays. Over pictures, tone overlay keeps them white. Named pages say their name to screen readers; the names will show in our Tooltip once it's built."
    >
      <Demo title="Over a hero, filling as it plays" wide>
        <Hero />
      </Demo>
      <Demo title="On the page">
        <Pagination label="Steps" count={5} page={page} onPageChange={setPage} />
      </Demo>
    </Section>
  );
};
DotsSection.displayName = 'DotsSection';

const ArrowsSection = () => (
  <Section
    title="Arrows"
    note="The arrows look is the footer under DataTable: what's showing on the left, read out politely when it changes, and secondary buttons for the page before and after, which turn off at either end and mirror in right-to-left text."
  >
    <Demo title="Under a table" wide>
      <Table />
    </Demo>
  </Section>
);
ArrowsSection.displayName = 'ArrowsSection';

const PaginationPage = () => (
  <>
    <DotsSection />
    <ArrowsSection />
  </>
);
PaginationPage.displayName = 'PaginationPage';

export { PaginationPage };
