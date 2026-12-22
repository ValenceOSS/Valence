import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { anInstallPreview } from '@ValenceClient/testing/anInstallPreview';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { say } from '@ValenceI18n/say';
import { InstallReviewDialog } from './InstallReviewDialog';

const installPlugin = vi.hoisted(() => vi.fn());

vi.mock('@ValenceClient/plugins/installPlugin', () => ({ installPlugin }));

beforeEach(() => {
  installPlugin.mockReset().mockResolvedValue(undefined);
});

describe('InstallReviewDialog', () => {
  it('lists what an official plugin may do and installs it with the fingerprint of what was shown', async () => {
    const onInstalled = vi.fn();

    renderInAnAddress(
      <InstallReviewDialog
        preview={anInstallPreview()}
        onClose={vi.fn()}
        onInstalled={onInstalled}
      />,
    );

    expect(screen.getByText('Official')).toBeInTheDocument();
    expect(screen.getByText('Connect to other websites')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Install' }));

    await waitFor(() => {
      expect(onInstalled).toHaveBeenCalled();
    });

    expect(installPlugin).toHaveBeenCalledWith({
      token: 'token-1',
      acceptedPermissionsHash: 'a'.repeat(64),
      acceptUnsigned: false,
    });
  });

  it('installs a plugin a trusted key signed without the unsigned warning, saying Valence did not check it', async () => {
    renderInAnAddress(
      <InstallReviewDialog
        preview={anInstallPreview({ trust: 'trusted' })}
        onClose={vi.fn()}
        onInstalled={vi.fn()}
      />,
    );

    expect(screen.getByText('Key you trust')).toBeInTheDocument();
    expect(screen.getByText('Signed by a key you trust')).toBeInTheDocument();
    expect(screen.queryByText('Valence can’t verify this plugin')).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Install' }));

    expect(installPlugin).toHaveBeenCalledWith(expect.objectContaining({ acceptUnsigned: false }));
  });

  it('will not install an unsigned plugin until somebody says they understand', async () => {
    renderInAnAddress(
      <InstallReviewDialog
        preview={anInstallPreview({
          trust: 'unsigned',
          warnings: ['It asks to reach more hosts than before.'],
          replacesVersion: '0.9.0',
        })}
        onClose={vi.fn()}
        onInstalled={vi.fn()}
      />,
    );

    expect(screen.getByText('Valence can’t verify this plugin')).toBeInTheDocument();
    expect(screen.getByText('It asks to reach more hosts than before.')).toBeInTheDocument();
    expect(screen.getByText(/replaces version 0.9.0/u)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Install anyway' })).toBeDisabled();

    await userEvent.click(screen.getByRole('checkbox'));
    await userEvent.click(screen.getByRole('button', { name: 'Install anyway' }));

    await waitFor(() => {
      expect(installPlugin).toHaveBeenCalledWith(expect.objectContaining({ acceptUnsigned: true }));
    });
  });

  it('says when a plugin asks for nothing', () => {
    const preview = anInstallPreview();

    renderInAnAddress(
      <InstallReviewDialog
        preview={{ ...preview, plugin: { ...preview.plugin, permissions: [] } }}
        onClose={vi.fn()}
        onInstalled={vi.fn()}
      />,
    );

    expect(screen.getByText(/No permissions beyond showing its own pages/u)).toBeInTheDocument();
  });

  it('says what a plugin adds: its download clients and its sources', () => {
    const preview = anInstallPreview();

    renderInAnAddress(
      <InstallReviewDialog
        preview={{
          ...preview,
          plugin: {
            ...preview.plugin,
            downloadClients: [{ id: 'files', title: 'Example downloads', protocol: 'torrent' }],
            sources: [{ id: 'files', title: 'Example streams' }],
          },
        }}
        onClose={vi.fn()}
        onInstalled={vi.fn()}
      />,
    );

    expect(screen.getByRole('heading', { name: 'It adds' })).toBeInTheDocument();
    expect(screen.getByText('Example downloads')).toBeInTheDocument();
    expect(screen.getByText('Example streams')).toBeInTheDocument();
  });

  it('says when a plugin calls itself suitable for children, and not otherwise', () => {
    const preview = anInstallPreview();
    const title = say('screens.pluginsPanel.installReviewDialog.suitableForChildren');
    const { unmount } = renderInAnAddress(
      <InstallReviewDialog preview={preview} onClose={vi.fn()} onInstalled={vi.fn()} />,
    );

    expect(screen.queryByText(title)).not.toBeInTheDocument();
    unmount();

    renderInAnAddress(
      <InstallReviewDialog
        preview={{ ...preview, plugin: { ...preview.plugin, isSuitableForChildren: true } }}
        onClose={vi.fn()}
        onInstalled={vi.fn()}
      />,
    );

    expect(screen.getByText(title)).toBeInTheDocument();
  });

  it('says nothing of what a plugin adds where it adds neither', () => {
    renderInAnAddress(
      <InstallReviewDialog preview={anInstallPreview()} onClose={vi.fn()} onInstalled={vi.fn()} />,
    );

    expect(screen.queryByRole('heading', { name: 'It adds' })).not.toBeInTheDocument();
  });
});
