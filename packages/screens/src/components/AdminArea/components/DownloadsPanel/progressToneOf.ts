import type { BadgeTone } from '@ValenceUI/Badge.types';
import type { ProgressTone } from '@ValenceUI/ProgressBar.types';

/**
 * The colour of a download's bar, from the colour of its state's badge: green once done, red once
 * failed, amber while it needs looking at, grey while it waits or is held, and plain while it goes.
 *
 * @param tone - The colour of the badge saying how it is doing.
 * @returns The colour of its bar.
 */
const progressToneOf = (tone: BadgeTone): ProgressTone =>
  tone === 'success' || tone === 'danger' || tone === 'warning'
    ? tone
    : tone === 'quiet' || tone === 'waiting' || tone === 'ended'
      ? 'quiet'
      : 'primary';

export { progressToneOf };
