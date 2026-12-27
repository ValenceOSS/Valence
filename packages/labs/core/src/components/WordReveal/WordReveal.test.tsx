import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { WordReveal } from './WordReveal';

describe('WordReveal', () => {
  it('spells the word a letter at a time', () => {
    const { container } = render(<WordReveal word="Valence" isShown />);

    expect(container.textContent).toBe('Valence');
    expect(container.querySelectorAll('span.inline-block')).toHaveLength(7);
  });

  it('opens its room only once it is told to', () => {
    const { container, rerender } = render(<WordReveal word="Hi" isShown={false} />);

    expect(container.firstElementChild).not.toHaveAttribute('data-shown');

    rerender(<WordReveal word="Hi" isShown />);

    expect(container.firstElementChild).toHaveAttribute('data-shown');
  });

  it('is hidden from screen readers, since the word is said elsewhere', () => {
    const { container } = render(<WordReveal word="Valence" isShown={false} />);

    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
  });

  it('takes the caller’s lettering', () => {
    const { container } = render(
      <WordReveal word="Hi" isShown hasArrived wordClassName="text-xl" />,
    );

    expect(container.querySelector('.text-xl')).toHaveTextContent('Hi');
  });
});
