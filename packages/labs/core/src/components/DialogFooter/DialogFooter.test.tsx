import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Dialog } from '@ValenceLabs/core/components/Dialog/Dialog';
import { DialogFooter } from '@ValenceLabs/core/components/DialogFooter/DialogFooter';
import { DialogTitle } from '@ValenceLabs/core/components/DialogTitle/DialogTitle';

describe('DialogFooter', () => {
  it('confirms and dismisses', async () => {
    const confirm = vi.fn();
    const dismiss = vi.fn();
    render(
      <Dialog open onOpenChange={() => undefined}>
        <DialogTitle>Edit library</DialogTitle>
        <DialogFooter
          confirm={{ label: 'Save', onChoose: confirm }}
          dismiss={{ label: 'Cancel', onChoose: dismiss }}
        />
      </Dialog>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(confirm).toHaveBeenCalledOnce();
    expect(dismiss).toHaveBeenCalledOnce();
  });

  it('announces a note', () => {
    render(
      <Dialog open onOpenChange={() => undefined}>
        <DialogTitle>Edit library</DialogTitle>
        <DialogFooter
          note="That folder is already in a library"
          confirm={{ label: 'Save', disabled: true }}
        />
      </Dialog>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('That folder is already in a library');
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  });
});
