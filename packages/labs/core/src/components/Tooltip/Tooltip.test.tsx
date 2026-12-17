import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Tooltip } from './Tooltip';

describe('Tooltip', () => {
  it('names what it is over on hover', async () => {
    render(
      <Tooltip label="Play" keys="Space" delay={0}>
        <Button>▶</Button>
      </Tooltip>,
    );
    await userEvent.hover(screen.getByRole('button'));
    expect(await screen.findByText('Play')).toBeInTheDocument();
  });

  it('shows at once when held open', () => {
    render(
      <Tooltip label="Play" open>
        <Button>▶</Button>
      </Tooltip>,
    );
    expect(screen.getByText('Play')).toBeInTheDocument();
  });
});
