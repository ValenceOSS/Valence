import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { WALLPAPER_SET } from './WALLPAPER_SET';
import { Wallpapers } from './Wallpapers';

describe('Wallpapers', () => {
  it('lists every wallpaper in the set', () => {
    render(<Wallpapers />);

    expect(screen.getAllByRole('listitem')).toHaveLength(WALLPAPER_SET.length);
  });
});
