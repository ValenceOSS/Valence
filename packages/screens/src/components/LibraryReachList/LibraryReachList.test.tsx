import { Film as FilmIcon } from '@keyline-icons/react/fill';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { describeCeiling } from '@ValenceContracts/schemas/LibraryAccess';
import type { LibraryKind } from '@ValenceContracts/schemas/Library';
import type { LibraryReach } from '@ValenceContracts/schemas/LibraryAccess';
import { say } from '@ValenceI18n/say';
import { LibraryReachList } from './LibraryReachList';

const SHELF: LibraryReach = {
  id: '2b6f0cc9-04f0-4f26-9f1a-1d5b2ea92d9f',
  name: 'Films',
  mayView: false,
  maximumAge: null,
  allowsUnrated: false,
};

const LIMITED: LibraryReach = { ...SHELF, mayView: true, maximumAge: 12 };

/**
 * What the row of one library is called, as the person deciding hears it.
 *
 * @param library - The library's name.
 * @returns Its accessible name.
 */
const rowName = (library: string) =>
  say('screens.libraryReachList.whatNameCanWatchInLibrary', { name: 'Kit', library });

/**
 * Opens the menu of the films library.
 *
 * @returns The user driving it.
 */
const openFilms = async () => {
  const actor = userEvent.setup();

  await actor.click(screen.getByRole('button', { name: rowName('Films') }));

  return actor;
};

