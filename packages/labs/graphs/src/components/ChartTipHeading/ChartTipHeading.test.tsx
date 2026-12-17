import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ChartTipHeading } from './ChartTipHeading';

describe('ChartTipHeading', () => {
  it('holds its words', () => {
    render(<ChartTipHeading>Tuesday</ChartTipHeading>);
    expect(screen.getByText('Tuesday')).toBeInTheDocument();
  });
});
