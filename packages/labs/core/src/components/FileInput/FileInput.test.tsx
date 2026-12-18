import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FileInput } from './FileInput';

const poster = new File(['poster'], 'poster.png', { type: 'image/png' });
const notes = new File(['notes'], 'notes.txt', { type: 'text/plain' });

describe('FileInput', () => {
  it('takes the files chosen', async () => {
    const onFilesChange = vi.fn();
    const { container } = render(
      <FileInput aria-label="Poster" accept="image/*" onFilesChange={onFilesChange} />,
    );
    const input = container.querySelector('input[type=file]');
    if (!(input instanceof HTMLInputElement)) throw new Error('no file input');
    await userEvent.upload(input, poster);
    expect(onFilesChange).toHaveBeenCalledWith([poster]);
  });

  it('turns away files it does not accept', async () => {
    const onReject = vi.fn();
    const { container } = render(
      <FileInput aria-label="Poster" accept="image/*" onReject={onReject} />,
    );
    const input = container.querySelector('input[type=file]');
    if (!(input instanceof HTMLInputElement)) throw new Error('no file input');
    await userEvent.upload(input, notes, { applyAccept: false });
    expect(onReject).toHaveBeenCalledWith([notes]);
  });

  it('shows how far an upload has got', () => {
    render(<FileInput aria-label="Poster" progress={0.4} uploadingText="Uploading" />);
    expect(screen.getAllByRole('progressbar')[0]).toHaveAttribute('aria-valuenow', '40');
  });
});
