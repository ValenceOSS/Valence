import { TitleScreen } from '@ValenceLabs/screens/media/TitleScreen';
import { CAST } from '@ValenceLabsSite/pages/media/CAST';
import { filmOf } from '@ValenceLabsSite/pages/media/filmOf';
import { HOME } from '@ValenceLabsSite/pages/media/HOME';

const LIKE = [
  'arrival',
  'dune-part-two',
  'interstellar',
  'inception',
  'oppenheimer',
  'the-dark-knight',
  'parasite',
  'fight-club',
].map(filmOf);

const ScreenTitlePage = () => (
  <TitleScreen {...HOME} film={filmOf('blade-runner-2049')} like={LIKE} cast={CAST} />
);
ScreenTitlePage.displayName = 'ScreenTitlePage';

export { ScreenTitlePage };
