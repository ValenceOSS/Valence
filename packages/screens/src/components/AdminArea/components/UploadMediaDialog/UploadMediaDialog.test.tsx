import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { keyOfUpload, rememberUnfinishedUpload } from '@ValenceClient/library/unfinishedUploads';
import { UploadMediaDialog } from './UploadMediaDialog';
import type { Library } from '@ValenceContracts/schemas/Library';
import type { uploadMedia } from '@ValenceClient/library/uploadMedia';

type UploadOptions = NonNullable<Parameters<typeof uploadMedia>[3]>;

const uploadMediaMock = vi.hoisted(() => vi.fn());

const giveUpUploadMock = vi.hoisted(() => vi.fn());

const scans = vi.hoisted(() => {
  const listeners = new Set<() => void>();
  let snapshot = {
    progress: new Map<string, { libraryId: string; kind: string }>(),
    isScanningAll: false,
    isResettingAll: false,
  };

  return {
    subscribe: (listener: () => void) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => snapshot,
    reading: (libraryId: string | null) => {
      snapshot = {
        ...snapshot,
        progress: new Map(
          libraryId === null ? [] : [[`${libraryId}:scan`, { libraryId, kind: 'scan' }]],
        ),
      };
      listeners.forEach((listener) => {
        listener();
      });
    },
  };
});

vi.mock('@ValenceClient/library/uploadMedia', () => ({ uploadMedia: uploadMediaMock }));
vi.mock('@ValenceClient/library/giveUpUpload', () => ({ giveUpUpload: giveUpUploadMock }));
vi.mock('@ValenceScreens/components/AdminArea/scanCoordinator', () => ({
  subscribe: scans.subscribe,
  getSnapshot: scans.getSnapshot,
}));

const FILMS: Library = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  name: 'Films',
  kind: 'movies',
  path: '/media/films',
  itemCount: 0,
  lastScannedAt: null,
  defaultAudioLanguage: null,
  filesAtOnce: null,
  takesRequests: true,
  requestProfileId: null,
  requestPath: null,
  keepsShowsTogether: true,
  higherProfileAsks: 'ask',
  coverShape: 'square',
};

type AnEntry = {
  isFile: boolean;
  isDirectory: boolean;
  fullPath: string;
  file: (ok: (file: File) => void) => void;
};

const fileAt = (name: string, relativePath = ''): File => {
  const file = new File(['x'], name);

  Object.defineProperty(file, 'webkitRelativePath', { value: relativePath });

  return file;
};

const sizedFileAt = (name: string, bytes: number): File => {
  const file = new File(['x'.repeat(bytes)], name);

  Object.defineProperty(file, 'webkitRelativePath', { value: '' });

  return file;
};

beforeEach(() => {
  installPlatform(aFakePlatform());
  giveUpUploadMock.mockReset();
  giveUpUploadMock.mockResolvedValue(undefined);
  uploadMediaMock.mockReset();
  uploadMediaMock.mockResolvedValue({ path: '', bytes: 1 });
  scans.reading(null);
});

const draw = (library: Library | null = FILMS) => {
  const onClose = vi.fn();
  const onUploaded = vi.fn();

  render(<UploadMediaDialog library={library} onClose={onClose} onUploaded={onUploaded} />);

  return { onClose, onUploaded };
};

