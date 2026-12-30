import type { BadgeTone } from '@ValenceLabs/core/components/Badge/Badge.types';
import type { LogLevel } from '@ValenceContracts/schemas/Log';
import { t } from '@ValenceI18n/t';

/**
 * How a level looks wherever it is drawn — its words, the tone of a badge for it and the colour of a
 * bar for it — so the graph, the tags and the filters all agree on which colour is an error.
 *
 * @param level - How serious a record is.
 * @returns Its label, badge tone and colour.
 */
const describeLogLevel = (level: LogLevel): { label: string; tone: BadgeTone; colour: string } => {
  switch (level) {
    case 'debug':
      return {
        label: t('screens.admin.describeLogLevel.debug'),
        tone: 'quiet',
        colour: 'var(--color-muted)',
      };
    case 'info':
      return {
        label: t('screens.admin.describeLogLevel.info'),
        tone: 'accent',
        colour: 'var(--color-accent)',
      };
    case 'warn':
      return { label: t('common.warnings'), tone: 'warning', colour: 'var(--color-highlight)' };
    case 'error':
      return {
        label: t('screens.admin.describeLogLevel.errors'),
        tone: 'error',
        colour: 'var(--color-error)',
      };
  }
};

export { describeLogLevel };
