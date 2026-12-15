import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MetricsSection } from './MetricsSection';

describe('MetricsSection', () => {
  it('names the band by its heading and carries its line and content', () => {
    render(
      <MetricsSection id="machines" title="The machines" description="What they run on.">
        <p>Inside</p>
      </MetricsSection>,
    );

    expect(screen.getByRole('region', { name: 'The machines' })).toHaveTextContent('Inside');
    expect(screen.getByText('What they run on.')).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(MetricsSection.displayName).toBe('MetricsSection');
  });
});
