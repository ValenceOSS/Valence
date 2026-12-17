import { ArrowRight, Copy, Link, Mail, Minus, Plus, Search, UserPlus } from '@keyline-icons/react';
import { useState } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { ButtonContainer } from '@ValenceLabs/core/components/ButtonContainer/ButtonContainer';
import { ButtonSplit } from '@ValenceLabs/core/components/ButtonSplit/ButtonSplit';
import { DropdownRadioGroup } from '@ValenceLabs/core/components/DropdownRadioGroup/DropdownRadioGroup';
import { DropdownRadioItem } from '@ValenceLabs/core/components/DropdownRadioItem/DropdownRadioItem';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { InputGroup } from '@ValenceLabs/core/components/InputGroup/InputGroup';
import { InputGroupText } from '@ValenceLabs/core/components/InputGroupText/InputGroupText';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';

const SIZES = ['xs', 'sm', 'md', 'lg', 'xl'] as const;

const Stepper = () => {
  const [n, setN] = useState('2');
  const step = (by: number) => setN(String(Math.min(10, Math.max(0, Number(n || 0) + by))));
  return (
    <InputGroup aria-label="Copies">
      <Button icon={Minus} label="One fewer" disabled={Number(n) <= 0} onClick={() => step(-1)} />
      <Input
        type="number"
        min={0}
        max={10}
        value={n}
        onValueChange={(v) => setN(v)}
        aria-label="Copies"
        inputMode="numeric"
        fit
      />
      <Button icon={Plus} label="One more" disabled={Number(n) >= 10} onClick={() => step(1)} />
    </InputGroup>
  );
};
Stepper.displayName = 'Stepper';

const InputGroupPage = () => {
  const [role, setRole] = useState('viewer');
  return (
    <>
      <Section
        title="Input and button"
        note="InputGroup joins its pieces edge to edge, the way a split button joins its halves: only the outer corners are rounded, and the pieces share one edge between them. The group sets size and shape for everything inside, so an Input and a Button in it are always the same height and roundness. shadow raises the whole bar as one."
      >
        <Demo title="Search and go" wide>
          <div className="in-stack">
            <InputGroup shape="pill" shadow>
              <Input icon={Search} placeholder="Raised, like a shadow button" aria-label="Search" />
              <Button variant="secondary">Go</Button>
            </InputGroup>
            <InputGroup>
              <Input icon={Mail} type="email" placeholder="you@example.com" aria-label="Email" />
              <Button variant="primary" icon={ArrowRight}>
                Subscribe
              </Button>
            </InputGroup>
          </div>
        </Demo>
        <Demo title="Every size" wide>
          <div className="in-stack">
            {SIZES.map((size) => (
              <InputGroup key={size} size={size}>
                <Input placeholder={`Size ${size}`} aria-label={`Size ${size}`} />
                <Button>Save</Button>
              </InputGroup>
            ))}
          </div>
        </Demo>
      </Section>
      <Section
        title="Text before and after"
        note="InputGroupText is a fixed piece joined to the input, such as a scheme or a domain. It's not read out separately, so say it in the label or the description too."
      >
        <Demo title="Address">
          <Field label="Share link" description="https://valence.media/s/ followed by your code.">
            <InputGroup>
              <InputGroupText>valence.media/s/</InputGroupText>
              <Input defaultValue="8fk2" />
            </InputGroup>
          </Field>
        </Demo>
        <Demo title="Both sides">
          <Field label="Subdomain" description="Your server's address will be home.valence.media.">
            <InputGroup>
              <InputGroupText>https://</InputGroupText>
              <Input defaultValue="home" allow={/^[a-z0-9-]*$/} />
              <InputGroupText>.valence.media</InputGroupText>
            </InputGroup>
          </Field>
        </Demo>
      </Section>
      <Section
        title="Several buttons"
        note="Any number of buttons, on either side, including icon buttons, a stepper, and a split button with its menu."
      >
        <Demo title="Copy link">
          <InputGroup>
            <Input
              icon={Link}
              defaultValue="https://valence.media/s/8fk2"
              readOnly
              aria-label="Share link"
            />
            <Button icon={Copy} label="Copy link" />
          </InputGroup>
        </Demo>
        <Demo title="Stepper">
          <Stepper />
        </Demo>
        <Demo title="With a split button" wide>
          <InputGroup>
            <Input
              icon={Mail}
              type="email"
              placeholder="Invite by email"
              aria-label="Email to invite"
            />
            <Button variant="primary" icon={UserPlus}>
              <ButtonContainer>
                {`Invite as ${role}`}
                <ButtonSplit label="Choose role">
                  <DropdownRadioGroup value={role} onValueChange={(v: string) => setRole(v)}>
                    <DropdownRadioItem value="viewer">Viewer</DropdownRadioItem>
                    <DropdownRadioItem value="editor">Editor</DropdownRadioItem>
                    <DropdownRadioItem value="admin">Admin</DropdownRadioItem>
                  </DropdownRadioGroup>
                </ButtonSplit>
              </ButtonContainer>
            </Button>
          </InputGroup>
        </Demo>
      </Section>
    </>
  );
};
InputGroupPage.displayName = 'InputGroupPage';

export { InputGroupPage };
