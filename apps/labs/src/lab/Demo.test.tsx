import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Demo } from './Demo';

describe('Demo', () => {
  it('shows an example under its title with its code', () => {
    render(
      <Demo title="Primary" code={'<Button>Save</Button>'}>
        <span>Save</span>
      </Demo>,
    );
    expect(screen.getByText('Primary')).toBeInTheDocument();
    expect(screen.getAllByText('Save').length).toBeGreaterThan(0);
  });

  it('runs an example to the edges of its card when it is flush', () => {
    const { container } = render(
      <Demo title="Guide" flush>
        <span>Guide</span>
      </Demo>,
    );
    expect(container.querySelector('.demo')).toHaveAttribute('data-flush', '');
  });
});
