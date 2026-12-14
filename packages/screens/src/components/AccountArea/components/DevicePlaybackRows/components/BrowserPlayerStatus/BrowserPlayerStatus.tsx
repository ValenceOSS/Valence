import { cn } from '@ValenceUI/cn';
import { say } from '@ValenceI18n/say';
import type { BrowserPlayerGap } from '@ValenceClient/playback/BrowserPlayerGap';
import type { BrowserPlayerStatusProps } from './BrowserPlayerStatus.types';

const GAPS: Record<BrowserPlayerGap, string> = {
  address: say('screens.accountArea.browserPlayer.needsASecureAddress'),
  decoder: say('screens.accountArea.browserPlayer.cannotDecodeVideoItself'),
  streaming: say('screens.accountArea.browserPlayer.cannotStreamIntoItsOwnPlayer'),
  gpu: say('screens.accountArea.browserPlayer.needsWebGpu'),
  codecs: say('screens.accountArea.browserPlayer.decodesNoVideoFormats'),
};

/**
 * Whether Valence's own player works in this browser, as a dot and a line: a pulsing grey dot while
 * the browser is asked, a green one where it works, an amber one where it works only in part, with
 * what keeps it from the rest, and a grey one where it does not, with what stands in its way.
 *
 * @param player - What the browser answered.
 */
const BrowserPlayerStatus = ({ player }: BrowserPlayerStatusProps) => (
  <span className="flex items-baseline gap-2">
    <span
      aria-hidden
      className={cn(
        'relative top-[-0.1em] size-1.5 shrink-0 rounded-full',
        player.state === 'ready'
          ? 'bg-success'
          : player.state === 'partial'
            ? 'bg-warning'
            : 'bg-text-muted',
        player.state === 'checking' && 'animate-pulse',
      )}
    />

    <span>
      {player.state === 'checking'
        ? say('screens.accountArea.browserPlayer.checkingThisBrowser')
        : player.state === 'ready'
          ? say('screens.accountArea.browserPlayer.supportedHere')
          : `${say(
              player.state === 'partial'
                ? 'screens.accountArea.browserPlayer.partlySupportedHere'
                : 'screens.accountArea.browserPlayer.notSupportedHere',
            )} ${GAPS[player.gap]}`}
    </span>
  </span>
);

BrowserPlayerStatus.displayName = 'BrowserPlayerStatus';

export { BrowserPlayerStatus };
