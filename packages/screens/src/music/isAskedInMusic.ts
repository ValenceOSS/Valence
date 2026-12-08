import { isMusicRequest } from '@ValenceContracts/functions/isMusicRequest';
import { readAsking } from '@ValenceScreens/components/AskableDialog/readAsking';

/**
 * Whether an artist or album to ask for opens as a page of the music section rather than as a
 * dialog over everything, which it does while the music section is the one open.
 *
 * @param section - Which section is open.
 * @param asking - What the address is asking about, or nothing.
 * @returns Whether it is a page of the music section.
 */
const isAskedInMusic = (section: string, asking: string | null): boolean => {
  const named = readAsking(asking);

  return section === 'music' && named !== null && isMusicRequest(named.kind);
};

export { isAskedInMusic };
