import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BubbleWord } from '@ValenceLanding/components/HomePage/components/HomeIntro/components/BubbleWord/BubbleWord';

describe('BubbleWord', () => {
  it('draws each letter of the word on its own, hidden from assistive technology', () => {
    const { container } = render(<BubbleWord word="own." from={0} isShown />);
    const word = container.firstElementChild;

    expect(word).toHaveAttribute('aria-hidden', 'true');
    expect(word?.children).toHaveLength(4);
    expect(word).toHaveTextContent('own.');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(BubbleWord.displayName).toBe('BubbleWord');
  });
});
