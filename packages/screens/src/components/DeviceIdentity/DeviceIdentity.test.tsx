import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ReadDeviceSchema } from '@ValenceContracts/schemas/SignedInDevice';
import { verbatimMessage } from '@ValenceI18n/verbatimMessage';
import { DeviceIdentity } from './DeviceIdentity';

const DEVICE = ReadDeviceSchema.parse({
  id: 'session-1',
  name: verbatimMessage('Chrome on macOS'),
  device: verbatimMessage('Mac'),
  client: verbatimMessage('Chrome on macOS'),
  address: '10.0.0.2',
  signedInAt: '2026-08-10T09:00:00.000Z',
  expiresAt: '2026-09-10T00:00:00.000Z',
  isCurrent: true,
});

describe('DeviceIdentity', () => {
  it('names the device, with what it reaches Valence through and from where on one line', () => {
    render(<DeviceIdentity device={DEVICE} />);

    expect(screen.getByText('Mac')).toBeInTheDocument();
    expect(screen.getByText('Chrome on macOS · 10.0.0.2')).toBeInTheDocument();
  });

  it('calls an address on the server’s own machine localhost', () => {
    render(<DeviceIdentity device={{ ...DEVICE, address: '::1' }} />);

    expect(screen.getByText('Chrome on macOS · Localhost')).toBeInTheDocument();
  });

  it('marks this device, unless something else already says so', () => {
    const { rerender } = render(<DeviceIdentity device={DEVICE} />);

    expect(screen.getByText('This device')).toBeInTheDocument();

    rerender(<DeviceIdentity device={DEVICE} hasMark={false} />);

    expect(screen.queryByText('This device')).not.toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(DeviceIdentity.displayName).toBe('DeviceIdentity');
  });
});
