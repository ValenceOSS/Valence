import { ArrowLeft as ArrowLeftIcon, Compass as CompassIcon } from '@keyline-icons/react/fill';
import { SplashProblem } from '@ValenceScreens/components/SplashProblem/SplashProblem';
import { say } from '@ValenceI18n/say';

/**
 * Where an address leads nowhere Valence knows, said on the splash screen the way a page that stopped
 * working is said, with a way back to where somebody came from and a way to the start.
 */
const PageNotFound = () => (
  <SplashProblem
    icon={CompassIcon}
    title={say('screens.pageProblem.describeProblem.thisPageCouldNotBeFound')}
    detail={say('screens.pageProblem.describeProblem.itMayHaveBeenMovedOr')}
    code="404"
    action={{
      label: say('screens.pageProblem.goToTheStart'),
      onPress: () => {
        window.location.assign('/');
      },
    }}
    tryAgainLabel={say('common.goBack')}
    tryAgainIcon={ArrowLeftIcon}
    onTryAgain={() => {
      window.history.back();
    }}
  />
);

PageNotFound.displayName = 'PageNotFound';

export { PageNotFound };
