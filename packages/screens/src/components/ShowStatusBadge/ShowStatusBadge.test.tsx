import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ShowStatusBadge } from './ShowStatusBadge';

describe('ShowStatusBadge', () => {
  it('draws a known status as a soft badge in its tone', () => {
    render(<ShowStatusBadge status="Returning Series" />);
    const badge = screen.getByText(/./u).closest('[data-tone]');
    expect(badge?.getAttribute('data-tone')).toBe('success');
    expect(badge?.getAttribute('data-soft')).not.toBeNull();
  });

  it('shows a status it does not know as the catalogue words it', () => {
    render(<ShowStatusBadge status="Something New" />);
    expect(screen.getByText('Something New')).toBeTruthy();
  });
});
