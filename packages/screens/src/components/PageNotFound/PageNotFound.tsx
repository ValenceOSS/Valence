import { ArrowLeft as ArrowLeftIcon, Compass as CompassIcon } from '@keyline-icons/react/fill';
import { ErrorState } from '@ValenceLabs/core/components/ErrorState/ErrorState';
import { say } from '@ValenceI18n/say';

/**
 * Where an address leads nowhere Valence knows, said the way any other page that could not be shown
 * is said, with a way back to where somebody came from and a way to the start.
 */
const PageNotFound = () => (
  <div className="flex min-h-dvh w-full items-center justify-center p-6">
    <ErrorState
      size="page"
      icon={CompassIcon}
      title={say('screens.pageProblem.describeProblem.thisPageCouldNotBeFound')}
      detail={say('screens.pageProblem.describeProblem.itMayHaveBeenMovedOr')}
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
  </div>
);

PageNotFound.displayName = 'PageNotFound';

export { PageNotFound };
