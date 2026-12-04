import { z } from 'zod';
import { readSearch } from '@ValenceClient/navigation/readSearch';

const ACCOUNT_OPENS_ON = 'profile';

const SECTIONS = [
  'home',
  'shows',
  'films',
  'live',
  'new',
  'favourites',
  'read',
  'music',
  'requests',
  'calendar',
  'search',
  'account',
] as const;

const SectionSchema = z.enum(SECTIONS);

const PATH_OF_MUSIC = 'audio';

type Place = {
  section: (typeof SECTIONS)[number];
  search: string;
  inspecting: string | null;
  book: string | null;
  show: string | null;
  collection: string | null;
  person: number | null;
  shareToken: string | null;
  playing: string | null;
  party: string | null;
  genre: string | null;
  filters: string | null;
  library: string | null;
  account: string | null;
  downloads: boolean;
  listen: string | null;
  asking: string | null;
  requestsView: string | null;
  calendarView: string | null;
  calendarDay: string | null;
};

const HOME: Place = {
  section: 'home',
  search: '',
  inspecting: null,
  book: null,
  show: null,
  collection: null,
  person: null,
  shareToken: null,
  playing: null,
  party: null,
  genre: null,
  filters: null,
  library: null,
  account: null,
  downloads: false,
  listen: null,
  asking: null,
  requestsView: null,
  calendarView: null,
  calendarDay: null,
};

/**
 * Reads where the application should be out of a path and whatever sat after the question mark.
 *
 * Anything unrecognised lands on the home page rather than failing: an address is something people
 * edit, share and keep, and a bad one should arrive somewhere sensible.
 *
 * The music section lives at `/audio`; `/music`, where it used to be, still arrives there.
 *
 * An account is a dialog rather than a section, so `/account` arrives at the home page with the
 * dialog open. Search is a page of its own, and `?search=open` links arrive there. `/admin` is a
 * real page of its own, handled by the router before this is ever asked.
 *
 * @param pathname - The path, which decides the section and what is playing.
 * @param query - What sat after the question mark, however the router handed it over.
 * @returns Where to be: the section, what is open, and what is playing.
 */
const placeIn = (pathname: string, query: Record<string, string>): Place => {
  const [, first = '', second = ''] = pathname.split('/');
  const section = SectionSchema.safeParse(first === PATH_OF_MUSIC ? 'music' : first);
  const said = readSearch(query);

  const named = section.success && section.data !== 'account' ? section.data : 'home';

  return {
    section: said.search === 'open' ? 'search' : named,
    search: said.q ?? '',
    inspecting: first === 'media' && second !== '' ? second : (said.item ?? null),
    book: said.book ?? null,
    show: said.show ?? null,
    collection: said.collection ?? null,
    person: said.person ?? null,
    shareToken: first === 'share' && second !== '' ? decodeURIComponent(second) : null,
    playing: first === 'watch' && second !== '' ? second : null,
    party: said.party ?? null,
    genre: said.genre ?? null,
    filters: said.filters ?? null,
    library: said.library ?? null,
    account: said.account ?? (first === 'account' ? ACCOUNT_OPENS_ON : null),
    downloads: said.downloads === 'open' || first === 'downloads',
    listen: first === 'music' || first === PATH_OF_MUSIC ? (said.listen ?? null) : null,
    asking: said.ask ?? null,
    requestsView: first === 'requests' ? (said.view ?? null) : null,
    calendarView: first === 'calendar' ? (said.view ?? null) : null,
    calendarDay: first === 'calendar' ? (said.on ?? null) : null,
  };
};

/**
 * Reads where the application should be out of a whole address, for anything holding one rather than
 * a router location.
 *
 * @param url - The address to read.
 * @returns Where to be.
 */
const readLocation = (url: string): Place => {
  const parsed = URL.parse(url);

  if (parsed === null) {
    return HOME;
  }

  return placeIn(parsed.pathname, Object.fromEntries(parsed.searchParams));
};

/**
 * Writes where the application is back as an address. Watching owns the path, since it is the thing
 * worth sending somebody — and a watch party rides beside it, because the party is the thing worth
 * sending when there is one; everything else is a query, since it sits over whatever section it was
 * opened from and should return there when it closes. No second is written beside what is playing —
 * where something resumes from is a fact the server holds, and a copy in the address would be free
 * to disagree with it.
 *
 * @param place - Where the application is.
 * @returns The address to put in the bar.
 */
const writeLocation = (place: Place): string => {
  if (place.shareToken !== null) {
    return `/share/${encodeURIComponent(place.shareToken)}`;
  }

  if (place.playing !== null) {
    return place.party === null
      ? `/watch/${place.playing}`
      : `/watch/${place.playing}?party=${encodeURIComponent(place.party)}`;
  }

  const query = new URLSearchParams();

  if (place.search !== '' && place.section === 'search') {
    query.set('q', place.search);
  }

  if (place.show !== null) {
    query.set('show', place.show);
  }

  if (place.collection !== null) {
    query.set('collection', place.collection);
  }

  if (place.person !== null) {
    query.set('person', place.person.toString());
  }

  if (place.inspecting !== null) {
    query.set('item', place.inspecting);
  }

  if (place.book !== null) {
    query.set('book', place.book);
  }

  if (place.genre !== null) {
    query.set('genre', place.genre);
  }

  if (place.filters !== null) {
    query.set('filters', place.filters);
  }

  if (place.library !== null) {
    query.set('library', place.library);
  }

  if (place.account !== null) {
    query.set('account', place.account);
  }

  if (place.downloads) {
    query.set('downloads', 'open');
  }

  if (place.listen !== null && place.section === 'music') {
    query.set('listen', place.listen);
  }

  if (place.asking !== null) {
    query.set('ask', place.asking);
  }

  if (place.requestsView !== null && place.section === 'requests') {
    query.set('view', place.requestsView);
  }

  if (place.calendarView !== null && place.section === 'calendar') {
    query.set('view', place.calendarView);
  }

  if (place.calendarDay !== null && place.section === 'calendar') {
    query.set('on', place.calendarDay);
  }

  if (place.party !== null && place.section === 'music') {
    query.set('party', place.party);
  }

  const rest = query.toString();

  const path =
    place.section === 'home' ? '' : place.section === 'music' ? PATH_OF_MUSIC : place.section;

  return `/${path}${rest === '' ? '' : `?${rest}`}`;
};

export type { Place };

export { readLocation, placeIn, writeLocation, SECTIONS, HOME, ACCOUNT_OPENS_ON };
