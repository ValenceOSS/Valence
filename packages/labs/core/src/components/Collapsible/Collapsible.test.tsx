import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Collapsible } from './Collapsible';

describe('Collapsible', () => {
  it('opens and closes in place', async () => {
    const onOpenChange = vi.fn();
    render(
      <Collapsible title="Advanced" onOpenChange={onOpenChange}>
        Hardware decoding
      </Collapsible>,
    );
    const trigger = screen.getByRole('button', { name: 'Advanced' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.getByText('Hardware decoding')).toBeVisible();
  });

  it('can start open', () => {
    render(
      <Collapsible title="Advanced" defaultOpen>
        Hardware decoding
      </Collapsible>,
    );
    expect(screen.getByRole('button', { name: 'Advanced' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });
});
