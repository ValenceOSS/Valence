import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { PluginRow } from './PluginRow';

describe('PluginRow', () => {
  it('is only a line of text where it has nothing to do', () => {
    renderInAnAddress(
      <PluginRow
        pluginId="p"
        row={{ type: 'row', label: 'Frieren', detail: 'Ep 3' }}
        onAct={vi.fn()}
        isActing={false}
      />,
    );

    expect(screen.getByText('Frieren')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('is pressable, with its picture, where it has an action', async () => {
    const onAct = vi.fn();

    renderInAnAddress(
      <PluginRow
        pluginId="p"
        row={{
          type: 'row',
          label: 'Frieren',
          image: { kind: 'asset', name: 'f.png' },
          action: { id: 'open' },
        }}
        onAct={onAct}
        isActing={false}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: /Frieren/u }));

    expect(onAct).toHaveBeenCalledWith({ id: 'open' });
    expect(document.querySelector('img')?.getAttribute('src')).toBe('/api/plugins/p/assets/f.png');
  });

  it('puts a button saying what it does at its end, where the plugin named it, under the row’s name', async () => {
    const onAct = vi.fn();

    renderInAnAddress(
      <PluginRow
        pluginId="p"
        row={{
          type: 'row',
          label: 'AniList',
          detail: 'Connected as ada',
          action: { id: 'valence.accounts.disconnect', payload: { provider: 'anilist' } },
          actionLabel: 'Disconnect',
        }}
        onAct={onAct}
        isActing={false}
      />,
    );

    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(
      within(screen.getByRole('group', { name: 'AniList' })).getByRole('button', {
        name: 'Disconnect',
      }),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Disconnect' }));

    expect(onAct).toHaveBeenCalledWith({
      id: 'valence.accounts.disconnect',
      payload: { provider: 'anilist' },
    });
  });
});
