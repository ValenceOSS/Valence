import { describe, expect, it } from 'vitest';
import { TranscoderError } from '@ValenceServer/transcoder/TranscoderClient';
import { reasonOfProbeFailure } from './reasonOfProbeFailure';

describe('reasonOfProbeFailure', () => {
  it('says plainly that a file the media service could not probe could not be read', () => {
    expect(
      reasonOfProbeFailure(new TranscoderError('The media service rejected /probe.', 400)),
    ).toMatchObject({ code: 'server.library.reasonOfProbeFailure.thisFileCouldNotBeRead' });
  });

  it('keeps what went wrong where the media service refused for another reason', () => {
    expect(
      reasonOfProbeFailure(new TranscoderError('The media service rejected /probe.', 403)),
    ).toMatchObject({ code: null, message: 'The media service rejected /probe.' });
  });

  it('keeps what went wrong where the media service could not be reached', () => {
    expect(reasonOfProbeFailure(new Error('connect ENOENT'))).toMatchObject({
      code: null,
      message: 'connect ENOENT',
    });
  });
});
