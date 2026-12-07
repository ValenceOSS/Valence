import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FEATURE_HIGHLIGHTS } from './FEATURE_HIGHLIGHTS';
import { FeatureBento } from './FeatureBento';

describe('FeatureBento', () => {
  it('sets each highlight out under one heading', () => {
    render(<FeatureBento />);

    expect(screen.getByRole('heading', { level: 2, name: /whole house/ })).toBeInTheDocument();

    for (const highlight of FEATURE_HIGHLIGHTS) {
      expect(screen.getByRole('heading', { level: 3, name: highlight.title })).toBeInTheDocument();
    }
  });

  it('sets a display name so devtools can identify it', () => {
    expect(FeatureBento.displayName).toBe('FeatureBento');
  });
});
