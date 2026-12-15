import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CircleQuestion as CircleQuestionIcon } from '@keyline-icons/react/fill';
import { ToneMark } from './ToneMark';

describe('ToneMark', () => {
  it('is read out as what it stands for', () => {
    render(<ToneMark tone="success" label="Available" />);

    expect(screen.getByRole('img', { name: 'Available' })).toBeInTheDocument();
  });

  it('is left unread where its words are beside it', () => {
    const { container } = render(<ToneMark tone="success" />);

    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('carries its tone’s mark, or one of its own', () => {
    const { container, rerender } = render(<ToneMark tone="danger" label="Failed" />);

    expect(container.querySelector('svg')).toBeInTheDocument();

    rerender(<ToneMark tone="highlight" icon={CircleQuestionIcon} label="To approve" />);

    expect(container.querySelector('svg')).toBeInTheDocument();
  });

  it('is larger standing alone than inline', () => {
    const { container, rerender } = render(<ToneMark tone="success" label="Available" />);

    expect(container.innerHTML).toContain('size-[1.125rem]');

    rerender(<ToneMark tone="success" label="Available" size="md" />);

    expect(container.innerHTML).toContain('size-5');
  });
});
