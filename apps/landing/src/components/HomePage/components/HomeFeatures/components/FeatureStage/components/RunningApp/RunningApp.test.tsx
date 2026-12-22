import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { HOME_FEATURES } from '@ValenceLanding/components/HomePage/components/HomeFeatures/HOME_FEATURES';
import { RunningApp } from './RunningApp';
import type { FeaturePagesProps } from '@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeaturePages/FeaturePages.types';

vi.mock(
  '@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeaturePages/FeaturePages',
  () => ({ FeaturePages: ({ shown }: FeaturePagesProps) => <p>the page for {shown}</p> }),
);

describe('RunningApp', () => {
  it('opens the page of the kind shown, out of reach of the page around it', () => {
    const live = HOME_FEATURES.find((feature) => feature.id === 'live');

    if (live === undefined) {
      throw new Error('There is no live TV to show');
    }

    render(<RunningApp shown={live} isAlone />);

    expect(screen.getByText('the page for live').closest('[inert]')).not.toBeNull();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(RunningApp.displayName).toBe('RunningApp');
  });
});
