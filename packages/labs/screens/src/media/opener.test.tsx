import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Link } from '@ValenceLabs/core/components/Link/Link';
import { opener } from '@ValenceLabs/screens/media/opener';
import { FILMS } from '@ValenceLabs/screens/testing/FILMS';

describe('opener', () => {
  it('opens the film in place of following the link', async () => {
    const [film] = FILMS;
    const onOpen = vi.fn();
    render(
      <Link href={film.href} onClick={opener(film, onOpen)}>
        {film.title}
      </Link>,
    );
    await userEvent.click(screen.getByRole('link', { name: film.title }));
    expect(onOpen).toHaveBeenCalledWith(film);
    expect(window.location.hash).not.toBe(film.href);
  });

  it('gives nothing when there is nowhere to open it', () => {
    expect(opener(FILMS[0], undefined)).toBeUndefined();
  });
});
