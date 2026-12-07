import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AnnouncementNotice } from './AnnouncementNotice';

describe('AnnouncementNotice', () => {
  it('says what the announcement says, under its heading', () => {
    render(<AnnouncementNotice severity="warning" text={'Server restarting\nat 10pm'} />);

    expect(screen.getByText('Announcement')).toBeInTheDocument();
    expect(screen.getByText('Server restarting')).toBeInTheDocument();
    expect(screen.getByText('at 10pm')).toBeInTheDocument();
  });

  it('offers to put it away only where it can be', async () => {
    const onDismiss = vi.fn();
    const { rerender } = render(<AnnouncementNotice severity="info" text="News" />);

    expect(screen.queryByRole('button', { name: 'Dismiss' })).not.toBeInTheDocument();

    rerender(<AnnouncementNotice severity="info" text="News" onDismiss={onDismiss} />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Dismiss' }));

    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it('draws an example quieter than something actually written', () => {
    render(<AnnouncementNotice severity="info" text="An example" isPlaceholder />);

    expect(screen.getByText('An example').closest('.break-words')).toHaveClass('text-text-muted');
  });

  it('folds a long announcement to its first lines, with a way to read the rest', async () => {
    const tall = vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(400);
    const user = userEvent.setup();

    render(<AnnouncementNotice severity="info" text={'one\ntwo\nthree\nfour\nfive\nsix'} />);
    await user.click(screen.getByRole('button', { name: 'Show more' }));

    expect(screen.getByRole('button', { name: 'Show less' })).toBeInTheDocument();
    tall.mockRestore();
  });

  it('offers nothing more where the whole announcement already shows', () => {
    render(<AnnouncementNotice severity="info" text="Short" />);

    expect(screen.queryByRole('button', { name: 'Show more' })).not.toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AnnouncementNotice.displayName).toBe('AnnouncementNotice');
  });
});
