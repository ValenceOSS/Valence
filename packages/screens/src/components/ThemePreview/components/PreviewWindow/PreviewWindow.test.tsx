import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PreviewWindow } from './PreviewWindow';

describe('PreviewWindow', () => {
  it('draws the home page in the shade it is given, with its Play in that shade', () => {
    const { container } = render(<PreviewWindow shade="light" />);

    expect(container.firstElementChild).toHaveClass('bg-[var(--preview-light-surface)]');
    expect(container.querySelector('.bg-\\[var\\(--preview-light-play\\)\\]')).not.toBeNull();
    expect(container.querySelector('.bg-\\[var\\(--preview-dark-play\\)\\]')).toBeNull();
  });

  it('draws a row of posters under the hero', () => {
    const { container } = render(<PreviewWindow shade="dark" />);

    expect(container.querySelectorAll('.aspect-\\[2\\/3\\]')).toHaveLength(9);
  });

  it('names itself for React DevTools', () => {
    expect(PreviewWindow.displayName).toBe('PreviewWindow');
  });
});
