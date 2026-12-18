import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Rail } from './Rail';

describe('Rail', () => {
  it('is a named row of cards', () => {
    render(
      <Rail title="Continue watching" count={2}>
        <div>Heat</div>
        <div>Arrival</div>
      </Rail>,
    );
    expect(screen.getByRole('region', { name: 'Continue watching' })).toHaveTextContent('Arrival');
  });

  it('turns a page back and forth with its arrows when it runs past its edge', () => {
    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(2000);
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(500);
    render(
      <Rail title="Continue watching" turns="arrows">
        <div>Heat</div>
      </Rail>,
    );
    expect(screen.getByRole('group', { name: 'Turn Continue watching' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Back a page of Continue watching' }),
    ).toBeInTheDocument();
    vi.restoreAllMocks();
  });

  it('links its title to everything in it', () => {
    render(
      <Rail title="Films" href="/films">
        <div>Heat</div>
      </Rail>,
    );
    expect(screen.getByRole('link', { name: /Films/u })).toHaveAttribute('href', '/films');
  });
});
