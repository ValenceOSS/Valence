type Doing = 'watching' | 'listening' | 'reading' | 'online';

type OpenSession = {
  accountId: string | null;
  isGuest: boolean;
  playback: object | null;
  listening: object | null;
  bookListening: object | null;
  reading: object | null;
};

const RANK: Readonly<Record<Doing, number>> = { watching: 3, listening: 2, reading: 1, online: 0 };

/**
 * What each account is doing on the server right now, from the sessions open: watching something,
 * listening, reading, or only connected. Where somebody has several sessions open at once, what
 * they are doing in the busiest of them is what counts, watching first. A guest's session belongs
 * to nobody on the list and is left out.
 *
 * @param sessions - The sessions open now.
 * @returns What each account with one open is doing, by account.
 */
const whatAccountsAreDoing = (sessions: readonly OpenSession[]): ReadonlyMap<string, Doing> => {
  const doing = new Map<string, Doing>();

  for (const session of sessions) {
    if (session.accountId === null || session.isGuest) {
      continue;
    }

    const now: Doing =
      session.playback !== null
        ? 'watching'
        : session.listening !== null || session.bookListening !== null
          ? 'listening'
          : session.reading !== null
            ? 'reading'
            : 'online';
    const held = doing.get(session.accountId);

    if (held === undefined || RANK[now] > RANK[held]) {
      doing.set(session.accountId, now);
    }
  }

  return doing;
};

export type { Doing };
export { whatAccountsAreDoing };