describe('UploadMediaDialog', () => {
  it('draws nothing while there is no library to upload into', () => {
    draw(null);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('names the library the files are going to', () => {
    draw();

    expect(screen.getByRole('dialog', { name: 'Upload to Films' })).toBeInTheDocument();
    expect(screen.getByText('Upload to Films')).toBeInTheDocument();
  });

  it('cannot upload until something has been chosen', () => {
    draw();

    expect(screen.getByRole('button', { name: 'Upload' })).toBeDisabled();
  });

  it('lists what was chosen as waiting, leaving out what the library would not read', async () => {
    const actor = userEvent.setup({ applyAccept: false });

    draw();

    await actor.upload(screen.getByLabelText(/Choose files to upload/), [
      fileAt('Arrival.mkv'),
      fileAt('cover.jpg'),
    ]);

    const list = screen.getByRole('list', { name: 'Files to upload' });

    expect(within(list).getByText('Arrival.mkv')).toBeInTheDocument();
    expect(within(list).getByText('Waiting')).toBeInTheDocument();
    expect(within(list).queryByText('cover.jpg')).not.toBeInTheDocument();
    expect(
      screen.getByText('1 file was skipped because this library doesn’t support its type.'),
    ).toBeInTheDocument();
  });

  it('offers only what the library reads when choosing files', () => {
    draw();

    const accepted = screen.getByLabelText(/Choose files to upload/).getAttribute('accept') ?? '';

    expect(accepted).toContain('.mkv');
    expect(accepted).toContain('.mp4');
    expect(accepted).not.toContain('.mp3');
  });

  it('offers tracks, not films, to a music library', () => {
    draw({ ...FILMS, kind: 'music', name: 'Music' });

    const accepted = screen.getByLabelText(/Choose files to upload/).getAttribute('accept') ?? '';

    expect(accepted).toContain('.mp3');
    expect(accepted).not.toContain('.mkv');
    expect(screen.getByText(/Music accepts .* .mp3/)).toBeInTheDocument();
  });

  it('takes files and folders dropped on it, queuing what the library reads and saying what it left out', async () => {
    draw();

    const zone = screen.getByText('Drop files or folders here').closest('label') ?? document.body;

    fireEvent.drop(zone, {
      dataTransfer: {
        items: [
          {
            webkitGetAsEntry: () => ({
              isFile: false,
              isDirectory: true,
              fullPath: '/Arrival (2016)',
              createReader: () => {
                let given = false;

                return {
                  readEntries: (done: (entries: AnEntry[]) => void) => {
                    done(
                      given
                        ? []
                        : [
                            {
                              isFile: true,
                              isDirectory: false,
                              fullPath: '/Arrival (2016)/Arrival.mkv',
                              file: (ok: (file: File) => void) => {
                                ok(new File(['x'], 'Arrival.mkv'));
                              },
                            },
                            {
                              isFile: true,
                              isDirectory: false,
                              fullPath: '/Arrival (2016)/poster.jpg',
                              file: (ok: (file: File) => void) => {
                                ok(new File(['x'], 'poster.jpg'));
                              },
                            },
                          ],
                    );
                    given = true;
                  },
                };
              },
            }),
          },
        ],
        files: [],
      },
    });

    expect(await screen.findByTitle('Arrival (2016)/Arrival.mkv')).toHaveTextContent('Arrival.mkv');
    expect(
      screen.getByText('1 file was skipped because this library doesn’t support its type.'),
    ).toBeInTheDocument();
  });

  it('keeps the folders a chosen folder had', async () => {
    const actor = userEvent.setup();

    draw();

    await actor.upload(screen.getByLabelText(/Choose a folder to upload/), [
      fileAt('Arrival.mkv', 'Arrival (2016)/Arrival.mkv'),
    ]);

    expect(screen.getByText('Arrival (2016)')).toBeInTheDocument();
    expect(screen.getByTitle('Arrival (2016)/Arrival.mkv')).toHaveTextContent('Arrival.mkv');
  });

  it('groups files under the folder they are in, in the order their paths read', async () => {
    const actor = userEvent.setup();

    draw();

    await actor.upload(screen.getByLabelText(/Choose a folder to upload/), [
      fileAt('S02E01.mkv', 'Show/Season 2/S02E01.mkv'),
      fileAt('S01E10.mkv', 'Show/Season 1/S01E10.mkv'),
      fileAt('S01E02.mkv', 'Show/Season 1/S01E02.mkv'),
    ]);

    const list = screen.getByRole('list', { name: 'Files to upload' });

    expect(within(list).getByText('Show / Season 1')).toBeInTheDocument();
    expect(within(list).getByText('Show / Season 2')).toBeInTheDocument();
    expect(
      within(list)
        .getAllByTitle(/\.mkv$/)
        .map((row) => row.textContent),
    ).toEqual(['S01E02.mkv', 'S01E10.mkv', 'S02E01.mkv']);
  });

  it('says how many files are queued and how large they are before anything is sent', async () => {
    const actor = userEvent.setup();

    draw();

    await actor.upload(screen.getByLabelText(/Choose files to upload/), [
      fileAt('Arrival.mkv'),
      fileAt('Dune.mkv'),
    ]);

    expect(screen.getByText('2 files, 2 B')).toBeInTheDocument();
    expect(screen.queryByRole('progressbar', { name: 'Uploaded' })).not.toBeInTheDocument();
  });

  it('names the skipped files where somebody points at the note', async () => {
    const actor = userEvent.setup({ applyAccept: false });

    draw();

    await actor.upload(screen.getByLabelText(/Choose files to upload/), [
      fileAt('Arrival.mkv'),
      fileAt('cover.jpg'),
    ]);
    await actor.hover(screen.getByText(/was skipped/));

    expect(await screen.findByText('Skipped files')).toBeInTheDocument();
    expect(screen.getAllByText('cover.jpg').length).toBeGreaterThan(0);
  });

  it('uploads each file to where its path says, then reports the library', async () => {
    const actor = userEvent.setup();
    const { onUploaded } = draw();

    await actor.upload(screen.getByLabelText(/Choose files to upload/), [
      fileAt('Arrival.mkv'),
      fileAt('Dune.mkv'),
    ]);
    await actor.click(screen.getByRole('button', { name: 'Upload' }));

    await waitFor(() => {
      expect(onUploaded).toHaveBeenCalledWith(FILMS);
    });

    expect(uploadMediaMock).toHaveBeenNthCalledWith(
      1,
      FILMS.id,
      'Arrival.mkv',
      expect.any(File),
      expect.anything(),
    );
    expect(uploadMediaMock).toHaveBeenNthCalledWith(
      2,
      FILMS.id,
      'Dune.mkv',
      expect.any(File),
      expect.anything(),
    );
    expect(screen.getAllByText('Uploaded')).toHaveLength(2);
    expect(screen.getByRole('status')).toHaveTextContent('2 files uploaded');
    expect(onUploaded).toHaveBeenCalledTimes(1);
  });

  it('says what the server said about a file it would not take, and carries on with the rest', async () => {
    const actor = userEvent.setup();
    const { onUploaded } = draw();

    uploadMediaMock.mockRejectedValueOnce(new Error('That disk is read-only to Valence.'));

    await actor.upload(screen.getByLabelText(/Choose files to upload/), [
      fileAt('Arrival.mkv'),
      fileAt('Dune.mkv'),
    ]);
    await actor.click(screen.getByRole('button', { name: 'Upload' }));

    expect(await screen.findByText('That disk is read-only to Valence.')).toBeInTheDocument();
    expect(screen.getByText('Failed')).toBeInTheDocument();
    expect(screen.getByText('Uploaded')).toBeInTheDocument();
    expect(onUploaded).toHaveBeenCalledTimes(1);
  });

  it('does not scan a library nothing arrived in', async () => {
    const actor = userEvent.setup();
    const { onUploaded } = draw();

    uploadMediaMock.mockRejectedValue(new Error('nope'));

    await actor.upload(screen.getByLabelText(/Choose files to upload/), [fileAt('Arrival.mkv')]);
    await actor.click(screen.getByRole('button', { name: 'Upload' }));

    expect(await screen.findByText('nope')).toBeInTheDocument();
    expect(onUploaded).not.toHaveBeenCalled();
  });

  it('sends only what has not arrived when somebody tries again', async () => {
    const actor = userEvent.setup();

    draw();

    uploadMediaMock.mockRejectedValueOnce(new Error('nope'));

    await actor.upload(screen.getByLabelText(/Choose files to upload/), [
      fileAt('Arrival.mkv'),
      fileAt('Dune.mkv'),
    ]);
    await actor.click(screen.getByRole('button', { name: 'Upload' }));
    await screen.findByText('nope');

    uploadMediaMock.mockClear();

    await actor.click(screen.getByRole('button', { name: 'Upload' }));

    await waitFor(() => {
      expect(uploadMediaMock).toHaveBeenCalledTimes(1);
    });

    expect(uploadMediaMock).toHaveBeenCalledWith(
      FILMS.id,
      'Arrival.mkv',
      expect.any(File),
      expect.anything(),
    );
  });

  it('says how much of the file being sent has arrived', async () => {
    const actor = userEvent.setup();

    draw();

    uploadMediaMock.mockImplementationOnce(
      (_library: string, _path: string, _file: File, { onProgress }: UploadOptions) => {
        onProgress?.(0.4);

        return new Promise(() => undefined);
      },
    );

    await actor.upload(screen.getByLabelText(/Choose files to upload/), [fileAt('Arrival.mkv')]);
    await actor.click(screen.getByRole('button', { name: 'Upload' }));

    expect(await screen.findByText('Uploading 40%')).toBeInTheDocument();
  });

  it('pads a single figure so the badge keeps its width as it counts', async () => {
    const actor = userEvent.setup();

    draw();

    uploadMediaMock.mockImplementationOnce(
      (_library: string, _path: string, _file: File, { onProgress }: UploadOptions) => {
        onProgress?.(0.05);

        return new Promise(() => undefined);
      },
    );

    await actor.upload(screen.getByLabelText(/Choose files to upload/), [fileAt('Arrival.mkv')]);
    await actor.click(screen.getByRole('button', { name: 'Upload' }));

    expect(
      await screen.findAllByText((_, element) => element?.textContent === 'Uploading \u20075%'),
    ).not.toHaveLength(0);
  });

  it('measures the whole run in bytes, with a bar under the file being sent', async () => {
    const actor = userEvent.setup();

    draw();

    uploadMediaMock.mockImplementationOnce(
      (_library: string, _path: string, _file: File, { onProgress }: UploadOptions) => {
        onProgress?.(0.5);

        return new Promise(() => undefined);
      },
    );

    await actor.upload(screen.getByLabelText(/Choose files to upload/), [
      sizedFileAt('Arrival.mkv', 4096),
      sizedFileAt('Dune.mkv', 4096),
    ]);
    await actor.click(screen.getByRole('button', { name: 'Upload' }));

    expect(await screen.findByText('Uploading file 1 of 2')).toBeInTheDocument();
    expect(screen.getByText('2.00 KB of 8.00 KB')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Uploaded' })).toHaveAttribute(
      'aria-valuenow',
      '2048',
    );
    expect(screen.getByRole('progressbar', { name: 'Uploading' })).toHaveAttribute(
      'aria-valuenow',
      '50',
    );
  });

  it('draws one bar, not two, when there is one file', async () => {
    const actor = userEvent.setup();

    draw();

    uploadMediaMock.mockImplementationOnce(() => new Promise(() => undefined));

    await actor.upload(screen.getByLabelText(/Choose files to upload/), [fileAt('Arrival.mkv')]);
    await actor.click(screen.getByRole('button', { name: 'Upload' }));

    expect(await screen.findByRole('progressbar', { name: 'Uploaded' })).toBeInTheDocument();
    expect(screen.getByText('Uploading', { selector: 'span.font-medium' })).toBeInTheDocument();
    expect(screen.queryByRole('progressbar', { name: 'Uploading' })).not.toBeInTheDocument();
  });

  it('says the library is being scanned, then that it has been', async () => {
    const actor = userEvent.setup();

    draw();

    await actor.upload(screen.getByLabelText(/Choose files to upload/), [fileAt('Arrival.mkv')]);
    await actor.click(screen.getByRole('button', { name: 'Upload' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      '1 file uploaded. The library is being scanned.',
    );

    act(() => {
      scans.reading(FILMS.id);
    });
    act(() => {
      scans.reading(null);
    });

    expect(screen.getByRole('status')).toHaveTextContent('1 file uploaded and scanned into Films.');
  });

  it('stops part of the way, cancelling the file being sent and sending no more', async () => {
    const actor = userEvent.setup();
    const { onUploaded } = draw();

    uploadMediaMock.mockImplementationOnce(
      (_library: string, _path: string, _file: File, { signal }: UploadOptions) =>
        new Promise((_done, fail) => {
          signal?.addEventListener('abort', () => {
            fail(new Error('stopped'));
          });
        }),
    );

    await actor.upload(screen.getByLabelText(/Choose files to upload/), [
      fileAt('Arrival.mkv'),
      fileAt('Dune.mkv'),
    ]);
    await actor.click(screen.getByRole('button', { name: 'Upload' }));
    await actor.click(await screen.findByRole('button', { name: 'Stop' }));

    expect(await screen.findByRole('button', { name: 'Close' })).toBeInTheDocument();
    expect(uploadMediaMock).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('stopped')).not.toBeInTheDocument();
    expect(screen.getAllByText('Waiting')).toHaveLength(2);
    expect(onUploaded).not.toHaveBeenCalled();
  });

  it('puts what it uploads into the folder it was opened on', async () => {
    const actor = userEvent.setup();

    render(
      <UploadMediaDialog
        library={FILMS}
        folder="Anime/Frieren/"
        onClose={vi.fn()}
        onUploaded={vi.fn()}
      />,
    );

    await actor.upload(screen.getByLabelText(/Choose files to upload/), [fileAt('S01E01.mkv')]);
    await actor.click(screen.getByRole('button', { name: 'Upload' }));

    await waitFor(() => {
      expect(uploadMediaMock).toHaveBeenCalledWith(
        FILMS.id,
        'Anime/Frieren/S01E01.mkv',
        expect.any(File),
        expect.anything(),
      );
    });
    expect(screen.getByText('In Films, at Anime/Frieren')).toBeInTheDocument();
  });

  it('lists what was left unfinished, and forgets one when asked', async () => {
    const actor = userEvent.setup();
    const unfinished = {
      key: 'k',
      libraryId: FILMS.id,
      path: 'Dune (2021).mkv',
      bytes: 4 * 1024 ** 3,
      uploadId: 'upload-1',
      pieceBytes: 50 * 1024 ** 2,
      startedAt: '2026-09-24T00:00:00.000Z',
    };

    rememberUnfinishedUpload(unfinished);
    draw();

    const section = screen.getByRole('region', { name: 'Unfinished uploads' });

    expect(within(section).getByText('Dune (2021).mkv')).toBeInTheDocument();
    expect(within(section).getByText(/Choose the same file again/)).toBeInTheDocument();

    await actor.click(within(section).getByRole('button', { name: 'Remove Dune (2021).mkv' }));

    expect(giveUpUploadMock).toHaveBeenCalledWith(unfinished);
  });

  it('says a failed file can carry on where it stopped, where it can', async () => {
    const actor = userEvent.setup();
    const file = fileAt('Arrival.mkv');

    uploadMediaMock.mockImplementationOnce(() => {
      rememberUnfinishedUpload({
        key: keyOfUpload(FILMS.id, 'Arrival.mkv', file),
        libraryId: FILMS.id,
        path: 'Arrival.mkv',
        bytes: file.size,
        uploadId: 'upload-2',
        pieceBytes: 5,
        startedAt: '2026-09-24T00:00:00.000Z',
      });

      return Promise.reject(new Error('The connection dropped.'));
    });
    draw();

    await actor.upload(screen.getByLabelText(/Choose files to upload/), [file]);
    await actor.click(screen.getByRole('button', { name: 'Upload' }));

    expect(
      await screen.findByText('The connection dropped. Select Upload to resume.'),
    ).toBeInTheDocument();
  });

  it('closes and forgets what was chosen', async () => {
    const actor = userEvent.setup();
    const { onClose } = draw();

    await actor.upload(screen.getByLabelText(/Choose files to upload/), [fileAt('Arrival.mkv')]);
    await actor.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(UploadMediaDialog.displayName).toBe('UploadMediaDialog');
  });
});
