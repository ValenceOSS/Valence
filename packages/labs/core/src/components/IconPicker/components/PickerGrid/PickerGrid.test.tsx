import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PickerGrid } from './PickerGrid';

describe('PickerGrid', () => {
  it('offers a search over a named grid of icons', () => {
    render(<PickerGrid kind="icons" colour="red" chosen={null} onPick={() => undefined} />);
    expect(screen.getByRole('textbox', { name: 'Search icons' })).toBeInTheDocument();
    expect(screen.getByLabelText('Icons')).toBeInTheDocument();
  });
});
