import { render, screen } from '@testing-library/react';
import { Star } from '@keyline-icons/react';
import { describe, expect, it } from 'vitest';
import type { BadgeSize, BadgeTone } from './Badge.types';
import { Badge } from './Badge';

describe('Badge', () => {
  it('says its words in its tone', () => {
    render(<Badge tone="success">Ready</Badge>);
    expect(screen.getByText('Ready').closest('.v-badge')).toHaveAttribute('data-tone', 'success');
  });

  it('is read by its label when it has only a mark', () => {
    render(<Badge tone="error" label="Failed" />);
    expect(screen.getByRole('img', { name: 'Failed' })).toBeInTheDocument();
  });

  it('spins while working and says so', () => {
    render(<Badge tone="working">Scanning</Badge>);
    expect(screen.getByText('Scanning')).toBeInTheDocument();
    expect(screen.getByLabelText('In progress')).toBeInTheDocument();
  });

  it('takes a custom colour as its tone', () => {
    render(<Badge colour="#ff0000">Custom</Badge>);
    const badge = screen.getByText('Custom').closest<HTMLElement>('.v-badge');
    expect(badge).toHaveAttribute('data-tone', 'custom');
    expect(badge?.style.getPropertyValue('--tone')).toBe('#ff0000');
  });
  it('takes every tone and size, softly or shining', () => {
    const tones: BadgeTone[] = [
      'quiet',
      'accent',
      'success',
      'warning',
      'error',
      'info',
      'working',
      'pending',
      'ended',
      'contrast',
      'overlay',
      'outline',
      'dashed',
    ];
    const sizes: BadgeSize[] = ['xs', 'sm', 'md', 'count', 'tally'];
    for (const tone of tones)
      for (const size of sizes)
        for (const soft of [false, true]) {
          const { container, unmount } = render(
            <Badge tone={tone} size={size} soft={soft} shine={soft}>
              {tone}
            </Badge>,
          );
          expect(container.firstElementChild).toHaveAttribute('data-size', size);
          unmount();
        }
  });

  it('shines work under way by itself, and nothing else unless asked', () => {
    const { container } = render(
      <>
        <Badge tone="working">Scanning</Badge>
        <Badge tone="working" shine={false}>
          Paused
        </Badge>
        <Badge tone="pending">Queued</Badge>
      </>,
    );
    expect(container.querySelectorAll('[data-shine]')).toHaveLength(1);
  });

  it('shows a mark alone at either size, hidden from readers without a label', () => {
    const { container, rerender } = render(<Badge tone="info" size="md" />);
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
    rerender(<Badge tone="info" size="sm" icon={Star} label="Starred" />);
    expect(screen.getByRole('img', { name: 'Starred' })).toBeInTheDocument();
    rerender(
      <Badge tone="success" icon={null}>
        Done
      </Badge>,
    );
    expect(container.querySelector('svg')).toBeNull();
    rerender(
      <Badge colour="#00ff00" shine>
        Custom
      </Badge>,
    );
    expect(container.firstElementChild).toHaveAttribute('data-soft');
  });

  it('fills with its own colour when told not to be soft', () => {
    const { container } = render(
      <Badge colour="#00ff00" soft={false}>
        Films
      </Badge>,
    );

    expect(container.firstElementChild).not.toHaveAttribute('data-soft');
    expect(container.firstElementChild).toHaveAttribute('data-tone', 'custom');
  });
});
