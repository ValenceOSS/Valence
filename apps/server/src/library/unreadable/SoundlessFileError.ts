import type { Message } from '@ValenceI18n/MessageSchema';

class SoundlessFileError extends Error {
  constructor(readonly reason: Message) {
    super(reason.message);
    this.name = 'SoundlessFileError';
  }
}

export { SoundlessFileError };
