import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { MediaTile } from './MediaTile';

describe('MediaTile', () => {
  it('reads out its title, line and facts, and is pressed whole', async () => {
    const onPress = vi.fn();
    render(
      <MediaTile
        title="Arrival"
        subtitle="2016"
        picture="/arrival.jpg"
        badges={[{ label: 'In the library', tone: 'success' }]}
        onPress={onPress}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Arrival, 2016, In the library' }));
    expect(onPress).toHaveBeenCalledOnce();
    expect(screen.getByText('In the library')).toBeInTheDocument();
  });

  it('follows its address where it has one', () => {
    render(<MediaTile title="Arrival" href="/films/arrival" onPress={() => {}} />);
    expect(screen.getByRole('link', { name: 'Arrival' })).toHaveAttribute('href', '/films/arrival');
  });

  it('is read out as it is told to be', () => {
    render(<MediaTile title="Arrival" label="Ask for Arrival" onPress={() => {}} />);
    expect(screen.getByRole('button', { name: 'Ask for Arrival' })).toBeInTheDocument();
  });

  it('stands its first letter in for a picture that will not load', () => {
    const { container } = render(
      <MediaTile title="arrival" picture="/missing.jpg" onPress={() => {}} />,
    );
    const picture = container.querySelector('img');
    expect(picture).not.toBeNull();
    if (picture !== null) fireEvent.error(picture);
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByText('A')).toBeInTheDocument();
  });

  it('lays a still flat with its logo, which goes where it will not load', () => {
    const { container } = render(
      <MediaTile
        title="Arrival"
        picture="/still.jpg"
        logo="/logo.png"
        shape="wide"
        onPress={() => {}}
      />,
    );
    expect(container.querySelector('.aspect-video')).not.toBeNull();
    const logo = container.querySelector('img[src="/logo.png"]');
    expect(logo).not.toBeNull();
    if (logo !== null) fireEvent.error(logo);
    expect(container.querySelector('img[src="/logo.png"]')).toBeNull();
  });

  it('draws no logo on a poster', () => {
    const { container } = render(<MediaTile title="Arrival" logo="/logo.png" onPress={() => {}} />);
    expect(container.querySelector('img[src="/logo.png"]')).toBeNull();
  });

  it('carries a corner, an overlay, a foot and a meter of the caller’s own', () => {
    render(
      <MediaTile
        title="Arrival"
        corner={<span>Watched</span>}
        overlay={<span>Asked by Sam</span>}
        foot={<span>Downloading</span>}
        meter={{ value: 40, label: '40% downloaded' }}
        onPress={() => {}}
      />,
    );
    expect(screen.getByText('Watched')).toBeInTheDocument();
    expect(screen.getByText('Asked by Sam')).toBeInTheDocument();
    expect(screen.getByText('Downloading')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: '40% downloaded' })).toBeInTheDocument();
  });

  it('shines a fact that is still under way, and only that one', () => {
    const { container } = render(
      <MediaTile
        title="Dune"
        badges={[
          { label: 'Downloading', tone: 'working' },
          { label: 'Requested', tone: 'info' },
        ]}
        onPress={() => {}}
      />,
    );
    expect(container.querySelectorAll('[data-shine]')).toHaveLength(1);
  });

  it('stands still with nothing to press when given neither a press nor an address', () => {
    render(<MediaTile title="Ana de Armas" subtitle="Joi" />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getByText('Ana de Armas')).toBeTruthy();
  });

  it('has a display name', () => {
    expect(MediaTile.displayName).toBe('MediaTile');
  });
});
