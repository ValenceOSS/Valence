import { X } from '@keyline-icons/react';
import { useEffect, useState } from 'react';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Progress } from '@ValenceLabs/core/components/Progress/Progress';

const useTicking = () => {
  const [value, setValue] = useState(8);
  useEffect(() => {
    const timer = setInterval(
      () => setValue((now) => (now >= 100 ? 8 : Math.min(100, now + 7))),
      700,
    );
    return () => clearInterval(timer);
  }, []);
  return value;
};

const ProgressPage = () => {
  const ticking = useTicking();
  return (
    <Section
      title="Progress"
      note="It shows how far through long-running work something is. A null value means the work has started but hasn't said how much there is, drawn as a short length sliding along the track rather than an empty bar, which would read as nothing happening; with less motion asked for it rests and gently pulses. Tones match the status colours, so a failed copy can turn red where it stopped. Shape can draw the done part as a flowing wave, with a thin line for what's left ending in a dot; both hold still when less motion is asked for. It's 80px on its own, or fills its space when it has a visible label or a detail line beneath."
    >
      <Demo title="Tones" wide>
        <div className="pr-stack">
          <Progress label="Primary" value={64} full />
          <Progress label="Quiet" value={64} tone="quiet" full />
          <Progress label="Success" value={100} tone="success" full />
          <Progress label="Warning" value={64} tone="warning" full />
          <Progress label="Error" value={38} tone="error" full />
          <Progress label="Info" value={64} tone="info" full />
          <Progress label="Pending" value={20} tone="pending" full />
        </div>
      </Demo>
      <Demo title="Running, and not yet known" wide>
        <div className="pr-stack">
          <Progress
            label="Copying Dune: Part Two"
            value={ticking}
            showLabel
            showValue
            detail="Chapter 3 of 9"
          />
          <Progress
            label="Looking for new titles"
            value={null}
            showLabel
            detail="Reading /media/films"
          />
          <div className="pr-row">
            <Progress label="Small" value={ticking} />
            <Progress label="Small thin" value={ticking} thin />
            <Progress label="Small, unknown" value={null} />
          </div>
        </div>
      </Demo>
      <Demo title="Wave" wide>
        <div className="pr-stack">
          <Progress
            shape="wave"
            label="Blue eyes, Illusion Hills"
            value={ticking}
            showLabel
            detail="Illusion Hills"
          />
          <Progress shape="wave" label="Wave, error" value={46} tone="error" full />
          <Progress shape="wave" label="Wave, success" value={72} tone="success" thin full />
          <Progress shape="wave" label="Wave, not yet known" value={null} tone="info" full />
        </div>
      </Demo>
      <Demo title="In context" wide>
        <ul className="pr-list">
          <li>
            <div className="pr-words">
              <span>Dune: Part Two</span>
              <Progress label="Downloading Dune: Part Two" value={ticking} thin full tone="info" />
            </div>
            <Badge tone="working" shine soft>
              Downloading
            </Badge>
            <Button variant="ghost" size="sm" icon={X} label="Cancel" />
          </li>
          <li>
            <div className="pr-words">
              <span>Arrival</span>
              <Progress label="Waiting to transcode Arrival" value={0} thin full tone="pending" />
            </div>
            <Badge tone="pending" soft>
              Waiting
            </Badge>
            <Button variant="ghost" size="sm" icon={X} label="Cancel" />
          </li>
          <li>
            <div className="pr-words">
              <span>The Prestige</span>
              <Progress label="Copying The Prestige" value={42} thin full tone="error" />
            </div>
            <Badge tone="error" soft>
              Stopped at 42%
            </Badge>
            <Button variant="secondary" size="sm">
              Retry
            </Button>
          </li>
        </ul>
      </Demo>
    </Section>
  );
};
ProgressPage.displayName = 'ProgressPage';

export { ProgressPage };
