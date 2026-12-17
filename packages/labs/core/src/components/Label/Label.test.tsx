import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Label } from './Label';

describe('Label', () => {
  it('names the control it is for', () => {
    render(
      <>
        <Label htmlFor="name">Name</Label>
        <input id="name" />
      </>,
    );
    expect(screen.getByLabelText('Name')).toBeInTheDocument();
  });

  it('says when the answer is optional', () => {
    render(<Label optional="Optional">Nickname</Label>);
    expect(screen.getByText('Optional')).toBeInTheDocument();
  });
});
