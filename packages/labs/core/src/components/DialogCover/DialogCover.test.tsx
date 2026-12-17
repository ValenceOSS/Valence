import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DialogCover } from './DialogCover';

describe('DialogCover', () => {
  it('shows its artwork and what sits over it', () => {
    render(
      <DialogCover src="/heat.jpg" alt="Heat" tint="rgb(20, 30, 40)">
        Heat
      </DialogCover>,
    );
    expect(screen.getByRole('img', { name: 'Heat' })).toHaveAttribute('src', '/heat.jpg');
    expect(screen.getByText('Heat', { selector: ':not(img)' })).toBeInTheDocument();
  });
});
