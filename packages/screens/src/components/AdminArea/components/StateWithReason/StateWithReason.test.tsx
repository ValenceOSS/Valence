import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { StateWithReason } from './StateWithReason';

describe('StateWithReason', () => {
  it('says how it stands, and nothing beside where there is no reason', () => {
    renderInAnAddress(
      <StateWithReason state={{ label: 'Online', tone: 'success', detail: null }} />,
    );

    expect(screen.getByText('Online')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('keeps why a press away, with how to fix it', async () => {
    renderInAnAddress(
      <StateWithReason
        state={{
          label: 'Offline',
          tone: 'danger',
          detail: 'Couldn’t connect',
          help: 'https://docs.getvalence.app/use/requests',
        }}
      />,
    );

    expect(screen.queryByText('How to fix this')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Couldn’t connect' }));

    expect(await screen.findByText('How to fix this')).toBeInTheDocument();
  });

  it('breaks a long path anywhere it must, so it stays inside the card', async () => {
    const path = 'C:\\Users\\you\\Downloads\\A.Very.Long.Release.Name.2026.2160p.WEB-DL.mkv';

    renderInAnAddress(
      <StateWithReason
        state={{ label: 'Not imported', tone: 'warning', detail: path, help: null }}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: path }));

    expect(
      (await screen.findByText(path)).closest('[data-slot="panel-card-info-detail"]'),
    ).toHaveClass('[overflow-wrap:anywhere]');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(StateWithReason.displayName).toBe('StateWithReason');
  });
});
