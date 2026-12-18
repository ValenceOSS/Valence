import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ChartTipNote } from './ChartTipNote';

describe('ChartTipNote', () => {
  it('holds its words', () => {
    render(<ChartTipNote>Tuesday</ChartTipNote>);
    expect(screen.getByText('Tuesday')).toBeInTheDocument();
  });
});
