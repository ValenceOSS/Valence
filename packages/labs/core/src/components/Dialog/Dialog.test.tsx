import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Dialog } from '@ValenceLabs/core/components/Dialog/Dialog';
import { DialogContent } from '@ValenceLabs/core/components/DialogContent/DialogContent';
import { DialogHeader } from '@ValenceLabs/core/components/DialogHeader/DialogHeader';
import { DialogSubtitle } from '@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle';
import { DialogTitle } from '@ValenceLabs/core/components/DialogTitle/DialogTitle';
import { forgetPageCovers } from '@ValenceLabs/core/functions/forgetPageCovers';
import { isPageCovered } from '@ValenceLabs/core/functions/isPageCovered';

afterEach(forgetPageCovers);

describe('Dialog', () => {
  it('rises as a sheet with a grabber that lowers it when pressed', async () => {
    const onOpenChange = vi.fn();
    const { unmount } = render(
      <Dialog
        open
        onOpenChange={onOpenChange}
        size="sheet"
        label="Search"
        closeLabel="Close search"
      >
        <p>Everything you own</p>
      </Dialog>,
    );
    expect(screen.getByRole('dialog', { name: 'Search' })).toHaveAttribute('data-size', 'sheet');
    await userEvent.click(screen.getByRole('button', { name: 'Close search' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    unmount();
  });

  it('draws no grabber on a dialog that is not a sheet', () => {
    const { unmount } = render(
      <Dialog open onOpenChange={vi.fn()} label="Edit library">
        <p>Films</p>
      </Dialog>,
    );
    expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument();
    unmount();
  });

  it('holds the page still while it is open over it, and lets it go once it closes', () => {
    const { rerender } = render(
      <Dialog open onOpenChange={vi.fn()}>
        <DialogContent>Inside</DialogContent>
      </Dialog>,
    );
    expect(isPageCovered()).toBe(true);

    rerender(
      <Dialog open={false} onOpenChange={vi.fn()}>
        <DialogContent>Inside</DialogContent>
      </Dialog>,
    );
    expect(isPageCovered()).toBe(false);
  });

  it('opens named by its title and described by its subtitle', () => {
    render(
      <Dialog open onOpenChange={() => undefined}>
        <DialogHeader close>
          <DialogTitle>Edit library</DialogTitle>
          <DialogSubtitle>Films on the NAS</DialogSubtitle>
        </DialogHeader>
        <DialogContent>Folders</DialogContent>
      </Dialog>,
    );
    const dialog = screen.getByRole('dialog', { name: 'Edit library' });
    expect(dialog).toHaveAccessibleDescription('Films on the NAS');
  });

  it('closes on Escape', async () => {
    const onOpenChange = vi.fn();
    render(
      <Dialog open onOpenChange={onOpenChange}>
        <DialogTitle>Edit library</DialogTitle>
      </Dialog>,
    );
    await userEvent.keyboard('{Escape}');
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('draws nothing while closed', () => {
    render(
      <Dialog open={false} onOpenChange={() => undefined}>
        <DialogTitle>Edit library</DialogTitle>
      </Dialog>,
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
