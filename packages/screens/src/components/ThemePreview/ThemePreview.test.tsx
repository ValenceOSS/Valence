import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ThemePreview } from './ThemePreview';

describe('ThemePreview', () => {
  it('draws one window for a theme of its own', () => {
    const { container } = render(<ThemePreview theme="dark" />);

    expect(container.querySelectorAll('.bg-\\[var\\(--preview-dark-surface\\)\\]')).toHaveLength(1);
    expect(container.querySelector('.bg-\\[var\\(--preview-light-surface\\)\\]')).toBeNull();
  });

  it('draws the system theme as light and dark together', () => {
    const { container } = render(<ThemePreview theme="system" />);

    expect(container.querySelector('.bg-\\[var\\(--preview-light-surface\\)\\]')).not.toBeNull();
    expect(container.querySelector('.bg-\\[var\\(--preview-dark-surface\\)\\]')).not.toBeNull();
  });

  it('names itself for React DevTools', () => {
    expect(ThemePreview.displayName).toBe('ThemePreview');
  });
});
