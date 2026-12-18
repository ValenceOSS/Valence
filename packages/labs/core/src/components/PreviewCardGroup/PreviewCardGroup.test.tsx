import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PreviewCard } from '@ValenceLabs/core/components/PreviewCard/PreviewCard';
import { PreviewCardGroup } from './PreviewCardGroup';

describe('PreviewCardGroup', () => {
  it('holds the cards that share one preview', () => {
    render(
      <PreviewCardGroup>
        <PreviewCard detail="1995">
          <span>Heat</span>
        </PreviewCard>
        <PreviewCard detail="2016">
          <span>Arrival</span>
        </PreviewCard>
      </PreviewCardGroup>,
    );
    expect(screen.getByText('Heat')).toBeInTheDocument();
    expect(screen.getByText('Arrival')).toBeInTheDocument();
  });
});
