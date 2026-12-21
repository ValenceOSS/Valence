import { say } from '@ValenceI18n/say';
import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import type { SetupStep } from '@ValenceLabs/screens/admin/SetupStep.types';
import { STEPS } from '@ValenceLabs/screens/admin/STEPS';
import './admin.css';

const SetupCard = ({ done }: { done: readonly SetupStep[] }) => {
  const next = STEPS.find((step) => !done.includes(step.id))?.id;
  return (
    <Card
      title={say('screens.setupWizard.setUpValence')}
      actions={
        <Button variant="ghost" size="xs">
          {say('common.hide')}
        </Button>
      }
      padding="sm"
    >
      <p className="sa-intro">
        {say('screens.adminArea.adminSetupGuide.threeStepsAndYourMediaIs')}
      </p>
      <ol className="sa-steps">
        {STEPS.map((step, at) => {
          const isDone = done.includes(step.id);
          const isNext = step.id === next;
          return (
            <li
              key={step.id}
              className="sa-step"
              data-done={isDone || undefined}
              data-next={isNext || undefined}
            >
              {isDone ? (
                <Badge tone="success" label={say('common.done')} size="md" />
              ) : (
                <span className="sa-num" aria-hidden="true">
                  {at + 1}
                </span>
              )}
              <div className="sa-step-words">
                <p className="sa-step-title">
                  {say(step.title)}
                  {isNext ? (
                    <Badge tone="accent" icon={null}>
                      {say('screens.adminArea.adminSetupGuide.startHere')}
                    </Badge>
                  ) : null}
                </p>
                {isDone ? null : <p className="sa-step-detail">{say(step.detail)}</p>}
              </div>
              {isNext ? (
                <div className="sa-step-actions">
                  <Button variant="primary" size="sm">
                    {say('common.getAFreeKey')}
                  </Button>
                  <Button variant="ghost" size="sm">
                    {say('screens.adminArea.adminSetupGuide.enterItInSettings')}
                  </Button>
                </div>
              ) : isDone ? null : (
                <Button variant="secondary" size="sm" disabled>
                  {say('screens.adminArea.adminSetupGuide.scanAll')}
                </Button>
              )}
            </li>
          );
        })}
      </ol>
    </Card>
  );
};
SetupCard.displayName = 'SetupCard';

export { SetupCard };
