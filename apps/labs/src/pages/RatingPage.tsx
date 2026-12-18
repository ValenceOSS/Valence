import { useState } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Form } from '@ValenceLabs/core/components/Form/Form';
import { FormActions } from '@ValenceLabs/core/components/Form/components/FormActions/FormActions';
import { Rating } from '@ValenceLabs/core/components/Rating/Rating';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Row } from '@ValenceLabsSite/lab/Row';
import { Section } from '@ValenceLabsSite/lab/Section';

const RatingPage = () => {
  const [mine, setMine] = useState<number | null>(4);
  const [sent, setSent] = useState<string | null>(null);
  return (
    <>
      <Section
        title="Giving a rating"
        note="Rating is Base UI's RadioGroup drawn as stars, so it's one Tab stop, arrow keys move the choice, and screen readers say “4 stars, 4 of 5”. Pointing previews the stars up to the pointer, lifting them in a quick ripple; choosing pops them in as a wave. Pressing the star already given takes the rating back (clearable, on by default)."
      >
        <Demo title="Your rating">
          <Field
            label="Your rating"
            description={mine === null ? 'Not rated yet.' : `You gave it ${mine} of 5.`}
          >
            <Rating value={mine} onValueChange={setMine} aria-label="Your rating" />
          </Field>
        </Demo>
        <Demo title="Sizes">
          <div className="in-stack">
            {(['sm', 'md', 'lg'] as const).map((s) => (
              <Rating key={s} size={s} defaultValue={3} aria-label={`Rating, size ${s}`} />
            ))}
          </div>
        </Demo>
      </Section>
      <Section
        title="Showing a rating"
        note="readOnly fills each star by how much of it was given, so a household average of 4.2 is four stars and a fifth a fifth filled, never rounded to something nobody gave it. It's read as one image: “Household: 4.2 out of 5”."
      >
        <Demo title="Averages" wide>
          <div className="in-stack">
            {[4.2, 3.5, 2.75, 0.3].map((v) => (
              <Row key={v}>
                <Rating readOnly value={v} aria-label="Household" />
                <span className="muted">{v}</span>
              </Row>
            ))}
          </div>
        </Demo>
      </Section>
      <Section
        title="States and forms"
        note="Disabled washes the stars out. With a name it's sent in forms as the number, and required asks for one before submitting."
      >
        <Demo title="Disabled">
          <Rating disabled defaultValue={2} aria-label="Disabled rating" />
        </Demo>
        <Demo title="Required">
          <Form onFormSubmit={(v) => setSent(String(v.stars))}>
            <Field
              name="stars"
              label="Rate this episode"
              messages={{ valueMissing: 'Choose how many stars.' }}
            >
              <Rating name="stars" required aria-label="Rate this episode" />
            </Field>
            <FormActions>
              <Button type="submit">Send</Button>
            </FormActions>
            {sent === null ? null : <p className="muted">Sent {sent}.</p>}
          </Form>
        </Demo>
      </Section>
    </>
  );
};
RatingPage.displayName = 'RatingPage';

export { RatingPage };
