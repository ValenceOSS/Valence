import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EasedSwapFace } from './EasedSwapFace';

describe('EasedSwapFace', () => {
  it('holds what it is given, within reach while it is shown', () => {
    render(
      <EasedSwapFace>
        <p>Name</p>
      </EasedSwapFace>,
    );

    expect(screen.getByText('Name').closest('[data-eased-swap-face]')).not.toHaveAttribute('inert');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(EasedSwapFace.displayName).toBe('EasedSwapFace');
  });
});
