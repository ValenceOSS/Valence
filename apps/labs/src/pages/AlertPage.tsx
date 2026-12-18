import { HardDrive } from '@keyline-icons/react/fill';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { Alert } from '@ValenceLabs/core/components/Alert/Alert';

const AlertPage = () => (
  <Section
    title="Alert"
    note="It says one thing someone has to know before they act, in the place they'd act: media mounted read-only, not enough room to start, a choice that costs more than it saves. It isn't for things that just happened; that's a Toast. The tone sets how much attention it draws, and warnings and errors are announced to screen readers as they appear, while quiet, info and success are context and aren't. Each tone has its own mark, which an icon can replace. An action sits at the end, drawn as a Button in the alert's own tone, so an error's button is an error button."
  >
    <Demo title="Tones" wide>
      <div className="al-stack">
        <Alert title="Subtitles are matched by file name">
          Name them like the film, for example Arrival (2016).en.srt.
        </Alert>
        <Alert tone="info" title="Scanning runs every night at 3:00">
          Change the time in Libraries.
        </Alert>
        <Alert tone="success" title="Hardware acceleration is working">
          Transcoding uses the GPU on Home.
        </Alert>
        <Alert tone="warning" title="This folder is read-only">
          Valence can play from it but can’t save artwork or subtitles next to the files.
        </Alert>
        <Alert tone="error" title="Not enough room to download">
          Dune: Part Two needs 18.4 GB and this device has 6.1 GB free.
        </Alert>
      </div>
    </Demo>
    <Demo title="With an action, and a title alone" wide>
      <div className="al-stack">
        <Alert
          tone="warning"
          title="Transcoding is slow"
          action={{ label: 'Turn on acceleration', onPress: () => undefined }}
        >
          Hardware acceleration is off, so 4K files may stutter.
        </Alert>
        <Alert
          tone="error"
          icon={HardDrive}
          title="The Films drive isn’t connected"
          action={{ label: 'Try again', onPress: () => undefined }}
        />
        <Alert
          tone="info"
          title="A newer version of Valence is ready"
          action={{ label: 'Restart', onPress: () => undefined }}
        />
        <Alert
          title="Changes apply on the next play"
          action={{ label: 'Play again', onPress: () => undefined }}
        />
      </div>
    </Demo>
  </Section>
);
AlertPage.displayName = 'AlertPage';

export { AlertPage };
