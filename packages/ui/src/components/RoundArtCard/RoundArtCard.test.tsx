import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { RoundArtCard } from './RoundArtCard';

describe('RoundArtCard', () => {
  it('is pressed by its name', async () => {
    const onSelect = vi.fn();

    render(<RoundArtCard title="Garden Friends" imageUrl="/backdrop.webp" onSelect={onSelect} />);

    await userEvent.click(screen.getByRole('button', { name: 'Garden Friends' }));

    expect(onSelect).toHaveBeenCalledOnce();
  });

  it('draws its logo, and writes its name in place of a logo that is missing', () => {
    const { container } = render(
      <RoundArtCard title="Garden Friends" logoUrl="/logo.webp" onSelect={() => undefined} />,
    );

    expect(screen.queryByText('Garden Friends')).not.toBeInTheDocument();

    const logo = container.querySelector('img[src="/logo.webp"]');

    if (logo !== null) {
      fireEvent.error(logo);
    }

    expect(screen.getByText('Garden Friends')).toBeInTheDocument();
  });

  it('writes its name where it has no logo at all', () => {
    render(<RoundArtCard title="Garden Friends" onSelect={() => undefined} />);

    expect(screen.getByText('Garden Friends')).toBeInTheDocument();
  });

  it('waits to ask for its pictures where told to', () => {
    const { container } = render(
      <RoundArtCard
        title="Garden Friends"
        imageUrl="/backdrop.webp"
        logoUrl="/logo.webp"
        onSelect={() => undefined}
        isLazy
      />,
    );

    expect(container.querySelectorAll('img[loading="lazy"]')).toHaveLength(2);
  });

  it('becomes a link where it has somewhere to go', () => {
    render(<RoundArtCard title="Garden Friends" href="/show/1" onSelect={() => undefined} />);

    expect(screen.getByRole('link', { name: 'Garden Friends' })).toHaveAttribute('href', '/show/1');
  });
});
