import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AlertDialog } from './AlertDialog';

describe('AlertDialog', () => {
  it('says what will happen and confirms', async () => {
    const onConfirm = vi.fn();
    render(
      <AlertDialog
        open
        onOpenChange={() => undefined}
        title="Delete playlist?"
        detail="It will be gone for good."
        confirmLabel="Delete"
        destructive
        onConfirm={onConfirm}
      />,
    );
    expect(screen.getByRole('alertdialog', { name: 'Delete playlist?' })).toBeInTheDocument();
    expect(screen.getByText('It will be gone for good.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it('closes when dismissed', async () => {
    const onOpenChange = vi.fn();
    render(
      <AlertDialog
        open
        onOpenChange={onOpenChange}
        title="Sign out?"
        detail="You can sign back in."
        confirmLabel="Sign out"
        dismissLabel="Stay"
        onConfirm={() => undefined}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Stay' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('draws nothing while closed', () => {
    render(
      <AlertDialog
        open={false}
        onOpenChange={() => undefined}
        title="Sign out?"
        detail=""
        confirmLabel="Sign out"
        onConfirm={() => undefined}
      />,
    );
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });
});
