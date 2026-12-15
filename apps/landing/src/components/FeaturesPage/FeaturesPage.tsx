import { LandingPageHero } from '@ValenceLanding/components/LandingPageHero/LandingPageHero';
import { FEATURE_GROUPS } from '@ValenceLanding/content/features/FEATURE_GROUPS';
import { FeaturesTable } from '@ValenceLanding/components/FeaturesPage/components/FeaturesTable/FeaturesTable';
const FEATURE_COUNT = FEATURE_GROUPS.reduce((sum, group) => sum + group.features.length, 0);

/**
 * Everything Valence does under the page hero, as one compact table centred on the page with the
 * features gathered under area headings that open and close, the first open to begin with.
 */
const FeaturesPage = () => (
  <>
    <LandingPageHero
      eyebrow="Features"
      lead="Everything"
      accent="Valence"
      trail="does"
      description={`${FEATURE_COUNT.toString()} features across watching, listening, reading, the household and running the server, and which of them are on from the start.`}
    />

    <section aria-label="All features" className="bg-[var(--home-back)]">
      <div className="mx-auto max-w-6xl p-6 sm:p-8">
        <FeaturesTable />
      </div>
    </section>
  </>
);

FeaturesPage.displayName = 'FeaturesPage';

export { FeaturesPage };
