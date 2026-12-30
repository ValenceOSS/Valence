import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HOME_FEATURES } from '@ValenceLanding/components/HomePage/components/HomeFeatures/HOME_FEATURES';
import { FeatureStage } from './FeatureStage';

const [library, next] = HOME_FEATURES;

if (library === undefined || next === undefined) {
  throw new Error('There is nothing to show');
}

describe('FeatureStage', () => {
  it('holds only the picture of the kind it is alone with', () => {
    render(<FeatureStage shown={library} isAlone />);

    expect(
      screen.getAllByRole('img', { hidden: true, name: 'Valence open on Films and shows' }),
    ).toHaveLength(1);
  });

  it('holds every picture at once, and tells of only the one shown', () => {
    const { container, rerender } = render(<FeatureStage shown={library} />);

    expect(container.querySelectorAll('img[alt^="Valence open on"]')).toHaveLength(
      HOME_FEATURES.length,
    );
    expect(screen.getByRole('img', { name: /Valence open on/u })).toHaveAccessibleName(
      `Valence open on ${library.title}`,
    );

    rerender(<FeatureStage shown={next} />);

    expect(screen.getByRole('img', { name: /Valence open on/u })).toHaveAccessibleName(
      `Valence open on ${next.title}`,
    );
  });

  it('sets a display name so devtools can identify it', () => {
    expect(FeatureStage.displayName).toBe('FeatureStage');
  });
});
