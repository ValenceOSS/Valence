import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RailCard } from './RailCard';

describe('RailCard', () => {
  it('shows what it is and keeps its details for when it rises', () => {
    render(
      <RailCard
        picture="/heat.jpg"
        details={<p>1995 · Crime</p>}
        pictureActions={<button type="button">Play</button>}
      >
        <span>Heat</span>
      </RailCard>,
    );
    expect(screen.getByText('Heat')).toBeInTheDocument();
    expect(screen.queryByText('1995 · Crime')).not.toBeInTheDocument();
  });
});
