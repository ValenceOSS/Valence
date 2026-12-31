import { useState } from 'react';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { Alert } from '@ValenceLabs/core/components/Alert/Alert';
import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { DitherGradient } from '@ValenceLabs/core/components/DitherGradient/DitherGradient';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { List } from '@ValenceLabs/core/components/List/List';
import { ListRow } from '@ValenceLabs/core/components/ListRow/ListRow';
import { OnColour } from '@ValenceLabs/core/components/OnColour/OnColour';
import { Select } from '@ValenceLabs/core/components/Select/Select';
import { SelectItem } from '@ValenceLabs/core/components/SelectItem/SelectItem';
import { Switch } from '@ValenceLabs/core/components/Switch/Switch';
import { Toggle } from '@ValenceLabs/core/components/Toggle/Toggle';
import { ToggleGroup } from '@ValenceLabs/core/components/ToggleGroup/ToggleGroup';

const Setup = () => {
  const [language, setLanguage] = useState('user');
  const [isSecure, setIsSecure] = useState(true);
  const [size, setSize] = useState('default');

  return (
    <div className="relative isolate overflow-hidden rounded-[20px] bg-void p-8">
      <DitherGradient isShown className="absolute inset-0 -z-10 opacity-75" />
      <OnColour className="flex max-w-md flex-col gap-6">
        <Field label="Language" description="Each person can choose their own later.">
          <Select
            aria-label="Language"
            value={language}
            onValueChange={(next) => {
              if (next !== null) {
                setLanguage(next);
              }
            }}
          >
            <SelectItem value="user">User defined</SelectItem>
            <SelectItem value="en">English</SelectItem>
          </Select>
        </Field>
        <Field label="Address">
          <div className="flex items-center gap-2">
            <Input defaultValue="http://192.168.1.40:8420" className="min-w-0 flex-1" />
            <Badge>This browser</Badge>
          </div>
        </Field>
        <Card padding="none">
          <List inset>
            <ListRow title="Display name" inline>
              <Input defaultValue="Marques" aria-label="Display name" className="w-48" />
            </ListRow>
            <ListRow title="Text size" description="How big text is everywhere" inline>
              <ToggleGroup label="Text size" value={size} onValueChange={setSize}>
                <Toggle value="small">Small</Toggle>
                <Toggle value="default">Default</Toggle>
                <Toggle value="large">Large</Toggle>
              </ToggleGroup>
            </ListRow>
          </List>
        </Card>
        <Switch
          label="Valence is served over HTTPS"
          description="Secure cookies will be used."
          checked={isSecure}
          onCheckedChange={setIsSecure}
        />
        <Alert tone="warning" title="This browser connected over plain HTTP">
          With HTTPS on, signing in from this address stops working after a restart.
        </Alert>
        <div className="flex justify-end gap-3">
          <Button>Back</Button>
          <Button variant="primary">Continue</Button>
        </div>
      </OnColour>
    </div>
  );
};

const OnColourPage = () => (
  <Section
    title="OnColour"
    note="OnColour lays controls over a colour or a picture rather than the page. Words turn white, and every surface inside shares one see-through ghost, white in the light theme and black in the dark one, so the colour shows through fields, cards, alerts, badges and secondary buttons alike. The primary button keeps to the theme."
  >
    <Demo title="A setup step over Valence's blues" wide>
      <Setup />
    </Demo>
  </Section>
);

OnColourPage.displayName = 'OnColourPage';

export { OnColourPage };
