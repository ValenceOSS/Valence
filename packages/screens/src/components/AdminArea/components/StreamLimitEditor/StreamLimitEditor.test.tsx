import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { StreamLimit } from '@ValenceContracts/schemas/StreamLimit';
import { StreamLimitEditor } from './StreamLimitEditor';

const notify = vi.hoisted(() => ({ failed: vi.fn() }));

vi.mock('@ValenceUI/notify', () => ({ notify }));

beforeEach(() => {
  notify.failed.mockReset();
});

const FREE: StreamLimit = {
  maxBitrateKbps: null,
  maxStreams: null,
  maxQuality: null,
  limitsDownloads: false,
};

describe('StreamLimitEditor', () => {
  it('shows the limit as it is saved', () => {
    render(
      <StreamLimitEditor
        own={{ maxBitrateKbps: 4000, maxStreams: 3, maxQuality: '1080p', limitsDownloads: true }}
        onSave={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: 'Highest quality' })).toHaveTextContent('1080p');
    expect(screen.getByRole('button', { name: 'Highest bitrate' })).toHaveTextContent('4 Mbps');
    expect(screen.getByRole('button', { name: 'Streams at once' })).toHaveTextContent('3');
    expect(screen.getByRole('switch', { name: 'Limit downloads too' })).toBeChecked();
  });

  it('shows no limit before the limit has been read', () => {
    render(<StreamLimitEditor own={undefined} onSave={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Highest bitrate' })).toHaveTextContent('No limit');
  });

  it('keeps nothing until something is changed', () => {
    const onSave = vi.fn<(limit: StreamLimit) => Promise<boolean>>();

    render(<StreamLimitEditor own={FREE} onSave={onSave} />);

    expect(onSave).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument();
  });

  it('keeps each change the moment it is made, with the rest of the limit as it stands', async () => {
    const onSave = vi.fn<(limit: StreamLimit) => Promise<boolean>>().mockResolvedValue(true);
    const user = userEvent.setup();

    render(<StreamLimitEditor own={FREE} onSave={onSave} />);

    await user.click(screen.getByRole('button', { name: 'Highest quality' }));
    await user.click(await screen.findByRole('menuitemradio', { name: '720p' }));

    expect(onSave).toHaveBeenLastCalledWith({ ...FREE, maxQuality: '720p' });

    await user.click(screen.getByRole('button', { name: 'Streams at once' }));
    await user.click(await screen.findByRole('menuitemradio', { name: '2' }));

    expect(onSave).toHaveBeenLastCalledWith({ ...FREE, maxStreams: 2 });
    expect(notify.failed).not.toHaveBeenCalled();
  });

  it('says when a change could not be kept, and goes back to the limit as it stands', async () => {
    const onSave = vi.fn<(limit: StreamLimit) => Promise<boolean>>().mockResolvedValue(false);
    const user = userEvent.setup();

    render(<StreamLimitEditor own={FREE} onSave={onSave} />);

    await user.click(screen.getByRole('button', { name: 'Streams at once' }));
    await user.click(await screen.findByRole('menuitemradio', { name: '1' }));

    await waitFor(() => {
      expect(notify.failed).toHaveBeenCalledWith('Streaming limits couldn’t be saved.');
    });
    expect(screen.getByRole('button', { name: 'Streams at once' })).toHaveTextContent('No limit');
  });

  it('sends a change made while one is on its way after it, so the last made is kept last', async () => {
    let answer: (saved: boolean) => void = () => undefined;
    const onSave = vi
      .fn<(limit: StreamLimit) => Promise<boolean>>()
      .mockReturnValueOnce(
        new Promise((resolve) => {
          answer = resolve;
        }),
      )
      .mockResolvedValue(true);
    const user = userEvent.setup();

    render(<StreamLimitEditor own={FREE} onSave={onSave} />);

    await user.click(screen.getByRole('button', { name: 'Highest quality' }));
    await user.click(await screen.findByRole('menuitemradio', { name: '720p' }));
    await user.click(screen.getByRole('button', { name: 'Streams at once' }));
    await user.click(await screen.findByRole('menuitemradio', { name: '2' }));

    expect(onSave).toHaveBeenCalledOnce();
    expect(screen.getByRole('button', { name: 'Streams at once' })).toHaveTextContent('2');

    answer(true);

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledTimes(2);
    });
    expect(onSave).toHaveBeenLastCalledWith({ ...FREE, maxQuality: '720p', maxStreams: 2 });
  });

  it('sets a display name so devtools can identify it', () => {
    expect(StreamLimitEditor.displayName).toBe('StreamLimitEditor');
  });
});
