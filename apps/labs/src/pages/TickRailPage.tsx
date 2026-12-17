import { useEffect, useRef, useState } from 'react';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { TickRail } from '@ValenceLabs/core/components/TickRail/TickRail';
import '@ValenceLabsSite/styles/tick-rail-demo.css';

const GUIDE = [
  {
    id: 'overview',
    title: 'Overview',
    detail: 'What a Valence server is, and what it keeps for you.',
  },
  { id: 'install', title: 'Install', detail: 'Get a server running on your own machine.' },
  {
    id: 'libraries',
    title: 'Libraries',
    detail: 'Point Valence at your films, shows, music and books.',
  },
  { id: 'people', title: 'People', detail: 'Invite your household, and choose what each can see.' },
  { id: 'remote', title: 'Away from home', detail: 'Watch from anywhere with the same account.' },
  {
    id: 'transcoding',
    title: 'Transcoding',
    detail: 'Let the graphics card convert what a device can’t play.',
  },
  {
    id: 'requests',
    title: 'Requests',
    detail: 'Let people ask for films and shows you don’t have yet.',
  },
  { id: 'plugins', title: 'Plugins', detail: 'Add sources, metadata and new kinds of library.' },
  { id: 'backups', title: 'Backups', detail: 'Keep your watch history and settings safe.' },
  {
    id: 'updates',
    title: 'Updates',
    detail: 'How Valence updates itself, and how to hold it back.',
  },
] as const;

/** A long guide with a tick rail beside it, the rail following the section in view and pressing a tick scrolling there. */
const Guide = () => {
  const [current, setCurrent] = useState<string>(GUIDE[0].id);
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = scroller.current;
    if (box === null) return undefined;
    const watch = new IntersectionObserver(
      (entries) => {
        const seen = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (seen !== undefined) setCurrent(seen.target.id.replace('guide-', ''));
      },
      { root: box, rootMargin: '0px 0px -70% 0px' },
    );
    box.querySelectorAll('section').forEach((s) => watch.observe(s));
    return () => watch.disconnect();
  }, []);
  return (
    <div className="tr-stage">
      <TickRail
        label="Sections of the guide"
        sections={GUIDE}
        current={current}
        onSelect={(id) => {
          setCurrent(id);
          scroller.current?.querySelector(`#guide-${id}`)?.scrollIntoView({
            behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
            block: 'start',
          });
        }}
      />
      <div ref={scroller} className="tr-scroll">
        {GUIDE.map((s) => (
          <section key={s.id} id={`guide-${s.id}`}>
            <h3>{s.title}</h3>
            <p>
              {s.detail} The rest of this part of the guide would follow here, a few paragraphs on
              how to set it up and what to watch out for.
            </p>
          </section>
        ))}
      </div>
    </div>
  );
};
Guide.displayName = 'Guide';

const TickRailPage = () => (
  <Section
    title="TickRail"
    note="It's a rail of short ticks down the side of a long page, one per section, for finding your place without a list of headings taking up room. Point along it and the ticks swell around the pointer, in full under it and easing off over three rows on a cosine curve, in 120ms while you move and 200ms as they settle. The tick under the pointer previews its section in a panel beside the rail, through TooltipAt. Pressing a tick goes to that section, and the current one is drawn in the accent. From the keyboard it's one tab stop, with the arrow keys, Home and End to walk it; focus previews the same way."
  >
    <Demo title="Beside a long guide" wide>
      <Guide />
    </Demo>
  </Section>
);
TickRailPage.displayName = 'TickRailPage';

export { TickRailPage };
