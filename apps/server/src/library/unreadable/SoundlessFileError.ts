import type { Said } from '@ValenceI18n/SaidSchema';

class SoundlessFileError extends Error {
  constructor(readonly reason: Said) {
    super(reason.message);
    this.name = 'SoundlessFileError';
  }
}

export { SoundlessFileError };
