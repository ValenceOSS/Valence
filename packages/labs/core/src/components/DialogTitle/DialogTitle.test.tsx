import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Dialog } from '@ValenceLabs/core/components/Dialog/Dialog';
import { DialogTitle } from '@ValenceLabs/core/components/DialogTitle/DialogTitle';

describe('DialogTitle', () => {
  it('names the dialog', () => {
    render(
      <Dialog open onOpenChange={vi.fn()}>
        <DialogTitle>Edit library</DialogTitle>
      </Dialog>,
    );
    expect(screen.getByRole('dialog', { name: 'Edit library' })).toBeInTheDocument();
  });
});
