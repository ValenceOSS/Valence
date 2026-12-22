import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { changeProfiles } from '@ValenceClient/profiles/changeProfiles';
import { fetchProfilePlugins } from '@ValenceClient/profiles/fetchProfilePlugins';
import { notify } from '@ValenceUI/notify';
import type * as Notify from '@ValenceUI/notify';
import { say } from '@ValenceI18n/say';
import { ChildPlugins } from './ChildPlugins';

vi.mock('@ValenceClient/about/useServerHas', () => ({ useServerHas: vi.fn() }));

vi.mock('@ValenceClient/profiles/changeProfiles', () => ({ changeProfiles: vi.fn() }));

vi.mock('@ValenceClient/profiles/fetchProfilePlugins', () => ({ fetchProfilePlugins: vi.fn() }));

vi.mock('@ValenceUI/notify', async (importOriginal) => {
  const original = await importOriginal<typeof Notify>();

  return { ...original, notify: { ...original.notify, failed: vi.fn() } };
});

const CHILD = { id: '00000000-0000-4000-8000-000000000003', name: 'Sam' };

const GENTLE = {
  id: 'gentle',
  name: 'Gentle picks',
  description: 'Calm things to watch.',
  isAllowed: true,
};

const SWITCH = say('screens.householdProfiles.letNameUsePlugin', {
  name: 'Sam',
  plugin: 'Gentle picks',
});

const drawn = (
  onChanging = vi.fn((then: () => void) => {
    then();
  }),
  accountId?: string,
) => {
  renderInAnAddress(<ChildPlugins profile={CHILD} accountId={accountId} onChanging={onChanging} />);

  return onChanging;
};

beforeEach(() => {
  vi.mocked(useServerHas).mockReturnValue(true);
  vi.mocked(changeProfiles).mockReset().mockResolvedValue(null);
  vi.mocked(fetchProfilePlugins).mockReset().mockResolvedValue([GENTLE]);
  vi.mocked(notify.failed).mockReset();
});

describe('ChildPlugins', () => {
  it('turns a plugin off for the child', async () => {
    drawn();

    const toggle = await screen.findByRole('switch', { name: SWITCH });

    expect(toggle).toBeChecked();

    vi.mocked(fetchProfilePlugins).mockResolvedValue([{ ...GENTLE, isAllowed: false }]);
    await userEvent.click(toggle);

    expect(changeProfiles).toHaveBeenCalledWith({
      path: `/${CHILD.id}/plugins/gentle`,
      method: 'PUT',
      body: { isAllowed: false },
    });
    await waitFor(() => {
      expect(screen.getByRole('switch', { name: SWITCH })).not.toBeChecked();
    });
  });

  it('changes a profile on another account for an administrator', async () => {
    drawn(undefined, 'acc-1');
    await userEvent.click(await screen.findByRole('switch', { name: SWITCH }));

    expect(changeProfiles).toHaveBeenCalledWith(expect.objectContaining({ accountId: 'acc-1' }));
  });

  it('waits for what a change needs first', async () => {
    drawn(vi.fn());
    await userEvent.click(await screen.findByRole('switch', { name: SWITCH }));

    expect(changeProfiles).not.toHaveBeenCalled();
  });

  it('says why a change was refused and puts the switch back', async () => {
    vi.mocked(changeProfiles).mockResolvedValue('No.');
    drawn();
    await userEvent.click(await screen.findByRole('switch', { name: SWITCH }));

    await waitFor(() => {
      expect(notify.failed).toHaveBeenCalledWith('No.');
    });
    expect(screen.getByRole('switch', { name: SWITCH })).toBeChecked();
  });

  it('draws nothing where no plugin says it is suitable for children', async () => {
    vi.mocked(fetchProfilePlugins).mockResolvedValue([]);
    drawn();

    await waitFor(() => {
      expect(fetchProfilePlugins).toHaveBeenCalled();
    });
    expect(screen.queryByText(say('common.plugins'))).toBeNull();
  });

  it('asks nothing of a server too old to answer', () => {
    vi.mocked(useServerHas).mockReturnValue(false);
    drawn();

    expect(fetchProfilePlugins).not.toHaveBeenCalled();
  });
});
