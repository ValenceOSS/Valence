import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { WALLPAPER_SET } from '@ValenceLanding/components/BrandPage/components/Wallpapers/WALLPAPER_SET';
import { WallpaperCard } from './WallpaperCard';

const TIDE = WALLPAPER_SET[0];

describe('WallpaperCard', () => {
  it('names the wallpaper and its look', () => {
    render(<WallpaperCard wallpaper={TIDE} />);

    expect(screen.getByText('Tide')).toBeInTheDocument();
    expect(screen.getByText('Dark')).toBeInTheDocument();
  });

  it('offers the mark alone in every size to begin with', () => {
    render(<WallpaperCard wallpaper={TIDE} />);

    expect(screen.getByRole('link', { name: '16:9' })).toHaveAttribute(
      'href',
      '/brand/wallpapers/valence-tide-dark-mark-16x9.jpg',
    );
    expect(screen.getByRole('link', { name: 'Phone' })).toHaveAttribute(
      'href',
      '/brand/wallpapers/valence-tide-dark-mark-9x16.jpg',
    );
  });

  it('switches every preview and download to the mark with the name', async () => {
    render(<WallpaperCard wallpaper={TIDE} />);

    await userEvent.click(screen.getByText('Mark and name'));

    expect(screen.getByRole('link', { name: 'Mac' })).toHaveAttribute(
      'href',
      '/brand/wallpapers/valence-tide-dark-lockup-mac.jpg',
    );
  });

  it('saves each size under a name that says what it is', () => {
    render(<WallpaperCard wallpaper={TIDE} />);

    expect(screen.getByRole('link', { name: '21:9' })).toHaveAttribute(
      'download',
      'Valence Tide Dark 21:9.jpg',
    );
  });
});
