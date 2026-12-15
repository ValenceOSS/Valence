import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ShowcaseScope } from '@ValenceLanding/components/HomePage/components/FeatureCard/components/FeatureVisual/components/ShowcaseScope/ShowcaseScope';
import { learnShowcaseArt } from '@ValenceLanding/components/HomePage/components/HomeFeatures/showcase/learnShowcaseArt';
import { MusicScreen } from './MusicScreen';

describe('MusicScreen', () => {
  it('draws the app’s own screen from the sample titles', () => {
    render(
      <ShowcaseScope seed={learnShowcaseArt}>
        <MusicScreen />
      </ShowcaseScope>,
    );

    expect(screen.getAllByText('In Rainbows').length).toBeGreaterThan(0);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(MusicScreen.displayName).toBe('MusicScreen');
  });
});
