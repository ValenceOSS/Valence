import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ChartArtwork } from './ChartArtwork';

describe('ChartArtwork', () => {
  it('names the chart and draws its length and the country’s full name over its cover', () => {
    const { container } = render(<ChartArtwork size={100} place="UK" country="GB" />);

    expect(screen.getByRole('img', { name: 'Top 100: United Kingdom' })).toBeInTheDocument();
    expect(screen.getByText('Top 100')).toBeInTheDocument();
    expect(screen.getByText('United Kingdom')).toBeInTheDocument();
    expect(container.innerHTML).toContain('/api/music/editors/flags/GB');
  });

  it('draws a city’s chart on a photograph of it, under its own name', () => {
    const { container } = render(<ChartArtwork size={25} place="Manchester" country="GB" isCity />);

    expect(screen.getByText('Manchester')).toBeInTheDocument();
    expect(container.innerHTML).toContain('/api/music/editors/cities/Manchester');
  });

  it('draws the world’s chart on its own cover', () => {
    const { container } = render(<ChartArtwork size={100} place="Global" country={null} />);

    expect(container.innerHTML).toContain('/api/music/editors/flags/GL');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ChartArtwork.displayName).toBe('ChartArtwork');
  });
});
