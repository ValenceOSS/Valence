import { useEffect, useState } from 'react';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Spinner } from '@ValenceLabs/core/components/Spinner/Spinner';
import type { SpinnerStatus } from '@ValenceLabs/core/components/Spinner/Spinner.types';

const STATUSES: SpinnerStatus[] = ['pending', 'running', 'done', 'failed', 'cancelled'];

const useFilling = () => {
  const [amount, setAmount] = useState(0.05);
  useEffect(() => {
    const timer = setInterval(
      () => setAmount((now) => (now >= 1 ? 0.05 : Math.min(1, now + 0.08))),
      600,
    );
    return () => clearInterval(timer);
  }, []);
  return amount;
};

type Step = { status: SpinnerStatus; progress?: number | undefined; words: string };

const STORY: Step[] = [
  { status: 'pending', words: 'Queued' },
  { status: 'running', words: 'Starting' },
  { status: 'running', progress: 0.15, words: 'Copying 15%' },
  { status: 'running', progress: 0.45, words: 'Copying 45%' },
  { status: 'running', progress: 0.8, words: 'Copying 80%' },
  { status: 'running', progress: 1, words: 'Copying 100%' },
  { status: 'done', words: 'Copied' },
  { status: 'done', words: 'Copied' },
  { status: 'pending', words: 'Queued' },
  { status: 'running', words: 'Starting' },
  { status: 'running', progress: 0.3, words: 'Copying 30%' },
  { status: 'failed', words: 'Drive went away' },
  { status: 'failed', words: 'Drive went away' },
  { status: 'running', words: 'Retrying' },
  { status: 'cancelled', words: 'Cancelled' },
  { status: 'cancelled', words: 'Cancelled' },
];

const useStory = () => {
  const [at, setAt] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setAt((now) => (now + 1) % STORY.length), 1100);
    return () => clearInterval(timer);
  }, []);
  return STORY[at] ?? { status: 'pending', words: 'Queued' };
};

const SpinnerPage = () => {
  const story = useStory();
  const amount = useFilling();
  const [status, setStatus] = useState<SpinnerStatus>('pending');
  return (
    <Section
      title="Spinner"
      note="It shows that something is happening without saying how far along, and its label is required, because a spinner is invisible to anybody not looking and the label is the only thing saying what's being waited for. Given progress it fills round the ring instead and is read out as a progress bar. The ring has the statuses StatusRing had: pending is a slow dashed ring, and when work ends it closes into a full ring and draws a tick, a cross or a dash, so one spinner can settle in place rather than being swapped for an icon. It takes the colour of the text around it, and Badge and Toast now use it for their working state."
    >
      <Demo title="Sizes" wide>
        <div className="sp-row">
          <Spinner label="Loading" size="xs" />
          <Spinner label="Loading" size="sm" />
          <Spinner label="Loading" />
          <Spinner label="Loading" size="lg" />
        </div>
      </Demo>
      <Demo title="Statuses" wide>
        <div className="sp-row">
          {STATUSES.map((each) => (
            <span key={each} className="sp-cell">
              <Spinner label={each} status={each} size="lg" />
              <span>{each}</span>
            </span>
          ))}
          <span className="sp-cell">
            <Spinner label="Copying" progress={amount} size="lg" />
            <span>{Math.round(amount * 100)}%</span>
          </span>
        </div>
      </Demo>
      <Demo title="Tweening between states" wide>
        <div className="sp-row">
          {(['sm', 'md', 'lg'] as const).map((size) => (
            <Spinner
              key={size}
              label={story.words}
              status={story.status}
              progress={story.progress}
              size={size}
            />
          ))}
          <span className="sp-story">{story.words}</span>
        </div>
      </Demo>
      <Demo title="Settling in place" wide>
        <div className="sp-row">
          <Spinner label="Scanning the library" status={status} size="lg" />
          <Button size="sm" variant="secondary" onClick={() => setStatus('running')}>
            Start
          </Button>
          <Button size="sm" variant="success" onClick={() => setStatus('done')}>
            Finish
          </Button>
          <Button size="sm" variant="error" onClick={() => setStatus('failed')}>
            Fail
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setStatus('cancelled')}>
            Cancel
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setStatus('pending')}>
            Reset
          </Button>
        </div>
      </Demo>
      <Demo title="Holding an area while it loads" wide>
        <div className="sp-area">
          <Spinner label="Loading recently added" center="area" />
        </div>
      </Demo>
    </Section>
  );
};
SpinnerPage.displayName = 'SpinnerPage';

export { SpinnerPage };
