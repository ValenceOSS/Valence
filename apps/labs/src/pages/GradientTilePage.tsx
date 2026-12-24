import { useState } from 'react';
import { GradientTile } from '@ValenceLabs/core/components/GradientTile/GradientTile';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';

const GradientTilePage = () => {
  const [theme, setTheme] = useState({ from: '#3a0f14', to: '#e86a85' });

  return (
    <Section
      title="GradientTile"
      note="Two colours chosen as one gradient, such as a profile's theme: a tile painted from the first at its top to the second at its bottom, each colour's own picker sat at its end."
    >
      <Demo title="A profile theme">
        <GradientTile
          className="w-44"
          from={theme.from}
          to={theme.to}
          onChange={(from, to) => {
            setTheme({ from, to });
          }}
        />
      </Demo>

      <Demo title="Wide">
        <GradientTile
          className="aspect-[2/1] w-80"
          from={theme.from}
          to={theme.to}
          onChange={(from, to) => {
            setTheme({ from, to });
          }}
        />
      </Demo>
    </Section>
  );
};
GradientTilePage.displayName = 'GradientTilePage';

export { GradientTilePage };
