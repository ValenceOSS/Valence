import type { ProgressTone } from '@ValenceLabs/core/components/Progress/Progress.types';
import type { StatusTone } from '@ValenceClient/status/StatusTone';

/**
 * The colour of a download's bar, from the colour of its state's badge: green once done, red once
 * failed, amber while it needs looking at, grey while it waits or is held, and plain while it goes.
 *
 * @param tone - The colour of the badge saying how it is doing.
 * @returns The colour of its bar.
 */
const progressToneOf = (tone: StatusTone): ProgressTone =>
  tone === 'success' || tone === 'warning'
    ? tone
    : tone === 'danger'
      ? 'error'
      : tone === 'quiet' || tone === 'waiting' || tone === 'ended'
        ? 'quiet'
        : 'primary';

export { progressToneOf };
