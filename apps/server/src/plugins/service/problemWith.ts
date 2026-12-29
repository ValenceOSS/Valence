import type { Message } from '@ValenceI18n/MessageSchema';
import { toMessage } from '@ValenceI18n/toMessage';
import type { PluginManifest } from '@ValenceSDK/manifest/PluginManifestSchema';

const MOST_CHARACTERS = 4000;

/**
 * What is wrong with a value for one of a plugin's settings, if anything: a toggle takes true or
 * false, a number a finite number within its limits, a choice one of its options, an address an
 * http or https address with no credentials, query or fragment, and anything else words of a
 * sensible length.
 *
 * @param setting - The setting, as the manifest declares it.
 * @param value - The value.
 * @returns A sentence saying what is wrong, or null where nothing is.
 */
const problemWith = (
  setting: PluginManifest['settings'][number],
  value: string | boolean | number,
): Message | null => {
  const wrongKind = toMessage('server.service.changeSettings.labelIsTheWrongKindOf', {
    label: setting.label,
  });

  switch (setting.kind) {
    case 'toggle':
      return typeof value === 'boolean' ? null : wrongKind;
    case 'number':
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        return wrongKind;
      }

      return (setting.min !== undefined && value < setting.min) ||
        (setting.max !== undefined && value > setting.max)
        ? toMessage('server.service.problemWith.labelIsOutsideItsLimits', { label: setting.label })
        : null;
    case 'select':
      if (typeof value !== 'string') {
        return wrongKind;
      }

      return (setting.options ?? []).some((option) => option.value === value)
        ? null
        : toMessage('server.service.problemWith.labelIsNotOneOfItsChoices', {
            label: setting.label,
          });
    case 'address': {
      if (typeof value !== 'string') {
        return wrongKind;
      }

      if (value === '') {
        return null;
      }

      const address = URL.parse(value);

      return address !== null &&
        (address.protocol === 'http:' || address.protocol === 'https:') &&
        address.username === '' &&
        address.password === '' &&
        address.search === '' &&
        address.hash === ''
        ? null
        : toMessage('server.service.problemWith.labelIsNotAnAddress', { label: setting.label });
    }
    case 'text':
    case 'secret':
      if (typeof value !== 'string') {
        return wrongKind;
      }

      return value.length > MOST_CHARACTERS
        ? toMessage('server.service.changeSettings.labelIsTooLong', { label: setting.label })
        : null;
  }
};

export { problemWith };
