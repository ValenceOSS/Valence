import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AnimatedHeight } from './AnimatedHeight';

describe('AnimatedHeight', () => {
  it('holds what it is given', () => {
    render(
      <AnimatedHeight>
        <p>Step one</p>
      </AnimatedHeight>,
    );

    expect(screen.getByText('Step one')).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AnimatedHeight.displayName).toBe('AnimatedHeight');
  });
});
