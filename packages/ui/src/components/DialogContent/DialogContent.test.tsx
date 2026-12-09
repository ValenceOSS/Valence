import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DialogContent } from './DialogContent';

describe('DialogContent', () => {
  it('scrolls its content in the box the dialog finds as its scroller', () => {
    render(<DialogContent>Inside</DialogContent>);

    expect(screen.getByText('Inside').closest('[data-slot="dialog-scroller"]')).not.toBeNull();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(DialogContent.displayName).toBe('DialogContent');
  });
});
