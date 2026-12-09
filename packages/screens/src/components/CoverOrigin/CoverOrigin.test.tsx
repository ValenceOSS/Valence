import { render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { endCoverFlight, readCoverFlight, takeOffCover } from '@ValenceScreens/music/coverFlight';
import { CoverOrigin } from './CoverOrigin';

afterEach(() => {
  const flight = readCoverFlight();

  if (flight !== null) {
    endCoverFlight(flight.id);
  }
});

describe('CoverOrigin', () => {
  it('lets a flight take off from the cover while it is drawn, and not once it is gone', () => {
    const { unmount } = render(
      <CoverOrigin name="editors:a">
        <span>Cover</span>
      </CoverOrigin>,
    );

    takeOffCover('editors:a', 'cover');

    expect(readCoverFlight()).not.toBeNull();

    endCoverFlight(readCoverFlight()?.id ?? 0);
    unmount();
    takeOffCover('editors:a', 'cover');

    expect(readCoverFlight()).toBeNull();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(CoverOrigin.displayName).toBe('CoverOrigin');
  });
});
