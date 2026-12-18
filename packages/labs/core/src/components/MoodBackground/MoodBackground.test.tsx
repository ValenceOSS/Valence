import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MoodBackground } from './MoodBackground';

describe('MoodBackground', () => {
  it('lies behind the page, out of the way of readers', () => {
    const { container } = render(<MoodBackground lights={[{ color: '#336699', at: '20% 30%' }]} />);
    expect(container.firstElementChild).toHaveAttribute('role', 'presentation');
  });

  it('falls back to the house lights', () => {
    const { container } = render(<MoodBackground />);
    expect(container.querySelector('canvas')).toBeInTheDocument();
  });
});
