import { useState } from 'react';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { DatePicker } from '@ValenceLabs/core/components/DatePicker/DatePicker';
import { Field } from '@ValenceLabs/core/components/Field/Field';

const DatePickerPage = () => {
  const [day, setDay] = useState<Date | null>(null);
  return (
    <Section
      title="DatePicker"
      note="It's a field that shows a chosen date, or asks for one, and opens a Calendar in a popover beside it. Picking a day closes it and writes the date in the locale's own way, and focus goes back to the field. The chevron turns while it's open, and a screen reader hears the date in full."
    >
      <Demo title="Empty">
        <DatePicker label="Pick a date" value={day} onValueChange={setDay} />
      </Demo>
      <Demo title="In a field, with a date">
        <div style={{ width: 280 }}>
          <Field label="Released" description="When it came out in cinemas.">
            <DatePicker label="Released" defaultValue={new Date(2014, 10, 7)} />
          </Field>
        </div>
      </Demo>
    </Section>
  );
};
DatePickerPage.displayName = 'DatePickerPage';

export { DatePickerPage };
