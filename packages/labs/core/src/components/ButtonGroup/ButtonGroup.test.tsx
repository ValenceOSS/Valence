import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { ButtonGroup } from './ButtonGroup';

describe('ButtonGroup', () => {
  it('reads its buttons as one named group', () => {
    render(
      <ButtonGroup label="Text alignment">
        <Button>Left</Button>
        <Button>Right</Button>
      </ButtonGroup>,
    );
    expect(screen.getByRole('group', { name: 'Text alignment' })).toContainElement(
      screen.getByRole('button', { name: 'Right' }),
    );
  });
});
