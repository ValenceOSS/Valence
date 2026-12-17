import { useEffect, useState } from 'react';

type Entry = { id: string; words: string; depth: 2 | 3 };

const slugOf = (words: string) =>
  words
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** The page's sections and examples listed beside it, each a link to its place, with the one being read marked as you scroll. */
const OnThisPage = ({ slug }: { slug: string }) => {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [here, setHere] = useState('');
  useEffect(() => {
    const read = () => {
      const found: Entry[] = [];
      document
        .querySelectorAll<HTMLElement>(
          '.content .lab-section > h2, .content .demo, .content .api-ref > h2',
        )
        .forEach((el) => {
          if (el.classList.contains('demo')) {
            const words = el.querySelector('.v-card-title')?.textContent ?? '';
            if (words !== '') found.push({ id: el.id, words, depth: 3 });
            return;
          }
          const words = el.textContent;
          if (el.id === '') el.id = `${slug || 'overview'}--${slugOf(words)}`;
          found.push({ id: el.id, words, depth: 2 });
        });
      setEntries(found);
    };
    const t = window.setTimeout(read, 60);
    return () => window.clearTimeout(t);
  }, [slug]);
  useEffect(() => {
    const watch = new IntersectionObserver(
      (seen) => {
        const top = seen
          .filter((s) => s.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (top) setHere(top.target.id);
      },
      { rootMargin: '-90px 0px -60% 0px' },
    );
    entries.forEach((e) => {
      const el = document.getElementById(e.id);
      if (el) watch.observe(el);
    });
    return () => watch.disconnect();
  }, [entries]);
  if (entries.length === 0) return <aside className="toc" />;
  return (
    <aside className="toc" aria-label="On this page">
      <p>On this page</p>
      <ul>
        {entries.map((e) => (
          <li key={e.id} data-depth={e.depth}>
            <a
              href={`#/${slug}#${e.id}`}
              aria-current={e.id === here ? 'location' : undefined}
              onClick={(ev) => {
                ev.preventDefault();
                document
                  .getElementById(e.id)
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                setHere(e.id);
              }}
            >
              {e.words}
            </a>
          </li>
        ))}
      </ul>
    </aside>
  );
};
OnThisPage.displayName = 'OnThisPage';

export { OnThisPage };
