import { BookOpen, Download } from '@keyline-icons/react';
import { Button } from '@ValenceLabs/core/components/Button/Button';

const DOWNLOADS = 'https://getvalence.app/downloads';
const DOCS = 'https://docs.getvalence.app';

const go = (to: string) => () => {
  window.location.href = to;
};

/** The closing call above the footer, as getvalence.app ends its pages: a large question, and a line with ways to download Valence or read its docs. */
const SiteStart = () => (
  <section className="site-start" aria-labelledby="site-start">
    <div className="site-start-dots" aria-hidden="true" />
    <h2 id="site-start">Ready to get started?</h2>
    <div className="site-start-side">
      <p>Valence is free and open source. Run it on your own server in a few minutes.</p>
      <div className="site-start-actions">
        <Button variant="primary" size="lg" icon={Download} onClick={go(DOWNLOADS)}>
          Download
        </Button>
        <Button variant="secondary" size="lg" icon={BookOpen} onClick={go(DOCS)}>
          Docs
        </Button>
      </div>
    </div>
  </section>
);
SiteStart.displayName = 'SiteStart';

export { SiteStart };
