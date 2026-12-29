import type { TemplateProblem } from '@ValenceContracts/functions/renderWebhookTemplate';
import { t } from '@ValenceI18n/t';

/**
 * Says what is wrong with a Custom template, where the line and column are known.
 *
 * @param problem - What is wrong.
 * @returns What to show under the template.
 */
const describeTemplateProblem = (problem: TemplateProblem): string =>
  problem.kind === 'formNotAnObject'
    ? t('screens.adminArea.customMessageCard.aFormBodyHasToBe')
    : problem.line === null || problem.column === null
      ? t('screens.adminArea.customMessageCard.thisIsntValidJSON')
      : t('screens.adminArea.customMessageCard.thisIsntValidJsonLineColumn', {
          line: problem.line,
          column: problem.column,
        });

export { describeTemplateProblem };
