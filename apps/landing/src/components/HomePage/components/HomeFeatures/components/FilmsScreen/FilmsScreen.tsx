import { Rail } from '@ValenceUI/Rail';
import { RailCard } from '@ValenceScreens/components/RailCard/RailCard';
import { nothing } from '@ValenceLanding/components/HomePage/components/FeatureCard/components/FeatureVisual/nothing';
import { CONTINUE_WATCHING } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/CONTINUE_WATCHING';
import { RECENTLY_ADDED } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/RECENTLY_ADDED';

/**
 * The app's own film rails, still: what is being watched on its backdrops with how far through each
 * is, over the posters of what was added lately.
 */
const FilmsScreen = () => (
  <div className="flex flex-col gap-8">
    <Rail title="Continue watching" cards="wide" sizesCards>
      {CONTINUE_WATCHING.map((film) => (
        <RailCard
          key={film.media.id}
          media={film.media}
          look="art"
          shape="wide"
          isLazy
          onPlay={nothing}
          onInspect={nothing}
          {...(film.watchedFraction === undefined ? {} : { watchedFraction: film.watchedFraction })}
        />
      ))}
    </Rail>
    <Rail title="Recently added" cards="library" sizesCards>
      {RECENTLY_ADDED.map((film) => (
        <RailCard
          key={film.media.id}
          media={film.media}
          isLazy
          onPlay={nothing}
          onInspect={nothing}
        />
      ))}
    </Rail>
  </div>
);

FilmsScreen.displayName = 'FilmsScreen';

export { FilmsScreen };
