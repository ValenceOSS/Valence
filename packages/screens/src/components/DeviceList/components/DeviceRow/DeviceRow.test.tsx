import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ReadDeviceSchema } from '@ValenceContracts/schemas/SignedInDevice';
import { verbatimMessage } from '@ValenceI18n/verbatimMessage';
import { DeviceRow } from './DeviceRow';

const DEVICE = ReadDeviceSchema.parse({
  id: 'session-1',
  name: verbatimMessage('Chrome on macOS'),
  address: '10.0.0.2',
  signedInAt: '2026-08-10T09:00:00.000Z',
  lastActiveAt: '2026-08-12T09:00:00.000Z',
  expiresAt: '2026-09-10T00:00:00.000Z',
  isCurrent: false,
});

const NOBODY = null;

describe('DeviceRow', () => {
  it('says when the device was last active and when it signed in', () => {
    render(<DeviceRow device={DEVICE} onRename={NOBODY} onEnd={NOBODY} />);

    expect(screen.getByText(/^Last active/)).toBeInTheDocument();
    expect(screen.getByText(/· Signed in/)).toBeInTheDocument();
  });

  it('says a device in use right now is active now', () => {
    render(
      <DeviceRow device={{ ...DEVICE, isActiveNow: true }} onRename={NOBODY} onEnd={NOBODY} />,
    );

    expect(screen.getByText('Active now')).toBeInTheDocument();
    expect(screen.queryByText(/^Last active/)).not.toBeInTheDocument();
  });

  it('renames or signs out the device on request', async () => {
    const onRename = vi.fn();
    const onEnd = vi.fn();

    render(<DeviceRow device={DEVICE} onRename={onRename} onEnd={onEnd} />);

    await userEvent.click(screen.getByRole('button', { name: 'Rename Chrome on macOS' }));
    await userEvent.click(screen.getByRole('button', { name: 'Sign out Chrome on macOS' }));

    expect(onRename).toHaveBeenCalledWith(DEVICE);
    expect(onEnd).toHaveBeenCalledWith(DEVICE);
  });

  it('offers no way to sign out the device it is open on', () => {
    render(
      <DeviceRow device={{ ...DEVICE, isCurrent: true }} onRename={vi.fn()} onEnd={vi.fn()} />,
    );

    expect(screen.queryByRole('button', { name: /^Sign out/ })).not.toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(DeviceRow.displayName).toBe('DeviceRow');
  });
});
