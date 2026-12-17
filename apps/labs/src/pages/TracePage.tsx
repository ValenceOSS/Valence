import { CodeBlock } from '@ValenceLabs/core/components/CodeBlock/CodeBlock';
import { Globe, Lightbulb } from '@keyline-icons/react';
import { useEffect, useState } from 'react';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Trace } from '@ValenceLabs/core/components/Trace/Trace';
import type { TraceStep } from '@ValenceLabs/core/components/Trace/Trace.types';
import '@ValenceLabsSite/styles/trace-demo.css';

const RUN: readonly TraceStep[] = [
  { id: 'think', label: 'Thought for 4s', status: 'done', icon: Lightbulb },
  {
    id: 'file',
    label: 'Read the file’s details',
    status: 'done',
    detail: (
      <CodeBlock
        language="text"
        numbers={false}
        code={'Arrival (2016).mkv\nVideo  HEVC Main 10, 3840×2160, HDR10\nAudio  TrueHD 7.1 Atmos'}
      />
    ),
  },
  {
    id: 'tv',
    label: 'Checked what the Bedroom TV can play',
    status: 'done',
    detail: (
      <CodeBlock
        language="text"
        numbers={false}
        code={'Video  H.264, HEVC Main\nAudio  AAC, AC-3, E-AC-3'}
      />
    ),
  },
  {
    id: 'convert',
    label: 'Failed to start converting the audio',
    status: 'failed',
    detail: (
      <CodeBlock
        language="text"
        numbers={false}
        marked={[2]}
        code={'No encoder for TrueHD on this server.\nffmpeg exited with code 1.'}
      />
    ),
  },
  { id: 'sources', label: 'Used 2 sources', status: 'done', icon: Globe },
];

/** A trace that plays through as it would live, each step running then settling, with a way to play it again. */
const Agent = () => {
  const [round, setRound] = useState(0);
  const [shown, setShown] = useState(0);
  const [settled, setSettled] = useState(0);
  useEffect(() => {
    setShown(0);
    setSettled(0);
    const timers = RUN.flatMap((_, at) => [
      window.setTimeout(() => setShown(at + 1), at * 900),
      window.setTimeout(() => setSettled(at + 1), at * 900 + 700),
    ]);
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [round]);
  const steps = RUN.slice(0, shown).map((step, at) =>
    at < settled
      ? step
      : { ...step, status: 'running' as const, icon: undefined, detail: undefined },
  );
  const finished = settled === RUN.length;
  return (
    <div className="tc-chat">
      <p className="tc-question">Why won't Arrival play on the Bedroom TV?</p>
      <Trace label="What Valence checked" steps={steps} />
      {finished ? (
        <>
          <p className="tc-answer">
            Arrival's audio is Dolby TrueHD, which the Bedroom TV can't play, and this server can't
            convert TrueHD as it streams. Add an AC-3 audio track to the file, or play it on a
            device with a receiver that takes TrueHD.
          </p>
          <Button variant="secondary" size="sm" shape="pill" onClick={() => setRound((r) => r + 1)}>
            Replay
          </Button>
        </>
      ) : null}
    </div>
  );
};
Agent.displayName = 'Agent';

const TracePage = () => (
  <Section
    title="Trace"
    note="It shows what was done to reach something, a step to a line, such as Valence working out why a film won't play. Each step is marked at its head by how it went: a spinner while it runs, with its words shimmering, a tick when it's done, a warning in the error colour when it failed, or an icon of its own, such as a globe for sources. A step with something to show folds it beneath, behind a chevron, on a hairline that ties it to the step. Steps rise in one after another as they arrive. Joined, the steps hang on a line that turns green as they're done, like a request making its way into the library."
  >
    <Demo title="Working out a problem" wide>
      <Agent />
    </Demo>
    <Demo title="Joined, a request on its way">
      <div style={{ width: 300 }}>
        <Trace
          look="joined"
          label="Where your request for Dune: Part Two is"
          steps={[
            { id: 'released', label: 'Released', status: 'done' },
            { id: 'find', label: 'Find a release', status: 'done' },
            { id: 'import', label: 'Import it into the library', status: 'running' },
            { id: 'ready', label: 'Ready to watch', status: 'waiting' },
          ]}
        />
      </div>
    </Demo>
  </Section>
);
TracePage.displayName = 'TracePage';

export { TracePage };
