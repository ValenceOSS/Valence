import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Dialog } from '@ValenceLabs/core/components/Dialog/Dialog';
import { DialogHeader } from '@ValenceLabs/core/components/DialogHeader/DialogHeader';
import { DialogTitle } from '@ValenceLabs/core/components/DialogTitle/DialogTitle';

describe('DialogHeader', () => {
  it('offers a close button and actions', async () => {
    const onOpenChange = vi.fn();
    render(
      <Dialog open onOpenChange={onOpenChange}>
        <DialogHeader close closeLabel="Close" actions={<button type="button">Help</button>}>
          <DialogTitle>Edit library</DialogTitle>
        </DialogHeader>
      </Dialog>,
    );
    expect(screen.getByRole('button', { name: 'Help' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
