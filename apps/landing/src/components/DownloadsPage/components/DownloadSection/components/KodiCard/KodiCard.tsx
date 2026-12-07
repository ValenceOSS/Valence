import { IconArrowRight, IconDeviceTvFilled } from '@tabler/icons-react';
import { Button } from '@ValenceUI/Button';
import { Link as TextLink } from '@ValenceUI/Link';
import { formatBytes } from '@ValenceCore/functions/formatBytes';
import { DOCS_URL } from '@ValenceLanding/content/DOCS_URL';
import { KODI_SOURCE } from '@ValenceLanding/content/downloads/KODI_SOURCE';
import { DOC_LINK } from '@ValenceLanding/components/DownloadsPage/components/DownloadSection/DOC_LINK';
import { DownloadCard } from '@ValenceLanding/components/DownloadsPage/components/DownloadSection/components/DownloadCard/DownloadCard';
import type { KodiCardProps } from './KodiCard.types';

/**
 * Valence's add-on for Kodi on the downloads page: what it does, the address Kodi installs it from,
 * the repository's zip for a Kodi that cannot reach the internet, and how to install it.
 */
const KodiCard = ({ repository, index }: KodiCardProps) => (
  <DownloadCard
    eyebrow="Kodi"
    title="Valence’s add-on for Kodi"
    glyph={IconDeviceTvFilled}
    index={index}
    className="lg:col-span-2"
  >
    <p className="max-w-xl text-sm leading-relaxed text-text-muted">
      Signs in with a code from your phone, plays your films, programmes and music in Kodi’s own
      player, and keeps your place in Valence. Kodi keeps the add-on up to date by itself.
    </p>

    <div className="flex flex-col gap-2">
      <p className="text-sm text-text-muted">
        In Kodi, add this as a source, then install from zip:
      </p>
      <p className="select-all self-start rounded-lg border border-[var(--surface-line)] px-3 py-2 font-mono text-base text-text">
        {KODI_SOURCE}
      </p>
    </div>

    <div className="flex flex-col gap-3">
      <span className="flex flex-wrap items-center gap-3">
        <Button
          variant="secondary"
          size="lg"
          onClick={() => {
            window.location.assign(repository.url);
          }}
        >
          Download the zip
        </Button>
      </span>

      <p className="font-mono text-xs text-text-muted/80">
        {`For a Kodi with no internet · ${formatBytes(repository.sizeBytes)} · ${repository.name}`}
      </p>
    </div>

    <TextLink href={`${DOCS_URL}/use/kodi`} className={DOC_LINK}>
      How to install it
      <IconArrowRight size={14} />
    </TextLink>
  </DownloadCard>
);

KodiCard.displayName = 'KodiCard';

export { KodiCard };
