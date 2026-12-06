import { useState } from 'react';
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

const CookieConsent = () => {
  const [isCustomising, setIsCustomising] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);

  if (!isVisible) {
    return null;
  }

  const dismiss = () => {
    setIsVisible(false);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/55 p-4 backdrop-blur-[2px] sm:p-8">
      <section
        aria-label="Cookie preferences"
        aria-modal="true"
        className={cn(
          'w-full rounded-[1.7rem] bg-[#f8f7f3] p-7 text-[#191919] shadow-[0_24px_80px_rgb(0_0_0/0.42)] sm:p-8',
          isCustomising ? 'max-w-[58rem]' : 'max-w-[90rem]',
        )}
        role="dialog"
      >
        {isCustomising ? (
          <div className="flex flex-col gap-6">
            <CookieChoice
              title="Strictly necessary"
              description="Sign-in, form security and your theme. The site can’t work without these, so they’re always on."
              enabled
              locked
            />
            <CookieChoice
              title="Analytics"
              description="See which pages get used and where people get stuck, including recordings of visits with anything typed hidden."
              enabled={analytics}
              onToggle={() => setAnalytics((was) => !was)}
            />
            <CookieChoice
              title="Marketing"
              description="Measure whether our campaigns work and show relevant ads on other sites."
              enabled={marketing}
              onToggle={() => setMarketing((was) => !was)}
            />
            <CookieActions onAccept={dismiss} onCustomise={() => setIsCustomising(false)} saveLabel="Save choices" />
          </div>
        ) : (
          <div className="flex flex-col items-start gap-6 lg:flex-row lg:items-center">
            <p className="max-w-[48rem] text-[1.35rem] leading-[1.55] text-[#4f4f4f] sm:text-[1.65rem]">
              We use cookies to keep you signed in and remember your theme. Anything else only if you say yes.{' '}
              <a href="#cookie-policy" className="font-semibold text-[#191919] underline decoration-[#999] underline-offset-4">
                Cookie policy
              </a>
            </p>
            <CookieActions onAccept={dismiss} onCustomise={() => setIsCustomising(true)} />
          </div>
        )}
      </section>
    </div>
  );
};

type CookieChoiceProps = {
  title: string;
  description: string;
  enabled: boolean;
  locked?: boolean;
  onToggle?: () => void;
};

const CookieChoice = ({ title, description, enabled, locked = false, onToggle }: CookieChoiceProps) => (
  <div className="flex items-start justify-between gap-8 border-b border-[#d8d7d2] pb-6 last:border-b-0 last:pb-0">
    <div>
      <h2 className="text-xl font-semibold sm:text-2xl">{title}</h2>
      <p className="mt-2 max-w-5xl text-lg leading-relaxed text-[#696969] sm:text-xl">{description}</p>
    </div>
    <button
      type="button"
      aria-pressed={enabled}
      aria-label={`${title}: ${enabled ? 'on' : 'off'}`}
      disabled={locked}
      onClick={onToggle}
      className={cn(
        'relative mt-1 h-13 w-26 shrink-0 rounded-full p-1 transition-colors',
        enabled ? 'bg-[#91c6a9]' : 'bg-[#d7d7d3]',
        locked ? 'cursor-default' : 'cursor-pointer',
      )}
    >
      <span
        className={cn(
          'block size-11 rounded-full bg-white shadow-[0_2px_8px_rgb(0_0_0/0.2)] transition-transform',
          enabled ? 'translate-x-13' : 'translate-x-0',
        )}
      />
    </button>
  </div>
);

type CookieActionsProps = {
  onAccept: () => void;
  onCustomise: () => void;
  saveLabel?: string;
};

const CookieActions = ({ onAccept, onCustomise, saveLabel = 'Reject all' }: CookieActionsProps) => (
  <div className="flex w-full shrink-0 flex-wrap items-center justify-end gap-4 lg:w-auto">
    <button type="button" onClick={onCustomise} className="px-2 py-3 text-lg font-medium text-[#5c5c5c] sm:text-xl">
      {saveLabel === 'Reject all' ? 'Customise' : 'Back'}
    </button>
    <button type="button" onClick={onAccept} className="rounded-xl bg-[#181818] px-7 py-4 text-lg font-medium text-white sm:text-xl">
      {saveLabel}
    </button>
    {saveLabel === 'Reject all' ? (
      <button type="button" onClick={onAccept} className="rounded-xl bg-[#181818] px-7 py-4 text-lg font-medium text-white sm:text-xl">
        Accept all
      </button>
    ) : null}
  </div>
);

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

      <CookieConsent />
    </div>
  </main>
);

FilmsPreviewPage.displayName = 'FilmsPreviewPage';

export { FilmsPreviewPage };
