import { TitleShelf } from '@ValenceScreens/components/RequestsPage/components/TitleShelf/TitleShelf';
import { nothing } from '@ValenceLanding/components/HomePage/components/FeatureCard/components/FeatureVisual/nothing';
import { DISCOVER_SHELVES } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/DISCOVER_SHELVES';

/**
 * The app's own discover shelves, still, each title marked as here, asked for or still to ask for.
 */
const RequestsScreen = () => (
  <div className="flex flex-col gap-8">
    {DISCOVER_SHELVES.map((shelf) => (
      <TitleShelf key={shelf.id} shelf={shelf} onAsk={nothing} onBrowse={nothing} />
    ))}
  </div>
);

RequestsScreen.displayName = 'RequestsScreen';

export { RequestsScreen };
