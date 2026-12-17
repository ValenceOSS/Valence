import { Settings } from '@keyline-icons/react';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { Accordion } from '@ValenceLabs/core/components/Accordion/Accordion';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { Collapsible } from '@ValenceLabs/core/components/Collapsible/Collapsible';
import { ReadMore } from '@ValenceLabs/core/components/ReadMore/ReadMore';
import { List } from '@ValenceLabs/core/components/List/List';
import { ListRow } from '@ValenceLabs/core/components/ListRow/ListRow';
import { Switch } from '@ValenceLabs/core/components/Switch/Switch';

const FAQ = [
  {
    value: 'free',
    title: 'Is Valence free?',
    children: (
      <>
        <b>Yes, and open source.</b> Run it on your own computer or server for as many people as you
        like. Nothing is held back for a paid tier.
      </>
    ),
  },
  {
    value: 'where',
    title: 'Where does my library live?',
    children: (
      <>
        On your own drives. Valence reads the folders you point it at and never uploads your films
        anywhere.
      </>
    ),
  },
  {
    value: 'away',
    title: 'Can I watch away from home?',
    children: (
      <>
        Yes. Turn on remote access in the server's settings, and sign in from anywhere with the same
        account.
      </>
    ),
  },
  {
    value: 'devices',
    title: 'What can I watch on?',
    children: <>A browser, and Valence's apps for the desktop, your phone and your TV.</>,
  },
  {
    value: 'convert',
    title: 'What if a device can’t play a file?',
    children: (
      <>
        Valence converts it as it streams, on the graphics card when there is one, so you don't have
        to keep a second copy.
      </>
    ),
  },
];

const CollapsiblePage = () => (
  <>
    <Section
      title="Collapsible"
      note="Collapsible is a titled part that opens in place. ReadMore cuts a passage to a few lines and offers the rest only where there's measurably more: a paragraph's height depends on the width it's given and the size the reader chose, so counting characters would offer to expand text that's already whole. It measures again when the width changes, fades the cut edge, and eases open and shut with the control staying put. Collapsible, on Base UI, is for detail most people won't need, like advanced settings, with a chevron that turns and the height easing open."
    >
      <Demo title="ReadMore" wide>
        <div className="co-grid">
          <Card look="raised" title="Dune: Part Two">
            <ReadMore lines={3}>
              <p>
                Paul Atreides unites with Chani and the Fremen while on a warpath of revenge against
                the conspirators who destroyed his family. Facing a choice between the love of his
                life and the fate of the known universe, he endeavours to prevent a terrible future
                only he can foresee.
              </p>
              <p>
                As the Harkonnens tighten their grip on Arrakis, the desert itself becomes the
                battlefield, and the prophecy the Bene Gesserit planted generations ago starts to
                look less like a story and more like a plan.
              </p>
            </ReadMore>
          </Card>
          <Card look="raised" title="Arrival">
            <ReadMore lines={3}>
              <p>A linguist works with the military to communicate with alien lifeforms.</p>
            </ReadMore>
          </Card>
          <Card look="raised" title="Narrow" className="co-narrow">
            <ReadMore lines={3}>
              <p>
                A linguist works with the military to communicate with alien lifeforms after twelve
                mysterious spacecraft appear around the world.
              </p>
            </ReadMore>
          </Card>
        </div>
      </Demo>
      <Demo title="Collapsible" wide>
        <Card title="Transcoding" className="co-card">
          <List>
            <ListRow title="Hardware acceleration" description="Uses the GPU when it can.">
              <Switch label="Hardware acceleration" hideLabel defaultChecked />
            </ListRow>
          </List>
          <Collapsible title="Advanced" icon={Settings} aside="3 settings" className="co-advanced">
            <List>
              <ListRow
                title="Tone mapping"
                description="Keeps HDR films from looking washed out on SDR screens."
              >
                <Switch label="Tone mapping" hideLabel defaultChecked />
              </ListRow>
              <ListRow
                title="Throttle"
                description="Stops transcoding ahead once enough is buffered."
              >
                <Switch label="Throttle" hideLabel />
              </ListRow>
              <ListRow
                title="Keep segments"
                description="Saves disk reads when someone seeks back."
              >
                <Switch label="Keep segments" hideLabel />
              </ListRow>
            </List>
          </Collapsible>
        </Card>
      </Demo>
    </Section>
    <Section
      title="Accordion"
      note="Accordion is a collapsible type for a set of questions that open one at a time, on Base UI's Accordion. One panel sits behind them. Open a question and the panel slides to it and grows to fit the answer, in 300ms on the drawer curve, while the answer drops in with it. Open another and the panel moves on rather than one closing and another opening. Each question is a button in a heading, so a screen reader lists them and hears which is open."
    >
      <Demo title="Questions about Valence" wide>
        <div style={{ width: '100%', maxWidth: 520 }}>
          <Accordion items={FAQ} defaultValue="free" />
        </div>
      </Demo>
    </Section>
  </>
);
CollapsiblePage.displayName = 'CollapsiblePage';

export { CollapsiblePage };
