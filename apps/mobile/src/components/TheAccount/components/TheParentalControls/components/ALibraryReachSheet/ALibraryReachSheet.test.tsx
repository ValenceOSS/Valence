import { fireEvent, render, screen, userEvent } from '@testing-library/react-native';
import type { ProfileLibrary } from '@ValenceContracts/schemas/ProfileLibraries';
import { say } from '@ValenceI18n/say';
import { ALibraryReachSheet } from './ALibraryReachSheet';

const aShelf = (overrides: Partial<ProfileLibrary> = {}): ProfileLibrary => ({
  id: 'films',
  name: 'Films',
  kind: 'movies',
  mayView: true,
  maximumAge: null,
  allowsUnrated: false,
  accountMaximumAge: null,
  ...overrides,
});

const NO_ACCESS = say('screens.libraryReachList.noAccess');

const NO_CEILING = say('common.noCeiling');

const UP_TO_12 = say('screens.adminArea.ageChoices.upTo12');

const UP_TO_15 = say('screens.adminArea.ageChoices.upTo15');

const UP_TO_18 = say('screens.adminArea.ageChoices.upTo18');

const ALLOW_UNRATED = say('common.allowUnrated');

describe('ALibraryReachSheet', () => {
  it('draws nothing while there is no library to choose for', async () => {
    await render(
      <ALibraryReachSheet
        shelf={null}
        whose="Sam"
        isKids={false}
        onChange={jest.fn()}
        onClose={jest.fn()}
      />,
    );

    expect(screen.queryByRole('button', { name: NO_ACCESS })).toBeNull();
  });

  it('says whose reach it is in which library', async () => {
    await render(
      <ALibraryReachSheet
        shelf={aShelf()}
        whose="Sam"
        isKids={false}
        onChange={jest.fn()}
        onClose={jest.fn()}
      />,
    );

    expect(
      screen.getByLabelText(
        say('screens.libraryReachList.whatNameCanWatchInLibrary', {
          name: 'Sam',
          library: 'Films',
        }),
      ),
    ).toBeTruthy();
    expect(screen.getByText('Films')).toBeTruthy();
  });

  it('marks no access chosen for a library the profile is kept out of', async () => {
    await render(
      <ALibraryReachSheet
        shelf={aShelf({ mayView: false })}
        whose="Sam"
        isKids={false}
        onChange={jest.fn()}
        onClose={jest.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: NO_ACCESS })).toBeSelected();
  });

  it('keeps the profile out of the library', async () => {
    const onChange = jest.fn();
    const shelf = aShelf();

    await render(
      <ALibraryReachSheet
        shelf={shelf}
        whose="Sam"
        isKids={false}
        onChange={onChange}
        onClose={jest.fn()}
      />,
    );
    await userEvent.press(screen.getByRole('button', { name: NO_ACCESS }));

    expect(onChange).toHaveBeenCalledWith(shelf, { mayView: false });
  });

  it('marks the age the profile is held to', async () => {
    await render(
      <ALibraryReachSheet
        shelf={aShelf({ maximumAge: 12 })}
        whose="Sam"
        isKids={false}
        onChange={jest.fn()}
        onClose={jest.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: UP_TO_12 })).toBeSelected();
    expect(screen.getByRole('button', { name: NO_CEILING })).not.toBeSelected();
  });

  it('marks no limit chosen for a library the profile watches all of', async () => {
    await render(
      <ALibraryReachSheet
        shelf={aShelf()}
        whose="Sam"
        isKids={false}
        onChange={jest.fn()}
        onClose={jest.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: NO_CEILING })).toBeSelected();
  });

  it('lets a profile kept out in again, up to the age chosen', async () => {
    const onChange = jest.fn();
    const shelf = aShelf({ mayView: false });

    await render(
      <ALibraryReachSheet
        shelf={shelf}
        whose="Sam"
        isKids={false}
        onChange={onChange}
        onClose={jest.fn()}
      />,
    );
    await userEvent.press(screen.getByRole('button', { name: UP_TO_15 }));

    expect(onChange).toHaveBeenCalledWith(shelf, { mayView: true, maximumAge: 15 });
  });

  it('lifts the limit of a profile already let in, without letting it in again', async () => {
    const onChange = jest.fn();
    const shelf = aShelf({ maximumAge: 12 });

    await render(
      <ALibraryReachSheet
        shelf={shelf}
        whose="Sam"
        isKids={false}
        onChange={onChange}
        onClose={jest.fn()}
      />,
    );
    await userEvent.press(screen.getByRole('button', { name: NO_CEILING }));

    expect(onChange).toHaveBeenCalledWith(shelf, { maximumAge: null });
  });

  it('offers no age above the account’s own', async () => {
    await render(
      <ALibraryReachSheet
        shelf={aShelf({ accountMaximumAge: 15 })}
        whose="Sam"
        isKids={false}
        onChange={jest.fn()}
        onClose={jest.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: UP_TO_15 })).toBeTruthy();
    expect(screen.queryByRole('button', { name: UP_TO_18 })).toBeNull();
  });

  it('offers a child no age above a child’s, and never no limit', async () => {
    await render(
      <ALibraryReachSheet
        shelf={aShelf()}
        whose="Sam"
        isKids
        onChange={jest.fn()}
        onClose={jest.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: UP_TO_12 })).toBeTruthy();
    expect(screen.queryByRole('button', { name: UP_TO_15 })).toBeNull();
    expect(screen.queryByRole('button', { name: NO_CEILING })).toBeNull();
  });

  it('only lets a library with no ratings in, all of it', async () => {
    const onChange = jest.fn();
    const shelf = aShelf({ id: 'songs', name: 'Songs', kind: 'music', mayView: false });

    await render(
      <ALibraryReachSheet
        shelf={shelf}
        whose="Sam"
        isKids
        onChange={onChange}
        onClose={jest.fn()}
      />,
    );

    expect(screen.queryByRole('button', { name: UP_TO_12 })).toBeNull();

    await userEvent.press(screen.getByRole('button', { name: say('common.allowed') }));

    expect(onChange).toHaveBeenCalledWith(shelf, { mayView: true, maximumAge: null });
  });

  it('offers to let unrated titles through only once an age is set', async () => {
    const drawn = await render(
      <ALibraryReachSheet
        shelf={aShelf()}
        whose="Sam"
        isKids={false}
        onChange={jest.fn()}
        onClose={jest.fn()}
      />,
    );

    expect(screen.queryByRole('switch', { name: ALLOW_UNRATED })).toBeNull();

    await drawn.rerender(
      <ALibraryReachSheet
        shelf={aShelf({ maximumAge: 12, allowsUnrated: true })}
        whose="Sam"
        isKids={false}
        onChange={jest.fn()}
        onClose={jest.fn()}
      />,
    );

    expect(screen.getByRole('switch', { name: ALLOW_UNRATED, checked: true })).toBeTruthy();
  });

  it('offers nothing about unrated titles where the profile is kept out', async () => {
    await render(
      <ALibraryReachSheet
        shelf={aShelf({ mayView: false, maximumAge: 12 })}
        whose="Sam"
        isKids={false}
        onChange={jest.fn()}
        onClose={jest.fn()}
      />,
    );

    expect(screen.queryByRole('switch', { name: ALLOW_UNRATED })).toBeNull();
  });

  it('lets unrated titles through, keeping the age set', async () => {
    const onChange = jest.fn();
    const shelf = aShelf({ maximumAge: 12 });

    await render(
      <ALibraryReachSheet
        shelf={shelf}
        whose="Sam"
        isKids={false}
        onChange={onChange}
        onClose={jest.fn()}
      />,
    );
    await fireEvent(screen.getByRole('switch', { name: ALLOW_UNRATED }), 'valueChange', true);

    expect(onChange).toHaveBeenCalledWith(shelf, { allowsUnrated: true, maximumAge: 12 });
  });

  it('is put away when asked', async () => {
    const onClose = jest.fn();

    await render(
      <ALibraryReachSheet
        shelf={aShelf()}
        whose="Sam"
        isKids={false}
        onChange={jest.fn()}
        onClose={onClose}
      />,
    );
    const [close] = screen.getAllByRole('button', { name: say('common.close') });

    if (close === undefined) {
      throw new Error('The sheet offers no way to close it.');
    }

    await userEvent.press(close);

    expect(onClose).toHaveBeenCalled();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ALibraryReachSheet.displayName).toBe('ALibraryReachSheet');
  });
});
