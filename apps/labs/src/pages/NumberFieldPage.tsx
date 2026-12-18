import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { NumberField } from '@ValenceLabs/core/components/NumberField/NumberField';

const MINUTES = (m: number) => {
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return h === 0 ? `${rest}m` : rest === 0 ? `${h}h` : `${h}h ${rest}m`;
};

const SLEEP = [
  { label: '15m', value: 15 },
  { label: '30m', value: 30 },
  { label: '45m', value: 45 },
  { label: '1h', value: 60 },
  { label: '2h', value: 120 },
];

const NumberFieldPage = () => (
  <Section
    title="NumberField"
    note="NumberField is built on Base UI's NumberField. It sets a number a step at a time between a least and a most, with minus and plus either side and the value between them. When it changes, only the digits that changed roll in, up as it grows and down as it shrinks, so you can see which way it went. It can write the number as something else, such as a duration, with the letters set quieter than the digits, while a screen reader hears the same words. A ring can show how far along the range it is, and ready values beneath set it in one press. The arrow keys step it, Shift with an arrow takes a large step, and typing a number sets it."
  >
    <Demo title="A sleep timer, as a duration">
      <Card look="shell">
        <NumberField
          label="Sleep timer"
          defaultValue={90}
          min={5}
          max={240}
          step={5}
          largeStep={15}
          format={MINUTES}
          ring
          presets={SLEEP}
          size="lg"
        />
      </Card>
    </Demo>
    <Demo title="A plain number">
      <NumberField label="Streams at once" defaultValue={3} min={1} max={10} />
    </Demo>
  </Section>
);
NumberFieldPage.displayName = 'NumberFieldPage';

export { NumberFieldPage };
