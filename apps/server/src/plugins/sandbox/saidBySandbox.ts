import type { SandboxWords } from '@ValenceServer/plugins/sandbox/SandboxProtocol';
import type { Message } from '@ValenceI18n/MessageSchema';
import { toMessage } from '@ValenceI18n/toMessage';
import { verbatimMessage } from '@ValenceI18n/verbatimMessage';

/**
 * Puts what a plugin's process reported into words: the plugin's own where it threw them, and
 * Valence's where the plugin gave none or never got as far as saying anything.
 *
 * @param words - What the process reported.
 */
const saidBySandbox = (words: SandboxWords): Message => {
  switch (words.kind) {
    case 'thrown':
      return verbatimMessage(words.text);
    case 'failed':
      return toMessage('server.sandbox.thePluginFailed');
    case 'neverDefined':
      return toMessage('server.sandbox.neverCalledDefinePlugin');
    case 'notLoaded':
      return toMessage('server.sandbox.notLoaded');
  }
};

export { saidBySandbox };
