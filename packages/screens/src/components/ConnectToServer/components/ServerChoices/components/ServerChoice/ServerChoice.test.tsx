import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ServerChoice } from './ServerChoice';

describe('ServerChoice', () => {
  it('shows Valence’s mark for a server with no logo, and is pressed for its address', async () => {
    const onChoose = vi.fn();

    render(
      <ServerChoice
        choice={{ address: 'http://localhost:8431', label: 'Valence', detail: 'localhost:8431' }}
        onChoose={onChoose}
        isDisabled={false}
      />,
    );

    expect(screen.getByRole('img', { name: 'Valence' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button'));

    expect(onChoose).toHaveBeenCalledWith('http://localhost:8431');
  });

  it('shows the logo a server was given in place of Valence’s', () => {
    render(
      <ServerChoice
        choice={{
          address: 'http://localhost:8433',
          label: 'Home Cinema',
          detail: 'localhost:8433',
          logo: 'data:image/png;base64,cG5n',
        }}
        onChoose={() => undefined}
        isDisabled={false}
      />,
    );

    expect(screen.getByRole('img', { name: 'Home Cinema’s logo' })).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'Valence' })).not.toBeInTheDocument();
  });

  it('draws the picture behind the server’s sign-in screen behind its choice, hidden from reading', () => {
    render(
      <ServerChoice
        choice={{
          address: 'http://localhost:8431',
          label: 'Xtream Test',
          detail: 'localhost:8431',
          backdrop: 'data:image/webp;base64,AA',
        }}
        onChoose={() => undefined}
        isDisabled={false}
      />,
    );

    const layer = screen.getByRole('button').querySelector('[data-backdrop]');

    expect(layer).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByRole('button', { name: 'Xtream Test, localhost:8431' })).toBeInTheDocument();
  });

  it('draws no picture where it cannot be read', () => {
    render(
      <ServerChoice
        choice={{
          address: 'http://localhost:8431',
          label: 'Xtream Test',
          backdrop: 'http://localhost:8431/api/splashscreen',
        }}
        onChoose={() => undefined}
        isDisabled={false}
      />,
    );

    const button = screen.getByRole('button');
    const picture = button.querySelector('[data-backdrop] img');

    expect(picture).not.toBeNull();

    if (picture !== null) {
      fireEvent.error(picture);
    }

    expect(button.querySelector('[data-backdrop]')).toBeNull();
  });
});
