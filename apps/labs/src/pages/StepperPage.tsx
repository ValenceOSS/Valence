import { MoveLeft } from '@keyline-icons/react';
import { useState } from 'react';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Stepper } from '@ValenceLabs/core/components/Stepper/Stepper';
import { StepperChecklist } from '@ValenceLabs/core/components/StepperChecklist/StepperChecklist';
import type { StepperStep } from '@ValenceLabs/core/components/Stepper/Stepper.types';

const STEPS: readonly StepperStep[] = [
  { value: 'welcome', label: 'Welcome', detail: 'Name your server' },
  { value: 'account', label: 'Your account', detail: 'The owner who runs it' },
  { value: 'libraries', label: 'Libraries', detail: 'Where your films and shows live' },
  { value: 'requests', label: 'Requests', detail: 'Let people ask for more' },
  { value: 'done', label: 'Ready', detail: 'Start watching' },
];

const useWalk = () => {
  const [at, setAt] = useState(1);
  const controls = (
    <div className="st-controls">
      <Button
        size="sm"
        variant="secondary"
        icon={MoveLeft}
        disabled={at === 0}
        onClick={() => setAt((n) => Math.max(0, n - 1))}
      >
        Back
      </Button>
      <Button
        size="sm"
        variant="primary"
        disabled={at === STEPS.length - 1}
        onClick={() => setAt((n) => Math.min(STEPS.length - 1, n + 1))}
      >
        Continue
      </Button>
    </div>
  );
  return { current: STEPS[at]?.value ?? 'welcome', controls };
};

const ListSection = () => {
  const { current, controls } = useWalk();
  return (
    <Section
      title="List"
      note="In the list shape every step shows in order: a number until it's done and a tick after, popping in with a little bounce, a line that fills down to the next step, and a wash that glides to the current one. Screen readers hear the current step and which are done."
    >
      <Demo title="Setting up a server" wide>
        <div className="st-wizard">
          <div className="st-rail">
            <Stepper label="Setup" shape="list" steps={STEPS} current={current} />
          </div>
          <div className="st-body">{controls}</div>
        </div>
      </Demo>
    </Section>
  );
};
ListSection.displayName = 'ListSection';

const BarSection = () => {
  const { current, controls } = useWalk();
  return (
    <Section
      title="Bar"
      note="The bar shape is for narrow places: which step of how many and its name, over a segment for each step that fills as you go, the current one in the primary colour. The default shape, fits, is a list when there's room for it and a bar when there isn't, going by the space Stepper is given rather than the window."
    >
      <Demo title="On a phone">
        <div className="st-phone">
          <Stepper label="Setup" shape="bar" steps={STEPS} current={current} />
          {controls}
        </div>
      </Demo>
      <Demo title="Fits its space" wide>
        <div className="st-fits">
          <div className="st-narrow">
            <Stepper label="Setup" steps={STEPS} current={current} />
          </div>
          <div className="st-wide">
            <Stepper label="Setup" steps={STEPS} current={current} />
          </div>
        </div>
      </Demo>
    </Section>
  );
};
BarSection.displayName = 'BarSection';

const ART = (from: string, to: string) => (
  <div
    style={{ width: '100%', height: '100%', background: `linear-gradient(135deg, ${from}, ${to})` }}
  />
);

const SETUP = [
  {
    value: 'library',
    label: 'Add a library',
    detail:
      'Point Valence at a folder of films or shows, and it fetches artwork and details for everything in it.',
    action: 'Add a library',
    picture: ART('var(--color-periwinkle)', 'var(--color-mint)'),
  },
  {
    value: 'people',
    label: 'Invite someone',
    detail: 'Send a link to someone in your household. They choose their own name and picture.',
    action: 'Copy an invite link',
    picture: ART('var(--color-peach)', 'var(--color-coral)'),
  },
  {
    value: 'away',
    label: 'Watch away from home',
    detail: 'Turn on remote access to watch from anywhere with the same account.',
    action: 'Turn on remote access',
    picture: ART('var(--color-mint)', 'var(--color-lemon)'),
  },
  {
    value: 'tv',
    label: 'Get the TV app',
    detail: 'Sign in on your television with a code, no typing with a remote.',
    action: 'Show me how',
    picture: ART('var(--color-lemon)', 'var(--color-peach)'),
  },
];

const ChecklistSection = () => {
  const [done, setDone] = useState<readonly string[]>(['library']);
  return (
    <Section
      title="Checklist"
      note="StepperChecklist is a shape for getting started: a card of steps with a ring and a count of how many are done. Point at a step, or focus it, and a preview slides along beside the list to it, saying what the step does with a picture and its action before you press. The preview is for the eye; the step itself is the button, and a screen reader hears its description with it. Done steps get a tick that pops in and are struck through."
    >
      <Demo title="Getting started" wide>
        <div style={{ minHeight: 300, width: '100%', maxWidth: 540 }}>
          <StepperChecklist
            label="Set up Valence"
            steps={SETUP}
            done={done}
            onStart={(value) =>
              setDone((d) => (d.includes(value) ? d.filter((v) => v !== value) : [...d, value]))
            }
          />
        </div>
      </Demo>
    </Section>
  );
};
ChecklistSection.displayName = 'ChecklistSection';

const StepperPage = () => (
  <>
    <ListSection />
    <BarSection />
    <ChecklistSection />
  </>
);
StepperPage.displayName = 'StepperPage';

export { StepperPage };
