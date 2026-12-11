import { sayingCount } from '@ValenceI18n/sayingCount';
import type { Said } from '@ValenceI18n/SaidSchema';
import type { SentDownloadRecord } from '@ValenceRequests/downloads/SentDownloadRecord';
import { saying } from '@ValenceI18n/saying';

type DownloadRules = {
  metadataForMs: number | null;
  stalledForMs: number | null;
  settlesForMs: number;
  wouldTakeLongerThanMs: number | null;
};

type Judged = {
  isDoomed: boolean;
  reason: Said | null;
};

const SECOND = 1000;

const FINE: Judged = { isDoomed: false, reason: null };

/**
 * Says how long something would take, in the largest unit that still says something.
 *
 * @param ms - How long.
 * @returns Such as `3 hours` or `11 days`.
 */
const roughly = (ms: number): Said => {
  const hours = ms / (60 * 60 * SECOND);

  return hours < 48
    ? sayingCount('common.count.hours', Math.max(1, Math.round(hours)))
    : sayingCount('common.count.days', Math.round(hours / 24));
};

/**
 * Decides whether a download is never going to arrive, so the next best release can be tried.
 *
 * Five ways it can be doomed, each of which a person watching the client would call it dead:
 *
 * It failed, which the client has said outright.
 *
 * It never started on Soulseek: it has sat in the queue of the one person sharing it, nothing yet
 * sent, for as long as a magnet may go without its file list, where somebody else may send it now.
 *
 * It never learned what it was. A magnet link has to find somebody willing to tell it what files it
 * holds before it can fetch any of them, and one whose tracker is gone or whose swarm is empty sits
 * there knowing nothing. Judged only on torrents, and only once enough time has passed that a
 * healthy one would have managed it, because a usenet download has no such step and a torrent that
 * has its metadata has a size.
 *
 * It stalled: the client itself says there is nobody to fetch it from, and has said so for long
 * enough that it is not a passing gap in the swarm. A stalled download is judged on that alone —
 * it has by definition stopped moving, and reporting it as too slow would be saying something less
 * true than what the client already said.
 *
 * Or it is moving, but not fast enough to matter. The question asked is not how fast it is going —
 * a slow download of something small still arrives — but whether, at the rate it has averaged, it
 * would still be going long after anybody cared. That question spares a download at 99% that has
 * slowed to a crawl, which a speed limit would throw away with minutes to go.
 *
 * Nothing is judged before it has had time to settle. Every torrent starts at nought bytes a
 * second, and a rule that did not wait would drop every one of them.
 *
 * Nothing waiting in the client's own queue is judged at all, and the rate is measured from when a
 * download first moved rather than from when it was sent: one that waited six hours behind others
 * and then reached one percent looked set to take weeks, and was deleted with its data.
 *
 * A download the client is checking, moving or unpacking is left alone too. A check counts its
 * bytes again from nothing, and judged on that it would look like one that had barely started.
 *
 * Any of the last three can be turned off by leaving its wait empty, and a download it would have
 * given up on is left to carry on. A download somebody has paused is never given up on, even once
 * it is going again: they have taken it in hand, and its average rate counts the pause against it.
 *
 * @param download - The download as the client last left it.
 * @param now - The clock.
 * @param rules - How long to allow for each of those.
 * @returns Whether to give up on it, and what to say.
 */
const judgeDownload = (
  download: Pick<
    SentDownloadRecord,
    | 'protocol'
    | 'state'
    | 'problem'
    | 'sizeBytes'
    | 'doneBytes'
    | 'sentAt'
    | 'startedAt'
    | 'updatedAt'
    | 'wasPaused'
  >,
  now: Date,
  rules: DownloadRules,
): Judged => {
  const since = now.getTime() - Date.parse(download.sentAt);
  const done = download.doneBytes ?? 0;

  if (
    download.protocol === 'soulseek' &&
    download.state === 'queued' &&
    !download.wasPaused &&
    done === 0 &&
    rules.metadataForMs !== null &&
    since >= rules.metadataForMs
  ) {
    return {
      isDoomed: true,
      reason: saying('requests.downloads.judgeDownload.nobodyStartedSendingIt'),
    };
  }

  if (
    download.state === 'done' ||
    download.state === 'paused' ||
    download.state === 'processing' ||
    download.state === 'queued' ||
    download.wasPaused
  ) {
    return FINE;
  }

  if (download.state === 'failed') {
    return { isDoomed: true, reason: download.problem ?? saying('common.theDownloadFailed') };
  }

  const isWithoutMetadata =
    download.protocol === 'torrent' &&
    (download.state === 'metadata' || download.sizeBytes === null) &&
    done === 0;

  if (isWithoutMetadata && rules.metadataForMs !== null && since >= rules.metadataForMs) {
    return {
      isDoomed: true,
      reason: saying('requests.downloads.judgeDownload.itNeverGotItsFileList'),
    };
  }

  if (download.state === 'stalled') {
    return rules.stalledForMs !== null &&
      now.getTime() - Date.parse(download.updatedAt) >= rules.stalledForMs
      ? {
          isDoomed: true,
          reason: saying('requests.downloads.judgeDownload.itStalledWithNobodyToFetch'),
        }
      : FINE;
  }

  if (
    rules.wouldTakeLongerThanMs === null ||
    download.startedAt === null ||
    download.sizeBytes === null ||
    done <= 0
  ) {
    return FINE;
  }

  const going = now.getTime() - Date.parse(download.startedAt);

  if (going < rules.settlesForMs) {
    return FINE;
  }

  const left = download.sizeBytes - done;

  if (left <= 0) {
    return FINE;
  }

  const wouldTake = (left / done) * going;

  return wouldTake <= rules.wouldTakeLongerThanMs
    ? FINE
    : {
        isDoomed: true,
        reason: saying('requests.downloads.judgeDownload.atTheRateItIsGoing', {
          wouldTake: roughly(wouldTake),
        }),
      };
};

export type { DownloadRules, Judged };

export { judgeDownload };
