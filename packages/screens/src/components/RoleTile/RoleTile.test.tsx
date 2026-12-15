import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RoleTile } from './RoleTile';

describe('RoleTile', () => {
  it('draws a different mark for a role that holds everything', () => {
    const everything = render(<RoleTile color="#ef4444" grantsEverything />).container.innerHTML;
    const some = render(<RoleTile color="#ef4444" grantsEverything={false} />).container.innerHTML;

    expect(everything).not.toBe(some);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(RoleTile.displayName).toBe('RoleTile');
  });
});
