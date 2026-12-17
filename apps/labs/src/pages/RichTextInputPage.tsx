import { CodeBlock } from '@ValenceLabs/core/components/CodeBlock/CodeBlock';
import { useState } from 'react';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { RichTextInput } from '@ValenceLabs/core/components/RichTextInput/RichTextInput';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';

const START =
  '**Maintenance tonight** from 10pm.\n> Downloads pause while it runs.\n- Watch history is kept\n- Visit https://valence.example/status for updates';

const RichTextInputPage = () => {
  const [message, setMessage] = useState(START);
  return (
    <>
      <Section
        title="A formatted message"
        note="It's Input's box with a toolbar along the top, and the message shows as it will look while you write it. It still reads and writes the same marks every Valence app reads (**bold**, ||spoiler||, > quote, - list), and typing those marks or the usual shortcuts works too. The toolbar is one stop for Tab; arrow keys move along it. The box grows a line at a time up to maxLines, then scrolls."
      >
        <Demo title="Announcement" wide>
          <div className="in-stack rt-wide">
            <Field label="Announcement" description="Shown at the top of everyone's home screen.">
              <RichTextInput
                value={message}
                onValueChange={setMessage}
                limit={280}
                placeholder="Write an announcement"
                aria-label="Announcement"
              />
            </Field>
            <CodeBlock language="text" wrap numbers={false} label="As sent" code={message} />
          </div>
        </Demo>
      </Section>
      <Section
        title="The limit"
        note="The count shows how much is written; in the last tenth it says how many characters are left and turns amber, then red at the limit, where typing stops."
      >
        <Demo title="Near the limit" wide>
          <div className="in-stack rt-wide">
            <Field label="Status">
              <RichTextInput
                defaultValue="Rewatching the whole series before the finale, no spoilers"
                limit={64}
                lines={2}
                aria-label="Status"
              />
            </Field>
          </div>
        </Demo>
      </Section>
      <Section
        title="States"
        note="Read-only drops the toolbar and shows the message as it will look; disabled washes out."
      >
        <Demo title="Read-only and disabled" wide>
          <div className="in-stack rt-wide">
            <Field label="Read-only">
              <RichTextInput
                readOnly
                defaultValue={'||The butler did it.||  *Probably.*'}
                limit={100}
                lines={1}
                aria-label="Read-only"
              />
            </Field>
            <Field label="Disabled" disabled>
              <RichTextInput
                disabled
                defaultValue="Comments are closed."
                limit={100}
                lines={1}
                aria-label="Disabled"
              />
            </Field>
          </div>
        </Demo>
      </Section>
    </>
  );
};
RichTextInputPage.displayName = 'RichTextInputPage';

export { RichTextInputPage };
