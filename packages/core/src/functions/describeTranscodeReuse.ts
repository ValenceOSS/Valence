import type { TranscodeReuse } from '@ValenceContracts/schemas/TranscodeReuse';
import { t } from '@ValenceI18n/t';

/**
 * Writes what a session found already made when it started, for a viewer's statistics panel and an
 * operator's session list alike — both are asking the same question, which is whether the server is
 * working for this stream or handing back something it had already done.
 *
 * `partial` is a resumed session rather than a finished one: the run starts where the segments on
 * disk stop being trustworthy, so the work behind them is not done twice, but an encoder is still
 * busy on the rest. An operator reading it should expect load, which is why it does not read as a
 * transcode that costs nothing.
 *
 * `shared` counts only devices still holding the session, so a viewer who has closed their tab is
 * not somebody the next arrival is told they are sharing with.
 *
 * @param reuse - What the media service reported, or null where it was never asked — direct play,
 *   the one mode with no transcode to reuse.
 * @returns The sentence to show.
 */
const describeTranscodeReuse = (reuse: TranscodeReuse | null): string => {
  if (reuse === null) {
    return t('core.describeTranscodeReuse.nANothingIsBeingTranscoded');
  }

  switch (reuse) {
    case 'whole':
      return t('core.describeTranscodeReuse.yesTheWholeTranscodeWasAlready');
    case 'shared':
      return t('core.describeTranscodeReuse.sharedAnotherViewersTranscodeOfExactly');
    case 'partial':
      return t('core.describeTranscodeReuse.partlyResumedWhereAnEarlierSession');
    case 'none':
      return t('core.describeTranscodeReuse.noThisTranscodeIsBeingMade');
  }
};

export { describeTranscodeReuse };
