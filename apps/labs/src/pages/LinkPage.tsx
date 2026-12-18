import { useState } from 'react';
import { Link } from '@ValenceLabs/core/components/Link/Link';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';

const LinkPage = () => {
  const [went, setWent] = useState('nowhere yet');
  return (
    <>
      <Section
        title="In words"
        note="Link is a plain anchor: it goes somewhere, where Button's link variant does something. Its underline is faint until pointed at. A link to another site opens in a new tab, carries a small arrow, and tells screen readers it opens a new tab; opensHere keeps it in this one."
      >
        <Demo title="In a sentence" wide>
          <p className="lk-copy">
            Valence reads your library from the folders you choose. See{' '}
            <Link href="#/link" onNavigate={() => setWent('Library settings')}>
              library settings
            </Link>{' '}
            to add one, or read <Link href="https://example.com/guide">the setup guide</Link> for
            the details.
          </p>
          <p className="muted">Went to: {went}.</p>
        </Demo>
        <Demo title="Muted" wide>
          <p className="lk-small muted">
            By signing in you agree to the{' '}
            <Link look="muted" href="https://example.com/terms">
              terms
            </Link>{' '}
            and{' '}
            <Link look="muted" href="https://example.com/privacy">
              privacy policy
            </Link>
            .
          </p>
        </Demo>
      </Section>
      <Section
        title="Going somewhere in the app"
        note="onNavigate takes a plain click, so the app moves without reloading, while ⌘-click, middle-click and Open in New Tab still work because the address is real. current marks the page you're on for screen readers and keeps its underline."
      >
        <Demo title="Navigation" wide>
          <nav aria-label="Account" className="lk-nav">
            {['Profile', 'Devices', 'Playback', 'Privacy'].map((name) => (
              <Link
                key={name}
                look="muted"
                href="#/link"
                current={went === name}
                onNavigate={() => setWent(name)}
              >
                {name}
              </Link>
            ))}
          </nav>
        </Demo>
        <Demo title="Download" wide>
          <p className="lk-copy">
            <Link href="/favicon.svg" download="valence-logs.txt">
              Download the logs
            </Link>{' '}
            to attach to a report.
          </p>
        </Demo>
      </Section>
      <Section
        title="Bare"
        note="bare drops the look for a link that wraps something else, such as a card, keeping only the focus ring."
      >
        <Demo title="Around a card" wide>
          <Link look="bare" href="#/link" onNavigate={() => setWent('Arrival')} className="lk-card">
            <span className="lk-art" aria-hidden="true" />
            <span>
              <b>Arrival</b>
              <span className="muted">2016 · 1h 56m</span>
            </span>
          </Link>
        </Demo>
      </Section>
    </>
  );
};
LinkPage.displayName = 'LinkPage';

export { LinkPage };
