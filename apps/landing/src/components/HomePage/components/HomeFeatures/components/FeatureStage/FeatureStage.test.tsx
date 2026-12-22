import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HOME_FEATURES } from '@ValenceLanding/components/HomePage/components/HomeFeatures/HOME_FEATURES';
import { FeatureStage } from './FeatureStage';

const fetched = vi.hoisted(() => ({ times: 0 }));

vi.mock(
  '@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeatureStage/components/RunningApp/RunningApp',
  () => {
    fetched.times += 1;

    return { RunningApp: () => <p>the app itself</p> };
  },
);

const [library] = HOME_FEATURES;

if (library === undefined) {
  throw new Error('There is nothing to show');
}

describe('FeatureStage', () => {
  afterEach(() => {
    fetched.times = 0;
  });

  it('shows a picture without fetching the app', async () => {
    render(<FeatureStage shown={library} isAlone />);
    await Promise.resolve();

    expect(screen.getByRole('img', { name: /^Valence open on/u })).toBeInTheDocument();
    expect(fetched.times).toBe(0);
  });

  it('holds the place with the picture until the app has been fetched', async () => {
    render(<FeatureStage shown={library} isAlone isRunning />);

    expect(screen.getByRole('img', { name: /^Valence open on/u })).toBeInTheDocument();
    expect(await screen.findByText('the app itself')).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: /^Valence open on/u })).toBeNull();
  });

  it('keeps the picture where the app cannot be fetched', async () => {
    const asked = vi.fn();

    vi.resetModules();
    vi.doMock(
      '@ValenceLanding/components/HomePage/components/HomeFeatures/components/FeatureStage/components/RunningApp/RunningApp',
      () => {
        asked();

        throw new Error('That code is gone');
      },
    );

    const { FeatureStage: Again } = await import('./FeatureStage');

    render(<Again shown={library} isAlone isRunning />);
    await waitFor(() => {
      expect(asked).toHaveBeenCalled();
    });

    expect(await screen.findByRole('img', { name: /^Valence open on/u })).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(FeatureStage.displayName).toBe('FeatureStage');
  });
});
