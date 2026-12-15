import { HomeDownloads } from '@ValenceLanding/components/HomePage/components/HomeDownloads/HomeDownloads';
import { KodiCard } from '@ValenceLanding/components/DownloadsPage/components/DownloadSection/components/KodiCard/KodiCard';
import { latestRelease } from '@ValenceLanding/content/downloads/latestRelease';
import rawReleases from 'virtual:changelog';

const LATEST = latestRelease(rawReleases);

/**
 * Where to get Valence: the home page's picker for the server, the desktop app, the phone app and
 * the television app under the page's heading, then Valence's add-on for Kodi once a release
 * carries it.
 */
const DownloadSection = () => (
  <section id="download" aria-label="Download" className="flex scroll-mt-24 flex-col">
    <HomeDownloads heading="Valence for every screen" />

    {LATEST?.kodiRepository === null || LATEST?.kodiRepository === undefined ? null : (
      <KodiCard repository={LATEST.kodiRepository} />
    )}
  </section>
);

DownloadSection.displayName = 'DownloadSection';

export { DownloadSection };
