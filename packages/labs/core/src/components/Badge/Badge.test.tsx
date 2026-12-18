import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Badge } from './Badge';

describe('Badge', () => {
  it('says its words in its tone', () => {
    render(<Badge tone="success">Ready</Badge>);
    expect(screen.getByText('Ready').closest('.v-badge')).toHaveAttribute('data-tone', 'success');
  });

  it('is read by its label when it has only a mark', () => {
    render(<Badge tone="error" label="Failed" />);
    expect(screen.getByRole('img', { name: 'Failed' })).toBeInTheDocument();
  });

  it('spins while working and says so', () => {
    render(<Badge tone="working">Scanning</Badge>);
    expect(screen.getByText('Scanning')).toBeInTheDocument();
    expect(screen.getByLabelText('In progress')).toBeInTheDocument();
  });

  it('takes a custom colour as its tone', () => {
    render(<Badge colour="#ff0000">Custom</Badge>);
    const badge = screen.getByText('Custom').closest<HTMLElement>('.v-badge');
    expect(badge).toHaveAttribute('data-tone', 'custom');
    expect(badge?.style.getPropertyValue('--tone')).toBe('#ff0000');
  });
});
