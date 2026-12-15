import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ShowcaseScope } from '@ValenceLanding/components/HomePage/components/FeatureCard/components/FeatureVisual/components/ShowcaseScope/ShowcaseScope';
import { learnShowcaseArt } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/learnShowcaseArt';
import { RequestsScreen } from './RequestsScreen';

describe('RequestsScreen', () => {
  it('draws the app’s own screen from the sample titles', () => {
    render(
      <ShowcaseScope seed={learnShowcaseArt}>
        <RequestsScreen />
      </ShowcaseScope>,
    );

    expect(screen.getAllByText('Stranger Things').length).toBeGreaterThan(0);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(RequestsScreen.displayName).toBe('RequestsScreen');
  });
});
