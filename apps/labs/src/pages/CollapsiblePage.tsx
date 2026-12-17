import { Settings } from '@keyline-icons/react';
import { Demo, Section } from '../lab/Demo';
import { Card } from '../ui/Card/Card';
import { Collapsible } from '../ui/Collapsible/Collapsible';
import { ReadMore } from '../ui/Collapsible/ReadMore';
import { List } from '../ui/List/List';
import { ListRow } from '../ui/List/ListRow';
import { Switch } from '../ui/Switch/Switch';

const CollapsiblePage = () => (
  <Section title="Collapsible" note="Collapsible replaces ReadMore and adds a titled part that opens in place. ReadMore cuts a passage to a few lines and offers the rest only where there's measurably more: a paragraph's height depends on the width it's given and the size the reader chose, so counting characters would offer to expand text that's already whole. It measures again when the width changes, fades the cut edge, and eases open and shut with the control staying put. Collapsible, on Base UI, is for detail most people won't need, like advanced settings, with a chevron that turns and the height easing open.">
    <Demo title="ReadMore" wide>
      <div className="co-grid">
        <Card look="raised" title="Dune: Part Two">
          <ReadMore lines={3}>
            <p>Paul Atreides unites with Chani and the Fremen while on a warpath of revenge against the conspirators who destroyed his family. Facing a choice between the love of his life and the fate of the known universe, he endeavours to prevent a terrible future only he can foresee.</p>
            <p>As the Harkonnens tighten their grip on Arrakis, the desert itself becomes the battlefield, and the prophecy the Bene Gesserit planted generations ago starts to look less like a story and more like a plan.</p>
          </ReadMore>
        </Card>
        <Card look="raised" title="Arrival">
          <ReadMore lines={3}><p>A linguist works with the military to communicate with alien lifeforms.</p></ReadMore>
        </Card>
        <Card look="raised" title="Narrow" className="co-narrow">
          <ReadMore lines={3}><p>A linguist works with the military to communicate with alien lifeforms after twelve mysterious spacecraft appear around the world.</p></ReadMore>
        </Card>
      </div>
    </Demo>
    <Demo title="Collapsible" wide>
      <Card title="Transcoding" className="co-card">
        <List>
          <ListRow title="Hardware acceleration" description="Uses the GPU when it can."><Switch label="Hardware acceleration" hideLabel defaultChecked /></ListRow>
        </List>
        <Collapsible title="Advanced" icon={Settings} aside="3 settings" className="co-advanced">
          <List>
            <ListRow title="Tone mapping" description="Keeps HDR films from looking washed out on SDR screens."><Switch label="Tone mapping" hideLabel defaultChecked /></ListRow>
            <ListRow title="Throttle" description="Stops transcoding ahead once enough is buffered."><Switch label="Throttle" hideLabel /></ListRow>
            <ListRow title="Keep segments" description="Saves disk reads when someone seeks back."><Switch label="Keep segments" hideLabel /></ListRow>
          </List>
        </Collapsible>
      </Card>
    </Demo>
  </Section>
);
CollapsiblePage.displayName = 'CollapsiblePage';

export { CollapsiblePage };
