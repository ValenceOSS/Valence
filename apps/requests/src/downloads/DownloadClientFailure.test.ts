import { verbatimMessage } from '@ValenceI18n/verbatimMessage';
import { describe, expect, it } from 'vitest';
import { DownloadClientFailure } from './DownloadClientFailure';

describe('DownloadClientFailure', () => {
  it('carries the reason as its message', () => {
    const failure = new DownloadClientFailure(verbatimMessage('qBittorrent refused the password'));

    expect(failure.message).toBe('qBittorrent refused the password');
    expect(failure.name).toBe('DownloadClientFailure');
    expect(failure).toBeInstanceOf(Error);
  });

  it('carries what kind of problem it is, where it is one there is help for', () => {
    expect(
      new DownloadClientFailure(
        verbatimMessage('qBittorrent rejected the username or password'),
        'DownloadClientLoginRefused',
      ).problemCode,
    ).toBe('DownloadClientLoginRefused');
    expect(new DownloadClientFailure(verbatimMessage('Something else')).problemCode).toBeNull();
  });

  it('says whether the release was at fault rather than the client, which by default it was not', () => {
    expect(
      new DownloadClientFailure(verbatimMessage('Nobody has it'), null, true).isTheRelease,
    ).toBe(true);
    expect(new DownloadClientFailure(verbatimMessage('Something else')).isTheRelease).toBe(false);
  });
});
