import type { TitleValue } from '@ValenceContracts/schemas/TitleEdit';
import { t } from '@ValenceI18n/t';
import { translateMessage } from '@ValenceI18n/translateMessage';
import { toListMessage } from '@ValenceI18n/toListMessage';
import { toMessage } from '@ValenceI18n/toMessage';

const NAMED_AT_MOST = 6;

/**
 * Writes a field's value out in a line, the way the title page quotes what the catalogue says.
 *
 * @param value - The value.
 * @returns The value in words.
 */
const describeTitleValue = (value: TitleValue): string => {
  if (value === null || value === '' || (Array.isArray(value) && value.length === 0)) {
    return t('screens.adminArea.sourcedField.nothing');
  }

  if (typeof value === 'string') {
    return value;
  }

  if (typeof value === 'number') {
    return value.toString();
  }

  if (Array.isArray(value)) {
    const names = value.map((one) => (typeof one === 'string' ? one : one.name));
    const [first = '', ...rest] = names.slice(0, NAMED_AT_MOST);

    return names.length > NAMED_AT_MOST
      ? translateMessage(
          toListMessage([
            first,
            ...rest,
            toMessage('common.count.others', { count: names.length - NAMED_AT_MOST }),
          ]),
        )
      : names.join(', ');
  }

  return Object.entries(value)
    .map(([country, rating]) => `${country} ${rating}`)
    .join(', ');
};

export { describeTitleValue };
