import { render, screen } from '@testing-library/react';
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
});
