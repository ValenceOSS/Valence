import { ErrorState } from '@ValenceLabs/core/components/ErrorState/ErrorState';
import { say } from '@ValenceI18n/say';
import type { SplashProblemProps } from './SplashProblem.types';

/**
 * The splash screen saying the app can't go on: a page that stopped working, an address that leads
 * nowhere, or a server that can't be reached, said over the whole screen with a way to try again.
 *
 * @param title - What went wrong.
 * @param detail - Why, or what to do about it.
 * @param icon - The mark above it, where a warning is not the right one.
 * @param action - A way elsewhere, offered beside trying again.
 * @param onTryAgain - Asked to try again.
 * @param tryingAgain - Whether that is happening now.
 * @param tryAgainLabel - What trying again is called, where it is something more particular.
 * @param tryAgainIcon - The mark on the try again button, where it does something more particular.
 */
const SplashProblem = ({
  title,
  detail,
  icon,
  action,
  onTryAgain,
  tryingAgain = false,
  tryAgainLabel = say('common.tryAgain'),
  tryAgainIcon,
}: SplashProblemProps) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface p-6">
    <ErrorState
      size="page"
      title={title}
      detail={detail}
      icon={icon}
      action={action}
      onTryAgain={onTryAgain}
      tryingAgain={tryingAgain}
      tryAgainLabel={tryAgainLabel}
      tryAgainIcon={tryAgainIcon}
    />
  </div>
);

SplashProblem.displayName = 'SplashProblem';

export { SplashProblem };
