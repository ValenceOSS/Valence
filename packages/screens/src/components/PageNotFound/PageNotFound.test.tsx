import { render as draw, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PageNotFound } from './PageNotFound';

const render = (ui: ReactNode) =>
  draw(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);

afterEach(() => {
  vi.restoreAllMocks();
});

describe('PageNotFound', () => {
  it('says the page could not be found', async () => {
    render(<PageNotFound />);

    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  });

  it('goes back to where somebody came from', async () => {
    const user = userEvent.setup();
    const back = vi.spyOn(window.history, 'back').mockImplementation(() => {});

    render(<PageNotFound />);

    await user.click(await screen.findByRole('button', { name: 'Go back' }));

    expect(back).toHaveBeenCalledTimes(1);
  });

  it('offers the way to the start as well', async () => {
    render(<PageNotFound />);

    expect(await screen.findByRole('button', { name: 'Go to home page' })).toBeInTheDocument();
  });

  it('says its code, as the other errors do', async () => {
    render(<PageNotFound />);

    expect(await screen.findByText('404')).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(PageNotFound.displayName).toBe('PageNotFound');
  });
});
