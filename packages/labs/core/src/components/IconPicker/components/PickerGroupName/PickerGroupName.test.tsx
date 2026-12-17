import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PickerGroupName } from './PickerGroupName';

describe('PickerGroupName', () => {
  it('names a group of the grid', () => {
    render(<PickerGroupName category={{ label: 'Media' }} />);
    expect(screen.getByText('Media')).toBeInTheDocument();
  });
});
