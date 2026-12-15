import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FeaturesPage } from './FeaturesPage';

describe('FeaturesPage', () => {
  it('shows every feature in one table', () => {
    render(<FeaturesPage />);

    expect(screen.getAllByRole('table')).toHaveLength(1);
    expect(screen.getByRole('region', { name: 'All features' })).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(FeaturesPage.displayName).toBe('FeaturesPage');
  });
});