describe('LibraryReachList', () => {
  it('says there is nothing to decide where there are no libraries', () => {
    render(<LibraryReachList shelves={[]} whose="Kit" onChange={vi.fn()} />);

    expect(screen.getByText(say('common.thereAreNoLibrariesYet'))).toBeInTheDocument();
  });

  it('makes each library one whole row that opens its menu, holding its name and reach', () => {
    render(
      <LibraryReachList
        shelves={[LIMITED, { ...SHELF, id: 'shows', name: 'Shows' }]}
        whose="Kit"
        onChange={vi.fn()}
      />,
    );

    const films = screen.getByRole('button', { name: rowName('Films') });

    expect(screen.getAllByRole('button')).toHaveLength(2);
    expect(films).toHaveTextContent('Films');
    expect(films).toHaveTextContent(describeCeiling(12));
    expect(films).toHaveClass('w-full');
  });

  it('sets each linked server’s libraries apart under its name, after this server’s own', () => {
    const ours = { ...SHELF, id: '00000000-0000-4000-8000-0000000000a1', name: 'Films' };
    const theirs = { ...SHELF, id: '00000000-0000-4000-8000-0000000000a2', name: 'Shows' };

    render(
      <LibraryReachList
        shelves={[theirs, ours]}
        whose="Kit"
        onChange={vi.fn()}
        hereFace={<span>H</span>}
        serverOf={(shelf) =>
          shelf.id === theirs.id
            ? { id: 'marques', name: 'Marques’s server', face: <span>M</span> }
            : null
        }
      />,
    );

    const linked = screen.getByRole('region', {
      name: say('common.fromName', { name: 'Marques’s server' }),
    });
    const here = screen.getByRole('region', { name: say('common.thisServer') });

    expect(within(linked).getByText('Shows')).toBeInTheDocument();
    expect(within(linked).getByText('M')).toBeInTheDocument();
    expect(within(linked).queryByText('Films')).not.toBeInTheDocument();
    expect(within(here).getByText('Films')).toBeInTheDocument();
    expect(within(here).getByText('H')).toBeInTheDocument();
    expect(here.compareDocumentPosition(linked) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('puts no heading over this server’s libraries where none comes from elsewhere', () => {
    render(<LibraryReachList shelves={[SHELF]} whose="Kit" onChange={vi.fn()} />);

    expect(screen.queryByRole('region')).not.toBeInTheDocument();
    expect(screen.queryByText(say('common.thisServer'))).not.toBeInTheDocument();
  });

  it('draws each library with its plain icon where it has one', () => {
    const plain = render(<LibraryReachList shelves={[SHELF]} whose="Kit" onChange={vi.fn()} />);
    const without = plain.container.querySelectorAll('svg').length;

    plain.unmount();

    const { container } = render(
      <LibraryReachList
        shelves={[SHELF]}
        whose="Kit"
        onChange={vi.fn()}
        lookOf={() => ({ icon: FilmIcon, colour: 'red' })}
      />,
    );

    expect(container.querySelectorAll('svg')).toHaveLength(without + 1);
  });

  it('says what each library is set to on its row', () => {
    const music: LibraryReach & { kind: LibraryKind } = {
      ...SHELF,
      id: 'music',
      name: 'Music',
      mayView: true,
      kind: 'music',
    };

    render(
      <LibraryReachList
        shelves={[
          SHELF,
          { ...LIMITED, id: 'shows', name: 'Shows' },
          { ...LIMITED, id: 'anime', name: 'Anime', allowsUnrated: true },
          { ...SHELF, id: 'home', name: 'Home videos', mayView: true },
          music,
        ]}
        whose="Kit"
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: rowName('Films') })).toHaveTextContent(
      say('screens.libraryReachList.noAccess'),
    );
    expect(screen.getByRole('button', { name: rowName('Shows') })).toHaveTextContent(
      describeCeiling(12),
    );
    expect(screen.getByRole('button', { name: rowName('Anime') })).toHaveTextContent(
      say('screens.libraryReachList.ceilingAndUnrated', { ceiling: describeCeiling(12) }),
    );
    expect(screen.getByRole('button', { name: rowName('Home videos') })).toHaveTextContent(
      describeCeiling(null),
    );
    expect(screen.getByRole('button', { name: rowName('Music') })).toHaveTextContent(
      say('common.allowed'),
    );
  });

  it('gives a library they had no access to, at the age chosen for it', async () => {
    const onChange = vi.fn();

    render(<LibraryReachList shelves={[SHELF]} whose="Kit" onChange={onChange} />);

    const actor = await openFilms();

    await actor.click(
      await screen.findByRole('menuitemradio', {
        name: new RegExp(`^${say('screens.adminArea.ageChoices.upTo12')}`, 'u'),
      }),
    );

    expect(onChange).toHaveBeenCalledWith(SHELF, { mayView: true, maximumAge: 12 });
  });

  it('changes only the age of a library they can already watch', async () => {
    const onChange = vi.fn();

    render(<LibraryReachList shelves={[LIMITED]} whose="Kit" onChange={onChange} />);

    const actor = await openFilms();

    await actor.click(
      await screen.findByRole('menuitemradio', {
        name: new RegExp(`^${say('common.noCeiling')}`, 'u'),
      }),
    );

    expect(onChange).toHaveBeenCalledWith(LIMITED, { maximumAge: null });
  });

  it('takes a library away', async () => {
    const onChange = vi.fn();

    render(<LibraryReachList shelves={[LIMITED]} whose="Kit" onChange={onChange} />);

    const actor = await openFilms();

    await actor.click(
      await screen.findByRole('menuitemradio', {
        name: new RegExp(`^${say('screens.libraryReachList.noAccess')}`, 'u'),
      }),
    );

    expect(onChange).toHaveBeenCalledWith(LIMITED, { mayView: false });
  });

  it('lets unrated titles in where a library is limited, ticked once they are', async () => {
    const onChange = vi.fn();

    render(<LibraryReachList shelves={[LIMITED]} whose="Kit" onChange={onChange} />);

    const actor = await openFilms();
    const unrated = await screen.findByRole('menuitemcheckbox', {
      name: say('common.allowUnrated'),
    });

    expect(unrated).not.toBeChecked();

    await actor.click(unrated);

    expect(onChange).toHaveBeenCalledWith(LIMITED, { allowsUnrated: true, maximumAge: 12 });
  });

  it('offers no unrated choice where there is no limit for it to get through', async () => {
    render(
      <LibraryReachList shelves={[{ ...SHELF, mayView: true }]} whose="Kit" onChange={vi.fn()} />,
    );

    await openFilms();
    await screen.findByRole('menuitemradio', {
      name: new RegExp(`^${say('screens.libraryReachList.noAccess')}`, 'u'),
    });

    expect(screen.queryByRole('menuitemcheckbox')).not.toBeInTheDocument();
  });

  it('says what the caller has to say under a library’s name', () => {
    render(
      <LibraryReachList
        shelves={[SHELF, { ...SHELF, id: 'films-2' }]}
        whose="Kit"
        onChange={vi.fn()}
        describe={(shelf) => (shelf.id === 'films-2' ? '8 items' : null)}
      />,
    );

    expect(screen.getByText('8 items')).toBeInTheDocument();
  });

  it('offers only the ages it is given, after no access', async () => {
    render(
      <LibraryReachList
        shelves={[LIMITED]}
        whose="Kit"
        onChange={vi.fn()}
        agesFor={() => [{ id: 'none', label: say('common.allowed') }]}
      />,
    );

    await openFilms();

    expect(
      (await screen.findAllByRole('menuitemradio')).map((option) => option.textContent),
    ).toEqual([
      say('screens.libraryReachList.noAccess') +
        say('screens.libraryReachList.nothingInThisLibrary'),
      say('common.allowed'),
    ]);
  });

  it('holds the library whose change is being kept still until it is kept', () => {
    render(
      <LibraryReachList
        shelves={[SHELF]}
        whose="Kit"
        onChange={vi.fn()}
        changing={new Set([SHELF.id])}
      />,
    );

    expect(screen.getByRole('button', { name: rowName('Films') })).toBeDisabled();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(LibraryReachList.displayName).toBe('LibraryReachList');
  });
});
