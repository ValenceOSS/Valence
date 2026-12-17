import { useState } from 'react';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { TextArea } from '@ValenceLabs/core/components/TextArea/TextArea';

const Review = () => {
  const [review, setReview] = useState(
    'Patient, strange and moving. The score does half the work.',
  );
  return (
    <Field label="Your review" description="Shown on the title page to everyone on this server.">
      <TextArea
        grow
        limit={140}
        value={review}
        onChange={(event) => setReview(event.target.value)}
      />
    </Field>
  );
};
Review.displayName = 'Review';

const TextAreaPage = () => (
  <Section
    title="TextArea"
    note="It's the same box as Input for longer text, in the same sizes. It can stand at a fixed number of rows, or start a line high and grow as you write, up to a most you set (12 lines unless you say otherwise), and scroll after that. Give it a limit and a count sits in its corner, turning amber near the limit and red past it, when the box reads as invalid. The count is spoken only once it's near. Code turns off spell checking and sets the text in the code face."
  >
    <Demo title="Fixed rows">
      <div style={{ width: 380 }}>
        <Field label="Overview">
          <TextArea
            rows={4}
            defaultValue="A linguist works with the military to communicate with alien lifeforms after twelve mysterious spacecraft appear around the world."
          />
        </Field>
      </div>
    </Demo>
    <Demo title="Grows with what's written">
      <div style={{ width: 380 }}>
        <Field label="Note" description="Starts a line high and grows to six lines.">
          <TextArea grow most={6} placeholder="Write a note…" />
        </Field>
      </div>
    </Demo>
    <Demo title="With a limit">
      <div style={{ width: 380 }}>
        <Review />
      </div>
    </Demo>
    <Demo title="Code">
      <div style={{ width: 380 }}>
        <Field label="Rename pattern">
          <TextArea
            code
            rows={3}
            defaultValue={'{title} ({year})/{title} - S{season:00}E{episode:00}'}
          />
        </Field>
      </div>
    </Demo>
  </Section>
);
TextAreaPage.displayName = 'TextAreaPage';

export { TextAreaPage };
