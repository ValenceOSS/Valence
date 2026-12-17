import { Bell, Moon, Subtitles } from '@keyline-icons/react';
import { useState } from 'react';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { Switch } from '@ValenceLabs/core/components/Switch/Switch';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';

const SwitchPage = () => {
  const [dark, setDark] = useState(true);
  const [clean, setClean] = useState(true);
  const [proxy, setProxy] = useState(false);
  return (
    <>
      <Section
        title="On or off, at once"
        note="Switch is Base UI's Switch, for a setting that takes effect the moment it's pressed; Checkbox is for choices sent with a form. The words are part of the control, so pressing them flips it. Plain puts the switch before the words so a column of them lines up. The long knob stretches as it slides, its trailing side a moment behind, then settles."
      >
        <Demo title="Plain">
          <div className="in-stack">
            <Switch label="Autoplay next episode" defaultChecked />
            <Switch label="Skip intros" description="When the show marks where they end." />
            <Switch label="Disabled" disabled />
            <Switch label="Disabled and on" disabled defaultChecked />
          </div>
        </Demo>
        <Demo title="Sizes">
          <div className="in-stack">
            {(['xs', 'sm', 'md', 'lg', 'xl'] as const).map((s) => (
              <Switch key={s} size={s} label={s} defaultChecked />
            ))}
          </div>
        </Demo>
      </Section>
      <Section
        title="Settings rows"
        note="look='row' stretches across its space, label on the left and the switch on the right, with a hover wash; icon leads the row."
      >
        <Demo title="Settings" wide>
          <div className="sw-list">
            <Switch
              look="row"
              icon={Moon}
              label="Dark mode"
              checked={dark}
              onCheckedChange={setDark}
            />
            <Switch
              look="row"
              icon={Subtitles}
              label="Always show subtitles"
              description="In the language you chose for audio."
            />
            <Switch look="row" icon={Bell} label="New episode alerts" defaultChecked />
          </div>
        </Demo>
      </Section>
      <Section
        title="With an input"
        note="A switch beside an Input stays its default size and lines up with the box's middle. The input a switch governs is disabled while it's off, so its value is kept but plainly not in use."
      >
        <Demo title="A setting with a value" wide>
          <div className="sw-list">
            <Switch
              look="row"
              label="Remove watched episodes"
              description="Frees space on this device."
              checked={clean}
              onCheckedChange={setClean}
            />
            <div className="sw-sub">
              <span className="muted">After</span>
              <Input
                type="number"
                className="sw-days"
                min={1}
                max={365}
                defaultValue="30"
                disabled={!clean}
                aria-label="Days after watching"
                unit="days"
              />
            </div>
          </div>
        </Demo>
        <Demo title="Field and switch" wide>
          <Field
            label="Proxy server"
            description={proxy ? 'Traffic goes through this server.' : 'Off: connecting directly.'}
          >
            <div className="sw-pair">
              <Input
                placeholder="proxy.example:8080"
                disabled={!proxy}
                defaultValue="proxy.home:8080"
              />
              <Switch label="Use proxy" hideLabel checked={proxy} onCheckedChange={setProxy} />
            </div>
          </Field>
        </Demo>
      </Section>
      <Section
        title="Over artwork"
        note="tone='overlay' is for a switch over a poster or video, where the page's colours say nothing."
      >
        <Demo title="Overlay" wide>
          <div className="sw-art">
            <Switch tone="overlay" label="Ambient mode" defaultChecked />
          </div>
        </Demo>
      </Section>
    </>
  );
};
SwitchPage.displayName = 'SwitchPage';

export { SwitchPage };
