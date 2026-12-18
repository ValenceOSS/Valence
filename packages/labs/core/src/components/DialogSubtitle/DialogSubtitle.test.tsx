import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Dialog } from '@ValenceLabs/core/components/Dialog/Dialog';
import { DialogSubtitle } from '@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle';
import { DialogTitle } from '@ValenceLabs/core/components/DialogTitle/DialogTitle';

describe('DialogSubtitle', () => {
  it('describes the dialog', () => {
    render(
      <Dialog open onOpenChange={vi.fn()}>
        <DialogTitle>Edit library</DialogTitle>
        <DialogSubtitle>Films on the NAS</DialogSubtitle>
      </Dialog>,
    );
    expect(screen.getByRole('dialog')).toHaveAccessibleDescription('Films on the NAS');
  });
});
