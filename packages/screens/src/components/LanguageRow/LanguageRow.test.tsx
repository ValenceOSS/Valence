import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { aViewerProfile } from '@ValenceClient/testing/aViewerProfile';
import { fetchProfileList } from '@ValenceClient/profiles/fetchProfileList';
import { useProfileChange } from '@ValenceClient/profiles/useProfileChange';
import { platformInUse } from '@ValenceClient/platform/installPlatform';
import { LANGUAGES_IN_USE_KEY } from '@ValenceClient/language/LANGUAGES_IN_USE_KEY';
import { languageName } from '@ValenceI18n/languageName';
import type { ProfileChange } from '@ValenceClient/profiles/ProfileChange';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import { LanguageRow } from './LanguageRow';

const notify = vi.hoisted(() => ({ failed: vi.fn() }));

vi.mock('@ValenceUI/notify', () => ({ notify }));
vi.mock('@ValenceClient/profiles/fetchProfileList', () => ({ fetchProfileList: vi.fn() }));
vi.mock('@ValenceClient/profiles/useProfileChange', () => ({ useProfileChange: vi.fn() }));

const change = vi.fn<(part: ProfileChange) => Promise<boolean>>();

/**
 * Has the profile watching read as the one given.
 *
 * @param profile - The profile watching.
 */
const watching = (profile: ViewerProfile): void => {
  vi.mocked(fetchProfileList).mockResolvedValue({
    profiles: [profile],
    chosenProfileId: profile.id,
  });
};

/**
 * Waits for the language choice to be ready to change.
 *
 * @returns The choice.
 */
const ready = async (): Promise<HTMLElement> => {
  const choice = screen.getByRole('button', { name: 'Language' });

  await waitFor(() => {
    expect(choice).toBeEnabled();
  });

  return choice;
};

beforeEach(() => {
  notify.failed.mockReset();
  change.mockReset().mockResolvedValue(true);
  vi.mocked(useProfileChange).mockReset().mockReturnValue(change);
  vi.mocked(fetchProfileList).mockReset();
  watching(aViewerProfile({ id: 'dan', language: null }));
});

describe('LanguageRow', () => {
  it('follows this device where the profile has chosen no language', async () => {
    renderInAnAddress(<LanguageRow />);

    expect(await ready()).toHaveTextContent('Same as this device');
  });

  it('sends a language the moment it is chosen', async () => {
    const user = userEvent.setup();

    renderInAnAddress(<LanguageRow />);

    await user.click(await ready());
    await user.click(await screen.findByRole('menuitemradio', { name: languageName('fr') }));

    expect(change).toHaveBeenCalledWith({ language: 'fr' });
  });

  it('sends no language where it is set to follow this device again', async () => {
    const user = userEvent.setup();

    watching(aViewerProfile({ id: 'dan', language: 'fr' }));
    renderInAnAddress(<LanguageRow />);

    const choice = await ready();

    expect(choice).toHaveTextContent(languageName('fr'));

    await user.click(choice);
    await user.click(await screen.findByRole('menuitemradio', { name: 'Same as this device' }));

    expect(change).toHaveBeenCalledWith({ language: null });
  });

  it('names the server’s language where following it is what choosing none does', async () => {
    platformInUse().store.write(
      LANGUAGES_IN_USE_KEY,
      JSON.stringify({ server: 'de', profile: null }),
    );

    renderInAnAddress(<LanguageRow />);

    expect(await ready()).toHaveTextContent(`Same as the server (${languageName('de')})`);
  });

  it('is told when the language was kept', async () => {
    const user = userEvent.setup();
    const onKept = vi.fn();

    renderInAnAddress(<LanguageRow onKept={onKept} />);

    await user.click(await ready());
    await user.click(await screen.findByRole('menuitemradio', { name: languageName('fr') }));

    await waitFor(() => {
      expect(onKept).toHaveBeenCalledTimes(1);
    });
  });

  it('says so where the language could not be saved', async () => {
    const user = userEvent.setup();

    change.mockResolvedValue(false);
    renderInAnAddress(<LanguageRow />);

    await user.click(await ready());
    await user.click(await screen.findByRole('menuitemradio', { name: languageName('fr') }));

    await waitFor(() => {
      expect(notify.failed).toHaveBeenCalledWith('Couldn’t save your changes.');
    });
  });

  it('sets a display name so devtools can identify it', () => {
    expect(LanguageRow.displayName).toBe('LanguageRow');
  });
});
