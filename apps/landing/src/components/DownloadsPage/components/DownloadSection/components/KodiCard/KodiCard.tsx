import { ArrowRight as ArrowRightIcon, Monitor as MonitorIcon } from "@keyline-icons/react";
import { formatBytes } from "@ValenceCore/functions/formatBytes";
import { Button } from "@ValenceUI/Button";
import { Icon } from "@ValenceUI/Icon";
import { Link as TextLink } from "@ValenceUI/Link";
import { DOCS_URL } from "@ValenceLanding/content/DOCS_URL";
import { KODI_SOURCE } from "@ValenceLanding/content/downloads/KODI_SOURCE";
import { DOC_LINK } from "@ValenceLanding/components/DownloadsPage/components/DownloadSection/DOC_LINK";
import { DownloadCard } from "@ValenceLanding/components/DownloadsPage/components/DownloadSection/components/DownloadCard/DownloadCard";
import type { KodiCardProps } from "@ValenceLanding/components/DownloadsPage/components/DownloadSection/components/KodiCard/KodiCard.types";

/**
 * Valence's add-on for Kodi as a band of the downloads page: the address Kodi installs it from,
 * set large to select and copy, beside the repository's zip for a Kodi that cannot reach the
 * internet, and how to install it.
 *
 * @param repository - The repository zip from the latest release.
 * @param tone - Which of the home page's grounds the band sits on.
 */
const KodiCard = ({ repository, tone = "back" }: KodiCardProps) => (
  <DownloadCard
    title="Valence’s add-on for Kodi"
    description="Signs in with a code from your phone, plays in Kodi’s own player, and keeps your place in Valence. New releases come through Kodi, as your add-on settings allow."
    mark={<Icon of={MonitorIcon} size={28} />}
    tone={tone}
  >
    <div className="grid gap-8 lg:grid-cols-2 lg:gap-16">
      <div className="flex flex-col gap-3">
        <p className="text-[0.9375rem] text-text-muted">
          In Kodi, add this as a source, then install from zip:
        </p>
        <p className="w-fit select-all rounded-xl bg-[var(--surface-track)] px-4 py-3 font-mono text-lg text-text">
          {KODI_SOURCE}
        </p>
        <TextLink href={`${DOCS_URL}/use/kodi`} className={DOC_LINK}>
          How to install it
          <Icon of={ArrowRightIcon} size={14} />
        </TextLink>
      </div>

      <div className="flex flex-col items-start gap-3">
        <Button
          variant="secondary"
          size="lg"
          onClick={() => {
            window.location.assign(repository.url);
          }}
        >
          Download the zip
        </Button>
        <p className="font-mono text-xs text-text-muted">
          {`For a Kodi with no internet · ${formatBytes(repository.sizeBytes)} · ${repository.name}`}
        </p>
      </div>
    </div>
  </DownloadCard>
);

KodiCard.displayName = "KodiCard";

export { KodiCard };
