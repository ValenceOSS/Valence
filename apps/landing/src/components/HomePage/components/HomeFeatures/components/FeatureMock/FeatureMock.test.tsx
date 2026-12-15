import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HOME_FEATURES } from '@ValenceLanding/components/HomePage/components/HomeFeatures/HOME_FEATURES';
import { FeatureMock } from './FeatureMock';

describe('FeatureMock', () => {
  it.each(HOME_FEATURES)('draws a window for $title', (feature) => {
    const { container } = render(<FeatureMock feature={feature} />);

    expect(container.querySelector('[inert]')).not.toBeNull();
  });

  it('draws the screen for the kind it is given', () => {
    const live = HOME_FEATURES.find((feature) => feature.id === 'live');
    if (live !== undefined) {
      render(<FeatureMock feature={live} />);
    }

    expect(screen.getByText('Only Connect')).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(FeatureMock.displayName).toBe('FeatureMock');
  });
});
