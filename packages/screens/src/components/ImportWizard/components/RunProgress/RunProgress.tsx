import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Progress } from '@ValenceLabs/core/components/Progress/Progress';
import { t } from '@ValenceI18n/t';
import { translateMessage } from '@ValenceI18n/translateMessage';
import type { RunProgressProps } from '@ValenceScreens/components/ImportWizard/components/RunProgress/RunProgress.types';

/**
 * How far an import's dry run or the import itself has got: the phase it is in, a bar for how much
 * of that phase is done, and a way to stop it.
 *
 * @param run - The import.
 * @param onCancel - Told when somebody stops it.
 */
const RunProgress = ({ run, onCancel }: RunProgressProps) => {
  const progress = run.progress;
  const phase =
    progress === null ? t('screens.mediaDetailDialog.preparing') : translateMessage(progress.phase);
  const fraction =
    progress === null || progress.total === 0
      ? null
      : Math.min(progress.processed / progress.total, 1);

  return (
    <div className="flex flex-col gap-4">
      <Progress
        label={phase}
        showLabel
        value={fraction === null ? null : Math.round(fraction * 100)}
        max={100}
        detail={
          progress === null || progress.total === 0
            ? null
            : t('screens.importWizard.runProgress.processedOfTotal', {
                processed: progress.processed.toString(),
                total: progress.total.toString(),
              })
        }
      />

      <div>
        <Button variant="secondary" morph={false} onClick={onCancel}>
          {t('common.stop')}
        </Button>
      </div>
    </div>
  );
};

RunProgress.displayName = 'RunProgress';

export { RunProgress };
