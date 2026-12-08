import type { FilingBoard } from '@ValenceRequests/downloads/FilingBoard';
import type { FilingProgress } from '@ValenceContracts/schemas/DownloadQueue';

/**
 * Keeps, in memory, which finished download is being imported right now and which are lined up
 * behind it, and how far the one importing has got, so the queue can say so while an import that
 * copies a large file takes minutes. A
 * download somebody asked to import now goes first, and stays lined up until a pass begins it, even
 * where they asked while another pass was already under way: a pass lets go only of what was asked
 * before it began, so asking again during it is kept for the next. An import stops being said to be
 * under way the moment its attempt ends. Nothing is kept across a restart, so nothing is ever left
 * saying it is importing.
 *
 * @returns The board.
 */
const createFilingBoard = (): FilingBoard => {
  const lined = new Set<string>();
  const asking = new Map<string, number>();
  let asks = 0;
  let importing: string | null = null;
  let progress: FilingProgress | null = null;

  return {
    stateOf: (downloadId) =>
      importing === downloadId
        ? 'importing'
        : lined.has(downloadId) || asking.has(downloadId)
          ? 'waiting'
          : null,

    line: (downloadIds) => {
      for (const downloadId of downloadIds) {
        lined.add(downloadId);
      }
    },

    begin: (downloadId) => {
      importing = downloadId;
      progress = null;
      lined.delete(downloadId);
      asking.delete(downloadId);
    },

    idle: () => {
      importing = null;
      progress = null;
    },

    report: (downloadId, reported) => {
      if (importing === downloadId) {
        progress = reported;
      }
    },

    progressOf: (downloadId) => (importing === downloadId ? progress : null),

    ask: (downloadId) => {
      asks += 1;
      asking.set(downloadId, asks);
    },

    asked: () => [...asking.keys()],

    isAsked: (downloadId) => asking.has(downloadId),

    mark: () => asks,

    settle: (askedUpTo) => {
      importing = null;
      progress = null;
      lined.clear();

      for (const [downloadId, asked] of asking) {
        if (asked <= askedUpTo) {
          asking.delete(downloadId);
        }
      }
    },
  };
};

export { createFilingBoard };
