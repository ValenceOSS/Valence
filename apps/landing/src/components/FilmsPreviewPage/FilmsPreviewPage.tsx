import { Film as FilmIcon, Search as SearchIcon, Settings as SettingsIcon } from '@keyline-icons/react';
import { MediaCard } from '@ValenceUI/MediaCard';
import { Icon } from '@ValenceUI/Icon';
import { Logo } from '@ValenceUI/Logo';
import { cn } from '@ValenceUI/cn';

const FILMS = [
  ['Monty Python’s The Meaning of Life', '1983', ['#1e2631', '#9a654b']],
  ['Planes, Trains and Automobiles', '1987', ['#f0ece1', '#b14336']],
  ['Fantastic Mr. Fox', '2009', ['#6e3f29', '#c47c3d']],
  ['Inside Out 2', '2024', ['#325f9e', '#e68c9b']],
  ['National Treasure: Book of Secrets', '2007', ['#7d3321', '#d2a056']],
  ['Despicable Me', '2010', ['#b9d7ed', '#e27c2c']],
  ['National Treasure', '2004', ['#5b321b', '#c7954e']],
  ['Finding Nemo', '2003', ['#1465a3', '#ef7b2e']],
  ['Despicable Me 3', '2017', ['#f3e7d2', '#bd642c']],
  ['Coyote vs. Acme', '2026', ['#bd8a61', '#382d2b']],
  ['Despicable Me 2', '2013', ['#dce7e9', '#23344d']],
  ['Inside Out', '2015', ['#4c2477', '#e4bd44']],
  ['The Nightmare Before Christmas', '1993', ['#16181d', '#d9c37a']],
  ['Godzilla Minus One', '2023', ['#e5e8e8', '#252525']],
  ['Bridge to Terabithia', '2007', ['#6d9ac8', '#e1a16a']],
  ['Charlie and the Chocolate Factory', '2005', ['#b43f87', '#261934']],
  ['Spaceballs', '1987', ['#151d38', '#ba4d2f']],
  ['Monty Python and the Holy Grail', '1975', ['#ede0bc', '#b58a30']],
] as const;

const posterFor = (title: string, colours: readonly [string, string]) => {
  const safeTitle = title.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 900"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${colours[0]}"/><stop offset="1" stop-color="${colours[1]}"/></linearGradient></defs><rect width="600" height="900" fill="url(#g)"/><circle cx="470" cy="180" r="180" fill="white" opacity=".14"/><path d="M0 720c140-120 250-40 600-220v400H0z" fill="#080b16" opacity=".52"/><text x="42" y="740" fill="white" font-family="Arial,sans-serif" font-size="34" font-weight="700">${safeTitle}</text><text x="42" y="800" fill="white" opacity=".72" font-family="Arial,sans-serif" font-size="18" letter-spacing="4">VALENCE FILMS</text></svg>`;

  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};

const FILTERS = ['Genre', 'Rating', 'Decade', 'Your rating', 'Audio language', 'Audio', 'Channel layout'];

const FilmsPreviewPage = () => (
  <main className="min-h-dvh bg-[#0d101b] text-[#f4f6ff]">
    <header className="sticky top-0 z-20 border-b border-white/10 bg-[#14182a]/90 px-5 py-4 backdrop-blur-2xl sm:px-8">
      <div className="mx-auto flex max-w-[106rem] items-center gap-5">
        <div className="flex items-center gap-2 text-lg font-semibold tracking-[-0.03em]">
          <Logo size={24} />
          <span>Valence</span>
        </div>
        <nav className="mx-auto hidden items-center gap-1 rounded-full border border-white/15 bg-white/[0.08] p-1 text-sm font-medium md:flex">
          {['Home', 'Shows', 'Films', 'Music', 'Books', 'Discover', 'Calendar'].map((item) => (
            <span
              key={item}
              className={cn(
                'rounded-full px-5 py-2.5',
                item === 'Films' ? 'bg-[#f4f6ff] text-[#151827]' : 'text-white/85',
              )}
            >
              {item === 'Films' ? <Icon of={FilmIcon} size={16} className="me-2 inline-block" /> : null}
              {item}
            </span>
          ))}
        </nav>
        <div className="flex items-center gap-4 text-white/80">
          <Icon of={SearchIcon} size={19} />
          <Icon of={SettingsIcon} size={19} />
          <span className="hidden rounded-full bg-[#df654d] px-3 py-1.5 text-sm font-semibold sm:inline-block">Ruth</span>
        </div>
      </div>
    </header>

    <div className="mx-auto max-w-[106rem] px-5 pb-20 pt-12 sm:px-8 lg:pt-16">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl font-medium tracking-[-0.04em] sm:text-5xl">Films</h1>
        <span className="rounded-xl border border-white/15 bg-white/[0.08] px-4 py-2.5 text-sm font-medium text-white/90">＋ New collection</span>
      </div>

      <div className="mb-10 flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-[#252b48]/85 p-1.5 text-sm text-white/85 shadow-[0_18px_50px_rgb(0_0_0/0.16)]">
        {FILTERS.map((filter) => (
          <span key={filter} className="rounded-xl border-r border-white/10 px-3 py-2 last:border-r-0 sm:px-4">
            {filter}<span className="ms-2 text-white/45">⌄</span>
          </span>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-9 2xl:grid-cols-10">
        {FILMS.map(([title, year, colours]) => (
          <MediaCard
            key={title}
            title={title}
            subtitle={`★  ${title === 'Coyote vs. Acme' ? '8.2' : '7.8'}  ·  ${year}`}
            imageUrl={posterFor(title, colours)}
            shape="poster"
            onSelect={() => undefined}
            isStill
          />
        ))}
      </div>
    </div>
  </main>
);

FilmsPreviewPage.displayName = 'FilmsPreviewPage';

export { FilmsPreviewPage };
