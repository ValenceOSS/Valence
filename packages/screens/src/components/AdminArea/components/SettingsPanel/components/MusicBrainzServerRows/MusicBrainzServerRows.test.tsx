import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MusicBrainzServerRows } from './MusicBrainzServerRows';

const notified = vi.hoisted(() => ({ worked: vi.fn(), failed: vi.fn() }));

const saved = vi.hoisted(() =>
  vi.fn<(change: { address: string; fallsBack: boolean }) => Promise<{ message: string } | null>>(
    () => Promise.resolve(null),
  ),
);

vi.mock('@ValenceUI/notify', () => ({ notify: notified }));
vi.mock('@ValenceLabs/core/components/Toast/failed', () => ({ failed: notified.failed }));
vi.mock('@ValenceLabs/core/components/Toast/worked', () => ({ worked: notified.worked }));

vi.mock('@ValenceClient/admin/saveMusicBrainzServer', () => ({
  saveMusicBrainzServer: saved,
}));

beforeEach(() => {
  saved.mockClear();
  notified.worked.mockClear();
  notified.failed.mockClear();
});

describe('MusicBrainzServerRows', () => {
  it('says musicbrainz.org is asked, and offers no fallback switch, while no server is set', () => {
    render(
      <MusicBrainzServerRows server={{ address: '', fallsBack: true }} onSaved={() => undefined} />,
    );

    expect(screen.getByText('musicbrainz.org')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Use your own' })).toBeInTheDocument();
    expect(screen.queryByRole('switch')).toBeNull();
  });

  it('saves an address of the admin’s own, keeping the fallback as it was', async () => {
    const user = userEvent.setup({ delay: null });
    const onSaved = vi.fn();

    render(<MusicBrainzServerRows server={{ address: '', fallsBack: true }} onSaved={onSaved} />);

    await user.click(screen.getByRole('button', { name: 'Use your own' }));
    await user.type(screen.getByLabelText('MusicBrainz server address'), ' http://mb:5000 ');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(saved).toHaveBeenCalledWith({ address: 'http://mb:5000', fallsBack: true });
    expect(notified.worked).toHaveBeenCalledWith('MusicBrainz server saved.');
    expect(onSaved).toHaveBeenCalled();
  });

  it('turns the fallback off for the address just saved, before the settings are read again', async () => {
    const user = userEvent.setup({ delay: null });
    const server = { address: 'http://old:5000', fallsBack: true };

    render(<MusicBrainzServerRows server={server} onSaved={() => undefined} />);

    await user.click(screen.getByRole('button', { name: 'Change' }));
    await user.clear(screen.getByLabelText('MusicBrainz server address'));
    await user.type(screen.getByLabelText('MusicBrainz server address'), 'http://new:5000');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await user.click(await screen.findByRole('switch'));

    expect(saved).toHaveBeenLastCalledWith({ address: 'http://new:5000', fallsBack: false });
  });

  it('opens and closes nothing while a change is being saved', async () => {
    const user = userEvent.setup({ delay: null });

    saved.mockReturnValueOnce(new Promise(() => undefined));
    render(
      <MusicBrainzServerRows
        server={{ address: 'http://old:5000', fallsBack: true }}
        onSaved={() => undefined}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Change' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  });

  it('keeps the field open and says why where the server would not keep the address', async () => {
    const user = userEvent.setup({ delay: null });

    saved.mockResolvedValueOnce({ message: 'Valence couldn’t reach it.' });
    render(
      <MusicBrainzServerRows server={{ address: '', fallsBack: true }} onSaved={() => undefined} />,
    );

    await user.click(screen.getByRole('button', { name: 'Use your own' }));
    await user.type(screen.getByLabelText('MusicBrainz server address'), 'http://mb:5000');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(notified.failed).toHaveBeenCalledWith('Valence couldn’t reach it.');
    expect(screen.getByLabelText('MusicBrainz server address')).toBeInTheDocument();
  });

  it('names a server of the admin’s own, turns its fallback off, and goes back to musicbrainz.org', async () => {
    const user = userEvent.setup({ delay: null });

    render(
      <MusicBrainzServerRows
        server={{ address: 'http://mb:5000', fallsBack: true }}
        onSaved={() => undefined}
      />,
    );

    expect(screen.getByText('Valence looks music up on http://mb:5000.')).toBeInTheDocument();

    await user.click(
      screen.getByRole('switch', { name: "Use musicbrainz.org when your server can't be reached" }),
    );

    expect(saved).toHaveBeenLastCalledWith({ address: 'http://mb:5000', fallsBack: false });

    await user.click(screen.getByRole('button', { name: 'Use musicbrainz.org' }));

    expect(saved).toHaveBeenLastCalledWith({ address: '', fallsBack: false });
  });

  it('sets a display name so devtools can identify it', () => {
    expect(MusicBrainzServerRows.displayName).toBe('MusicBrainzServerRows');
  });
});
