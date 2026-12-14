import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInAShell } from '@ValenceScreens/testing/renderInAShell';
import { InboxPanel } from './InboxPanel';

describe('InboxPanel', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ notifications: [], unread: 0 }),
        }),
      ),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows the inbox the bell holds, with nothing waiting in it', async () => {
    renderInAShell(<InboxPanel />);

    expect(await screen.findByText(/Nothing yet/u)).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(InboxPanel.displayName).toBe('InboxPanel');
  });
});
