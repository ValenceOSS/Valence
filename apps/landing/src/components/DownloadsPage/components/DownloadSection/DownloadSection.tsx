import { HomeDownloads } from '@ValenceLanding/components/HomePage/components/HomeDownloads/HomeDownloads';
import { KodiCard } from '@ValenceLanding/components/DownloadsPage/components/DownloadSection/components/KodiCard/KodiCard';
import { useRouterState } from '@tanstack/react-router';
import { readAskedPlatform } from '@ValenceLanding/content/downloads/readAskedPlatform';
import { latestRelease } from '@ValenceLanding/content/downloads/latestRelease';
import rawReleases from 'virtual:changelog';

const LATEST = latestRelease(rawReleases);

/**
 * Where to get Valence: the home page's picker for the server, the desktop app, the phone app and
 * the television app under the page's heading, then Valence's add-on for Kodi once a release
 * carries it. It opens on the platform the address asks for, where it asks for one.
 */
const DownloadSection = () => {
  const asked = useRouterState({ select: (state) => readAskedPlatform(state.location.searchStr) });

  return (
    <section id="download" aria-label="Download" className="flex scroll-mt-24 flex-col">
      <HomeDownloads key={asked ?? 'own'} heading="Valence for every screen" asked={asked} />

      {LATEST?.kodiRepository === null || LATEST?.kodiRepository === undefined ? null : (
        <KodiCard repository={LATEST.kodiRepository} />
      )}
    </section>
  );
};

DownloadSection.displayName = 'DownloadSection';

export { DownloadSection };
