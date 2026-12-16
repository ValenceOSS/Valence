import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { forgetPageCovers } from '@ValenceUI/pageCover';
import { Dialog } from '@ValenceUI/Dialog';
import { DialogCompanion } from './DialogCompanion';

afterEach(() => {
  forgetPageCovers();
  vi.unstubAllGlobals();
});

/**
 * A window too narrow to stand two panels side by side, which jsdom has no opinion about on its own.
 */
const noRoomBeside = () => {
  vi.stubGlobal('matchMedia', (media: string) => ({
    media,
    matches: false,
    onchange: null,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
    dispatchEvent: () => false,
  }));
};

describe('DialogCompanion', () => {
  it('stands as large as it is asked to where it stands alone', () => {
    render(
      <DialogCompanion label="Add an indexer" isOpen onClose={vi.fn()} size="stage">
        <p>Every site</p>
      </DialogCompanion>,
    );

    expect(screen.getByRole('dialog', { name: 'Add an indexer' })).toHaveClass(
      'sm:w-[min(76rem,94vw)]',
    );
  });

  it('is an ordinary dialog where there is nothing to stand beside', () => {
    render(
      <DialogCompanion label="Stream stats" isOpen onClose={vi.fn()}>
        <p>Nothing right now</p>
      </DialogCompanion>,
    );

    expect(screen.getByRole('dialog', { name: 'Stream stats' })).toBeInTheDocument();
    expect(screen.getByText('Nothing right now')).toBeInTheDocument();
  });

  it('shows nothing while it is shut', () => {
    render(
      <DialogCompanion label="Stream stats" isOpen={false} onClose={vi.fn()}>
        <p>Nothing right now</p>
      </DialogCompanion>,
    );

    expect(screen.queryByText('Nothing right now')).not.toBeInTheDocument();
  });

  it('stands beside the dialog it was opened from rather than over it', () => {
    render(
      <Dialog label="The server" isOpen onClose={vi.fn()}>
        <p>Accounts</p>

        <DialogCompanion label="What Sam may do" isOpen onClose={vi.fn()}>
          <p>Their roles decide everything</p>
        </DialogCompanion>
      </Dialog>,
    );

    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    expect(screen.getByText('Accounts')).toBeInTheDocument();
    expect(screen.getByText('Their roles decide everything')).toBeInTheDocument();
  });

  it('draws into the column beside the panel, not inside it', () => {
    render(
      <Dialog label="The server" isOpen onClose={vi.fn()}>
        <p>Accounts</p>

        <DialogCompanion label="What Sam may do" isOpen onClose={vi.fn()}>
          <p>Their roles decide everything</p>
        </DialogCompanion>
      </Dialog>,
    );

    const beside = document.querySelector('[data-slot="dialog-companion"]');

    expect(beside?.contains(screen.getByText('Their roles decide everything'))).toBe(true);
    expect(beside?.contains(screen.getByText('Accounts'))).toBe(false);
  });

  it('holds what it draws at the column’s full width, so opening uncovers it rather than squeezing it', () => {
    render(
      <Dialog label="The server" isOpen onClose={vi.fn()}>
        <p>Accounts</p>

        <DialogCompanion label="What Sam may do" isOpen onClose={vi.fn()}>
          <p>Their roles decide everything</p>
        </DialogCompanion>
      </Dialog>,
    );

    const face = screen
      .getByText('Their roles decide everything')
      .closest<HTMLElement>('[data-slot="dialog-companion"] > div');

    expect(face?.style.width).toContain('min(26rem, 40vw)');
  });

  it('takes the column away again once it is shut and has finished leaving', async () => {
    const { rerender } = render(
      <Dialog label="The server" isOpen onClose={vi.fn()}>
        <p>Accounts</p>

        <DialogCompanion label="What Sam may do" isOpen onClose={vi.fn()}>
          <p>Their roles decide everything</p>
        </DialogCompanion>
      </Dialog>,
    );

    expect(screen.getByText('Their roles decide everything')).toBeInTheDocument();

    rerender(
      <Dialog label="The server" isOpen onClose={vi.fn()}>
        <p>Accounts</p>

        <DialogCompanion label="What Sam may do" isOpen={false} onClose={vi.fn()}>
          <p>Their roles decide everything</p>
        </DialogCompanion>
      </Dialog>,
    );

    await waitFor(() => {
      expect(screen.queryByText('Their roles decide everything')).not.toBeInTheDocument();
    });
  });

  it('keeps showing what it held while the column is still leaving', () => {
    const { rerender } = render(
      <Dialog label="The server" isOpen onClose={vi.fn()}>
        <p>Accounts</p>

        <DialogCompanion label="What Sam may do" isOpen onClose={vi.fn()}>
          <p>Their roles decide everything</p>
        </DialogCompanion>
      </Dialog>,
    );

    rerender(
      <Dialog label="The server" isOpen onClose={vi.fn()}>
        <p>Accounts</p>

        <DialogCompanion label="What Sam may do" isOpen={false} onClose={vi.fn()}>
          <p>Nothing to show</p>
        </DialogCompanion>
      </Dialog>,
    );

    expect(screen.getByText('Their roles decide everything')).toBeInTheDocument();
    expect(screen.queryByText('Nothing to show')).not.toBeInTheDocument();
  });

  it('lies over the dialog it came from where there is no room to stand beside it', () => {
    noRoomBeside();

    render(
      <Dialog label="The server" isOpen onClose={vi.fn()}>
        <p>Accounts</p>

        <DialogCompanion label="What Sam may do" isOpen onClose={vi.fn()}>
          <p>Their roles decide everything</p>
        </DialogCompanion>
      </Dialog>,
    );

    expect(document.querySelector('[data-slot="dialog-companion"]')).toBeNull();
    expect(screen.getByText('Their roles decide everything')).toBeInTheDocument();
    expect(document.querySelector('[aria-label="What Sam may do"]')).toBeInTheDocument();
  });

  it('opens one that was asked for from inside the panel standing in the column', async () => {
    const Schedule = () => {
      const [isOpen, setIsOpen] = useState(false);

      return (
        <>
          <button
            type="button"
            onClick={() => {
              setIsOpen(true);
            }}
          >
            Add trigger
          </button>

          <DialogCompanion label="Add trigger" isOpen={isOpen} onClose={vi.fn()}>
            <p>Every day at</p>
          </DialogCompanion>
        </>
      );
    };

    Schedule.displayName = 'Schedule';

    render(
      <Dialog label="The server" isOpen onClose={vi.fn()}>
        <p>Background jobs</p>

        <DialogCompanion label="Schedule" isOpen onClose={vi.fn()}>
          <Schedule />
        </DialogCompanion>
      </Dialog>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Add trigger' }));

    expect(screen.getByText('Every day at')).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Add trigger' })).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(DialogCompanion.displayName).toBe('DialogCompanion');
  });
});
