import { useId } from 'react';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { Label } from '@ValenceLabs/core/components/Label/Label';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';

const LabelPage = () => {
  const a = useId();
  const b = useId();
  return (
    <>
      <Section
        title="Label"
        note="Label is the name of a control, in the same face Field draws its label in, so a control outside a Field (in a toolbar, a table row, beside a switch) is named the same way. Field uses it too. It's a real label element: point htmlFor at the control's id and clicking the label focuses the control."
      >
        <Demo title="On its own">
          <div className="lab-label-stack">
            <Label htmlFor={a}>Server name</Label>
            <Input id={a} defaultValue="Living room" />
          </div>
        </Demo>
        <Demo title="Optional">
          <div className="lab-label-stack">
            <Label htmlFor={b} optional="Optional">
              Nickname
            </Label>
            <Input id={b} placeholder="What friends call you" />
          </div>
        </Demo>
        <Demo title="Disabled">
          <Label disabled>Turned off by your admin</Label>
        </Demo>
        <Demo title="Inside a Field">
          <Field label="Email" optional="Optional">
            <Input type="email" placeholder="you@example.com" />
          </Field>
        </Demo>
      </Section>
    </>
  );
};
LabelPage.displayName = 'LabelPage';

export { LabelPage };
