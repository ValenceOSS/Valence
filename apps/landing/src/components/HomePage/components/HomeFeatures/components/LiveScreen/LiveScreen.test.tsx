import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ShowcaseScope } from '@ValenceLanding/components/HomePage/components/FeatureCard/components/FeatureVisual/components/ShowcaseScope/ShowcaseScope';
import { learnShowcaseArt } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/learnShowcaseArt';
import { LiveScreen } from './LiveScreen';

describe('LiveScreen', () => {
  it('draws the app’s own screen from the sample titles', () => {
    render(
      <ShowcaseScope seed={learnShowcaseArt}>
        <LiveScreen />
      </ShowcaseScope>,
    );

    expect(screen.getAllByText('Only Connect').length).toBeGreaterThan(0);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(LiveScreen.displayName).toBe('LiveScreen');
  });
});
