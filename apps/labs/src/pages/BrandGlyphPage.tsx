import { BrandGlyph } from '@ValenceLabs/core/components/BrandGlyph/BrandGlyph';
import type { BrandMarkName } from '@ValenceLabs/core/components/BrandGlyph/BrandGlyph.types';
import { Icon } from '@ValenceLabs/core/components/Icon/Icon';
import { Monitor as MonitorIcon } from '@keyline-icons/react';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';

const SYSTEMS: readonly BrandMarkName[] = ['apple', 'android', 'windows', 'linux', 'samsung', 'lg'];

const BROWSERS: readonly BrandMarkName[] = [
  'chrome',
  'safari',
  'firefox',
  'brave',
  'opera',
  'vivaldi',
];

const BrandGlyphPage = () => (
  <>
    <Section
      title="Systems and browsers"
      note="A mark is a file painted through a CSS mask, so it takes the colour of the text around it like an icon does. A mark whose weight sits high or low in its square is nudged to centre its weight, and one that fills far more of its square than the others is drawn smaller."
    >
      <Demo title="Systems">
        <div className="flex items-center gap-4 text-text">
          {SYSTEMS.map((of) => (
            <BrandGlyph key={of} of={of} size={20} label={of} />
          ))}
        </div>
      </Demo>
      <Demo title="Browsers">
        <div className="flex items-center gap-4 text-muted">
          {BROWSERS.map((of) => (
            <BrandGlyph key={of} of={of} size={20} label={of} />
          ))}
        </div>
      </Demo>
    </Section>
    <Section
      title="Beside words"
      note="Drawn beside a name, a mark lines up with the text the way an icon does, so a device with a known system wears its mark and one without wears a shape."
    >
      <Demo title="Signed-in devices">
        <div className="flex flex-col gap-2 text-sm text-text">
          <span className="flex items-center gap-1.5">
            <BrandGlyph of="apple" size={14} />
            iPhone 17 Pro Max
          </span>
          <span className="flex items-center gap-1.5">
            <BrandGlyph of="windows" size={14} />
            Living room PC
          </span>
          <span className="flex items-center gap-1.5">
            <Icon of={MonitorIcon} size={14} />
            Unknown computer
          </span>
        </div>
      </Demo>
    </Section>
  </>
);
BrandGlyphPage.displayName = 'BrandGlyphPage';

export { BrandGlyphPage };
