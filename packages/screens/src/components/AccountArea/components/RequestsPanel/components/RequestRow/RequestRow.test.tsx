import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { aMediaRequest } from '@ValenceClient/testing/aMediaRequest';
import { RequestRow } from './RequestRow';

describe('RequestRow', () => {
  it('names what was asked for, what kind it is and its library, with where it has got to', () => {
    render(
      <RequestRow
        request={aMediaRequest()}
        progress={null}
        libraryName="Films"
        onOpen={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    expect(screen.getByText('Dune (2021)')).toBeInTheDocument();
    expect(screen.getByText('Film · Films')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Details' })).toBeInTheDocument();
  });

  it('opens it, and cancels it with a red bin while it may be', async () => {
    const onOpen = vi.fn();
    const onCancel = vi.fn();
    const request = aMediaRequest();

    render(
      <RequestRow
        request={request}
        progress={null}
        libraryName={null}
        onOpen={onOpen}
        onCancel={onCancel}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Details' }));
    await userEvent.click(screen.getByRole('button', { name: 'Cancel the request for Dune' }));

    expect(onOpen).toHaveBeenCalledWith(request);
    expect(onCancel).toHaveBeenCalledWith(request);
  });

  it('offers to open one in the library, and nothing to cancel once it is too late', () => {
    render(
      <RequestRow
        request={aMediaRequest({ state: 'available', mediaId: 'dune' })}
        progress={null}
        libraryName={null}
        onOpen={vi.fn()}
        onCancel={null}
      />,
    );

    expect(screen.getByRole('button', { name: 'Open' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Cancel/u })).not.toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(RequestRow.displayName).toBe('RequestRow');
  });
});
