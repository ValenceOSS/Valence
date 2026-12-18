import { useState } from 'react';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { Calendar } from '@ValenceLabs/core/components/Calendar/Calendar';

const CalendarPage = () => {
  const [day, setDay] = useState<Date | null>(new Date(2026, 11, 24));
  return (
    <Section
      title="Calendar"
      note="It shows a month of days to pick one from. The month and year are chosen from lists above the grid, or stepped a month at a time with the arrows either side. Today is washed, the chosen day is filled and springs in when it's picked, and days outside the month are quieter. Days that can't be chosen, before a least or after a most or ruled out, are struck through. The grid is one tab stop: the arrow keys walk the days, Home and End the week, and Page Up and Page Down a month, or a year with Shift. Each day is read out in full, and the names of the days and months come from the locale."
    >
      <Demo title="With month and year lists">
        <Calendar label="Release date" value={day} onValueChange={setDay} />
      </Demo>
      <Demo title="Plain, weekends ruled out">
        <Calendar
          label="Delivery day"
          pickers={false}
          defaultValue={null}
          min={new Date()}
          disabled={(d) => d.getDay() === 0 || d.getDay() === 6}
        />
      </Demo>
    </Section>
  );
};
CalendarPage.displayName = 'CalendarPage';

export { CalendarPage };
