import { useState } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Form } from '@ValenceLabs/core/components/Form/Form';
import { FormActions } from '@ValenceLabs/core/components/Form/components/FormActions/FormActions';
import { OtpInput } from '@ValenceLabs/core/components/OtpInput/OtpInput';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';

const SignInCode = () => {
  const [code, setCode] = useState('');
  const [state, setState] = useState<'idle' | 'checking' | 'wrong' | 'right'>('idle');
  return (
    <Field
      label="Sign-in code"
      description="We sent a 6-digit code to your phone. Try 123456."
      error={
        state === 'wrong' ? "That code isn't right. Check the message and try again." : undefined
      }
    >
      <OtpInput
        groupSize={3}
        value={code}
        onValueChange={(v) => {
          setCode(v);
          if (state !== 'checking') setState('idle');
        }}
        onComplete={(v) => {
          setState('checking');
          window.setTimeout(() => setState(v === '123456' ? 'right' : 'wrong'), 700);
        }}
      />
      <p className="muted otp-status">
        {state === 'checking' ? 'Checking…' : state === 'right' ? 'Signed in.' : ' '}
      </p>
    </Field>
  );
};
SignInCode.displayName = 'SignInCode';

const OtpInputPage = () => {
  const [pin, setPin] = useState('');
  const [sent, setSent] = useState<string | null>(null);
  return (
    <>
      <Section
        title="One-time codes"
        note="OtpInput draws one box per character, in Input's box, and lights the box the next character goes in. Underneath is a single real input, so pasting a whole code, the code your phone offers from a message, a password manager and the number pad all work as usual. onComplete fires as soon as the last box fills, so there's no button to press."
      >
        <Demo title="Six digits, in two groups" wide>
          <SignInCode />
        </Demo>
        <Demo title="Letters and digits">
          <Field label="TV pairing code" description="Shown on your TV. Letters are made capitals.">
            <OtpInput kind="alphanumeric" length={8} groupSize={4} />
          </Field>
        </Demo>
      </Section>
      <Section
        title="PINs"
        note="mask shows dots instead of the digits. grow starts with the shortest PIN allowed and adds a box with each digit past it, up to the longest, so a 4-digit PIN never looks unfinished; the new box pops in. A masked field is offered to password managers as a password."
      >
        <Demo title="4 to 8 digits, hidden">
          <Field
            label="Profile PIN"
            description={`${pin.length} digit${pin.length === 1 ? '' : 's'}. 4 to 8.`}
          >
            <OtpInput mask grow={{ min: 4, max: 8 }} value={pin} onValueChange={setPin} />
          </Field>
        </Demo>
      </Section>
      <Section
        title="Sizes and states"
        note="sm to xl, matching Input. A wrong answer turns every box's edge red; disabled fills them with a wash."
      >
        <Demo title="Sizes" wide>
          <div className="in-stack">
            {(['sm', 'md', 'lg', 'xl'] as const).map((s) => (
              <OtpInput
                key={s}
                size={s}
                length={4}
                defaultValue="12"
                aria-label={`Code, size ${s}`}
              />
            ))}
          </div>
        </Demo>
        <Demo title="Wrong and disabled">
          <div className="in-stack">
            <Field label="Wrong" error="That code has expired.">
              <OtpInput length={6} defaultValue="482913" />
            </Field>
            <Field label="Disabled" disabled>
              <OtpInput length={6} defaultValue="48" />
            </Field>
          </div>
        </Demo>
      </Section>
      <Section
        title="In a form"
        note="With a name and required, it checks for a full code on submit like any field, and gives its boxes the shake."
      >
        <Demo title="Required">
          <Form onFormSubmit={(v) => setSent(String(v.code))}>
            <Field
              name="code"
              label="Recovery code"
              messages={{
                valueMissing: 'Enter the 6-digit code.',
                patternMismatch: 'Enter all 6 digits.',
                tooShort: 'Enter all 6 digits.',
              }}
            >
              <OtpInput name="code" required groupSize={3} />
            </Field>
            <FormActions>
              <Button type="submit">Continue</Button>
            </FormActions>
            {sent === null ? null : <p className="muted">Sent {sent}.</p>}
          </Form>
        </Demo>
      </Section>
    </>
  );
};
OtpInputPage.displayName = 'OtpInputPage';

export { OtpInputPage };
