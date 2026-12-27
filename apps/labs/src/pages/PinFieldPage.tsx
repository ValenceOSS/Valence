import { useState } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { PinField } from '@ValenceLabs/core/components/PinField/PinField';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';

const RIGHT_PIN = '2468';

const SwitchingProfile = () => {
  const [typed, setTyped] = useState('');
  const [wrongs, setWrongs] = useState(0);
  const [state, setState] = useState<'typing' | 'checking' | 'wrong' | 'in'>('typing');
  return (
    <div className="flex flex-col items-center gap-3">
      <PinField
        label="Sam's PIN"
        description="Try 2468."
        value={typed}
        wrongs={wrongs}
        disabled={state === 'checking'}
        error={state === 'wrong' ? "That PIN isn't right." : undefined}
        onValueChange={(next) => {
          setTyped(next);
          if (state === 'wrong') setState('typing');
        }}
        onComplete={(pin) => {
          setState('checking');
          window.setTimeout(() => {
            if (pin === RIGHT_PIN) {
              setState('in');
              return;
            }
            setTyped('');
            setWrongs((was) => was + 1);
            setState('wrong');
          }, 500);
        }}
      />
      {state === 'in' ? (
        <Button
          variant="secondary"
          size="sm"
          shape="pill"
          onClick={() => {
            setTyped('');
            setState('typing');
          }}
        >
          Watching as Sam. Lock again
        </Button>
      ) : null}
    </div>
  );
};
SwitchingProfile.displayName = 'SwitchingProfile';

const ChoosingAPin = () => {
  const [typed, setTyped] = useState('');
  const [first, setFirst] = useState<string | null>(null);
  const [misses, setMisses] = useState(0);
  const [kept, setKept] = useState(false);
  return kept ? (
    <p className="text-sm text-muted">PIN kept. Your password manager may offer to save it.</p>
  ) : (
    <PinField
      label={first === null ? 'New PIN' : 'Type the PIN again'}
      value={typed}
      choosing
      wrongs={misses}
      error={misses > 0 && first === null ? "Those PINs don't match." : undefined}
      onValueChange={setTyped}
      onComplete={(pin) => {
        setTyped('');
        if (first === null) {
          setFirst(pin);
          return;
        }
        if (pin === first) {
          setKept(true);
          return;
        }
        setFirst(null);
        setMisses((was) => was + 1);
      }}
    />
  );
};
ChoosingAPin.displayName = 'ChoosingAPin';

const PinFieldPage = () => {
  const [owner, setOwner] = useState('');
  return (
    <>
      <Section
        title="Switching profile"
        note="PinField is OtpInput masked to digits, inside Field, with keys under it for a phone, a tablet or a remote. Once the last digit is in it waits 180ms, so that digit's dot is seen, then hands the PIN on. Each rise in wrongs shakes the boxes, unless motion is turned down; pressing a key never takes the focus from the boxes, so a phone's keyboard stays open."
      >
        <Demo title="Type the PIN, or tap it in" wide>
          <SwitchingProfile />
        </Demo>
      </Section>
      <Section
        title="Choosing a PIN"
        note="choosing marks the boxes as a new password, so a password manager offers to keep the PIN. A mismatch on the second go shakes the boxes and starts again."
      >
        <Demo title="New PIN, then again">
          <ChoosingAPin />
        </Demo>
      </Section>
      <Section
        title="Without the keys"
        note="keypad={false} leaves only the boxes, where a keyboard is certain, such as the owner's PIN asked for inside a card."
      >
        <Demo title="Owner's PIN">
          <PinField label="Owner's PIN" keypad={false} value={owner} onValueChange={setOwner} />
        </Demo>
      </Section>
    </>
  );
};
PinFieldPage.displayName = 'PinFieldPage';

export { PinFieldPage };
