import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SiteStart } from './SiteStart';

describe('SiteStart', () => {
  it('offers the downloads and the docs', () => {
    render(<SiteStart />);
    expect(screen.getByRole('region', { name: 'Ready to get started?' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Download' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Docs' })).toBeInTheDocument();
  });
});
