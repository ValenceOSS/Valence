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
});
