import { MoveLeft } from '@keyline-icons/react';
import { useState } from 'react';
import { Demo, Section } from '../lab/Demo';
import { Button } from '../ui/Button/Button';
import { Stepper } from '../ui/Stepper/Stepper';
import type { StepperStep } from '../ui/Stepper/Stepper.types';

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
      <Button size="sm" variant="secondary" icon={MoveLeft} disabled={at === 0} onClick={() => setAt((n) => Math.max(0, n - 1))}>Back</Button>
      <Button size="sm" variant="primary" disabled={at === STEPS.length - 1} onClick={() => setAt((n) => Math.min(STEPS.length - 1, n + 1))}>Continue</Button>
    </div>
  );
  return { current: STEPS[at]?.value ?? 'welcome', controls };
};

const ListSection = () => {
  const { current, controls } = useWalk();
  return (
    <Section title="List" note="Stepper replaces Stepper, the setup wizard's guide. In the list shape every step shows in order: a number until it's done and a tick after, popping in with a little bounce, a line that fills down to the next step, and a wash that glides to the current one. Screen readers hear the current step and which are done.">
      <Demo title="Setting up a server" wide>
        <div className="st-wizard">
          <div className="st-rail"><Stepper label="Setup" shape="list" steps={STEPS} current={current} /></div>
          <div className="st-body">{controls}</div>
        </div>
      </Demo>
    </Section>
  );
};

const BarSection = () => {
  const { current, controls } = useWalk();
  return (
    <Section title="Bar" note="The bar shape is for narrow places: which step of how many and its name, over a segment for each step that fills as you go, the current one in the primary colour. The default shape, fits, is a list when there's room for it and a bar when there isn't, going by the space Stepper is given rather than the window.">
      <Demo title="On a phone"><div className="st-phone"><Stepper label="Setup" shape="bar" steps={STEPS} current={current} />{controls}</div></Demo>
      <Demo title="Fits its space" wide>
        <div className="st-fits">
          <div className="st-narrow"><Stepper label="Setup" steps={STEPS} current={current} /></div>
          <div className="st-wide"><Stepper label="Setup" steps={STEPS} current={current} /></div>
        </div>
      </Demo>
    </Section>
  );
};

const StepperPage = () => (
  <>
    <ListSection />
    <BarSection />
  </>
);
StepperPage.displayName = 'StepperPage';

export { StepperPage };
