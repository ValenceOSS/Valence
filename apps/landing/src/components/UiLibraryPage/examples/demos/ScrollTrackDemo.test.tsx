import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ScrollTrackDemo } from './ScrollTrackDemo';

describe('ScrollTrackDemo', () => {
  it('draws a row too wide for its card', () => {
    render(<ScrollTrackDemo />);

    expect(screen.getByText('Session')).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ScrollTrackDemo.displayName).toBe('ScrollTrackDemo');
  });
});
