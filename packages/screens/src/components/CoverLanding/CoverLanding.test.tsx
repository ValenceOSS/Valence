import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import {
  endCoverFlight,
  keepCoverOrigin,
  readCoverFlight,
  takeOffCover,
} from '@ValenceScreens/music/coverFlight';
import { CoverLanding } from './CoverLanding';

afterEach(() => {
  const flight = readCoverFlight();

  if (flight !== null) {
    endCoverFlight(flight.id);
  }

  keepCoverOrigin('playlist:p1', null);
});

describe('CoverLanding', () => {
  it('draws the cover where nothing is flying to it', () => {
    render(
      <CoverLanding names={['playlist:p1']}>
        <span>Cover</span>
      </CoverLanding>,
    );

    expect(screen.getByText('Cover').parentElement).not.toHaveClass('invisible');
  });

  it('hides its own cover and gives the flight its place while one is flying to it', () => {
    keepCoverOrigin('playlist:p1', document.createElement('span'));
    takeOffCover('playlist:p1', 'cover');

    render(
      <CoverLanding names={['playlist:p1']} isFinal>
        <span>Cover</span>
      </CoverLanding>,
    );

    expect(screen.getByText('Cover').parentElement).toHaveClass('invisible');
    expect(readCoverFlight()?.isLanding).toBe(true);

    act(() => {
      endCoverFlight(readCoverFlight()?.id ?? 0);
    });

    expect(screen.getByText('Cover').parentElement).not.toHaveClass('invisible');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(CoverLanding.displayName).toBe('CoverLanding');
  });
});
