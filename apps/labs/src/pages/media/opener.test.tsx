import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Link } from '@ValenceLabs/core/components/Link/Link';
import { filmOf } from './filmOf';
import { opener } from './opener';

describe('opener', () => {
  it('opens the film in place of following the link', async () => {
    const film = filmOf('interstellar');
    const onOpen = vi.fn();
    render(
      <Link href="#/screen-title" onClick={opener(film, onOpen)}>
        Interstellar
      </Link>,
    );
    await userEvent.click(screen.getByRole('link', { name: 'Interstellar' }));
    expect(onOpen).toHaveBeenCalledWith(film);
    expect(window.location.hash).not.toBe('#/screen-title');
  });

  it('gives nothing when there is nowhere to open it', () => {
    expect(opener(filmOf('interstellar'), undefined)).toBeUndefined();
  });
});
