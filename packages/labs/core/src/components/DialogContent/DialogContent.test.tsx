import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Dialog } from '@ValenceLabs/core/components/Dialog/Dialog';
import { DialogContent } from '@ValenceLabs/core/components/DialogContent/DialogContent';
import { DialogTitle } from '@ValenceLabs/core/components/DialogTitle/DialogTitle';

describe('DialogContent', () => {
  it('holds the body and moves between steps', () => {
    const { rerender } = render(
      <Dialog open onOpenChange={vi.fn()}>
        <DialogTitle>Add library</DialogTitle>
        <DialogContent step={0}>Choose a kind</DialogContent>
      </Dialog>,
    );
    expect(screen.getByText('Choose a kind')).toBeInTheDocument();
    rerender(
      <Dialog open onOpenChange={vi.fn()}>
        <DialogTitle>Add library</DialogTitle>
        <DialogContent step={1}>Choose folders</DialogContent>
      </Dialog>,
    );
    expect(screen.getByText('Choose folders')).toBeInTheDocument();
  });
});
