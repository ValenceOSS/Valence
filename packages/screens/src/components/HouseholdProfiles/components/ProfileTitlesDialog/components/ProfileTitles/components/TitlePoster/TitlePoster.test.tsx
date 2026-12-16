import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { artworkUrl } from '@ValenceClient/library/artworkUrl';
import { TitlePoster } from './TitlePoster';

const FILM_ID = '00000000-0000-4000-8000-0000000000f1';

describe('TitlePoster', () => {
  it('draws the film’s own small poster, as decoration', () => {
    render(<TitlePoster mediaId={FILM_ID} isOfTitle={false} />);

    expect(screen.getByRole('presentation')).toHaveAttribute(
      'src',
      artworkUrl(FILM_ID, 'poster', { isOfTitle: false, size: 'small' }),
    );
  });

  it('asks for the show’s poster through the episode standing for it', () => {
    render(<TitlePoster mediaId={FILM_ID} isOfTitle />);

    expect(screen.getByRole('presentation')).toHaveAttribute(
      'src',
      artworkUrl(FILM_ID, 'poster', { isOfTitle: true, size: 'small' }),
    );
  });

  it('draws an empty card of the same shape where there is no poster', () => {
    render(<TitlePoster mediaId={null} isOfTitle={false} />);

    expect(screen.queryByRole('presentation')).not.toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(TitlePoster.displayName).toBe('TitlePoster');
  });
});
