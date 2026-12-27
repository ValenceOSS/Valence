import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PluginBlockList } from './PluginBlockList';
import type { SurfaceBlock } from '@ValenceSDK/surface/SurfaceBlockSchema';

const BLOCKS: SurfaceBlock[] = [
  { type: 'text', text: 'Before' },
  { type: 'row', label: 'AniList', detail: 'Connected' },
  { type: 'row', label: 'MyAnimeList', detail: 'Connected' },
  { type: 'toggle', field: 'twoWay', label: 'Update my lists', value: true },
  { type: 'text', text: 'Between' },
  { type: 'row', label: 'Alone' },
];

const draw = () =>
  render(
    <PluginBlockList
      pluginId="anilist"
      blocks={BLOCKS}
      fields={{ twoWay: true }}
      onField={vi.fn()}
      onAct={vi.fn()}
      onFlip={vi.fn()}
      isActing={false}
    />,
  );

describe('PluginBlockList', () => {
  it('gathers each run of rows and switches into one list, and nothing else', () => {
    draw();

    const first = screen.getByText('AniList').closest('.v-list');

    expect(first).not.toBeNull();
    expect(first).toContainElement(screen.getByText('MyAnimeList'));
    expect(first).toContainElement(screen.getByRole('switch', { name: 'Update my lists' }));
    expect(first).not.toContainElement(screen.getByText('Between'));
    expect(first).not.toContainElement(screen.getByText('Alone'));
  });

  it('draws the switch’s own label as the line’s text', () => {
    draw();

    expect(screen.getAllByText('Update my lists').length).toBeGreaterThan(0);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(PluginBlockList.displayName).toBe('PluginBlockList');
  });
});
