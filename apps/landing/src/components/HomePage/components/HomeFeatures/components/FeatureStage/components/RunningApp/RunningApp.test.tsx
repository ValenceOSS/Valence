import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HOME_FEATURES } from '@ValenceLanding/components/HomePage/components/HomeFeatures/HOME_FEATURES';
import { RunningApp } from './RunningApp';

describe('RunningApp', () => {
  it('draws the app itself, out of reach of the page around it', () => {
    const [library] = HOME_FEATURES;

    if (library === undefined) {
      throw new Error('There is nothing to show');
    }

    const { container } = render(<RunningApp shown={library} isAlone />);

    expect(container.querySelector('[inert]')).not.toBeNull();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(RunningApp.displayName).toBe('RunningApp');
  });
});
