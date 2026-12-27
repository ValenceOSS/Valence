import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AvatarBorderPage } from './AvatarBorderPage';

describe('AvatarBorderPage', () => {
  it('draws a picture in every kind of border', () => {
    const { container } = render(<AvatarBorderPage />);

    for (const kind of ['ring', 'gradient', 'glow', 'dashed', 'double']) {
      expect(container.querySelector(`[data-border="${kind}"]`)).not.toBeNull();
    }
  });
});
