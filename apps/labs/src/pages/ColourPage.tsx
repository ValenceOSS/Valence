import { useEffect, useState } from 'react';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { contrast } from '@ValenceLabsSite/lab/contrast';
import { resolveHex } from '@ValenceLabsSite/lab/resolveHex';
import { FAMILIES } from '@ValenceLabsSite/lab/FAMILIES';
import { ROLES } from '@ValenceLabsSite/lab/ROLES';
import { PaletteGrid } from '@ValenceLabsSite/lab/PaletteGrid';

const useTick = () => {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const watch = new MutationObserver(() => setTick((t) => t + 1));
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => watch.disconnect();
  }, []);
  return tick;
};

const Copy = ({ text }: { text: string }) => {
  const [done, setDone] = useState(false);
  return (
    <code
      className="copy"
      data-done={done ? '' : undefined}
      onClick={() => {
        void navigator.clipboard.writeText(text);
        setDone(true);
        window.setTimeout(() => setDone(false), 900);
      }}
    >
      {done ? 'Copied' : text}
    </code>
  );
};
Copy.displayName = 'Copy';

const PAIRS = [
  ['text', 'surface'],
  ['muted', 'surface'],
  ['muted', 'raised'],
  ['accent', 'surface'],
  ['on-primary', 'primary'],
  ['success-on', 'success'],
  ['warning-on', 'warning'],
  ['attention-on', 'attention'],
  ['error-on', 'error'],
  ['info-on', 'info'],
  ['success-ink', 'surface'],
  ['warning-ink', 'surface'],
  ['attention-ink', 'surface'],
  ['error-ink', 'surface'],
  ['info-ink', 'surface'],
] as const;

const ColourPage = () => {
  useTick();
  return (
    <>
      <Section
        title="The palette"
        note="Top row light mode, bottom row dark mode, middle row the status fills, the same in both, each ringed in its mark colour. Down the right, the blurple ramp. Hover a colour for its name and value."
      >
        <Demo title="Palette" wide>
          <PaletteGrid />
        </Demo>
      </Section>
      <Section
        title="Named colours"
        note={
          <>
            Every colour has one name and one token, <code>--color-name</code>, so Tailwind gives{' '}
            <code>bg-name</code>, <code>text-name</code> and <code>border-name</code>. Components
            never use these directly; they use the roles below. Click a class to copy it.
          </>
        }
      >
        {FAMILIES.map((f) => (
          <Demo key={f.title} title={f.title} wide>
            <p className="note">{f.note}</p>
            <div className="swatches">
              {f.swatches.map((s) => (
                <div key={s.name} className="swatch">
                  <i style={{ background: `var(--color-${s.name})` }} />
                  <div>
                    <b>{s.name}</b>
                    {s.note ? <span className="muted"> · {s.note}</span> : null}
                    <Copy text={`bg-${s.name}`} />
                    <span className="hex">{resolveHex(s.name)}</span>
                  </div>
                </div>
              ))}
            </div>
          </Demo>
        ))}
      </Section>
      <Section
        title="Roles"
        note={
          <>
            What components use. Each role points at a named colour, one for light mode and one for
            dark. Light-mode <code>primary</code> is <code>ink</code> (#1e1e20).
          </>
        }
      >
        <Demo title="Role tokens" wide>
          <table className="roles">
            <thead>
              <tr>
                <th>Token</th>
                <th>Light</th>
                <th>Dark</th>
                <th>Used for</th>
              </tr>
            </thead>
            <tbody>
              {ROLES.map((r) => (
                <tr key={r.name}>
                  <td>
                    <Copy text={`--color-${r.name}`} />
                  </td>
                  <td>
                    <span className="chip" style={{ background: `var(--color-${r.light})` }} />
                    {r.light} <span className="hex">{resolveHex(r.light)}</span>
                  </td>
                  <td>
                    <span className="chip" style={{ background: `var(--color-${r.dark})` }} />
                    {r.dark} <span className="hex">{resolveHex(r.dark)}</span>
                  </td>
                  <td className="muted">{r.use}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Demo>
      </Section>
      <Section
        title="Contrast"
        note="Worked out live from the tokens above. 4.5 : 1 is the bar for text; 3 : 1 is enough for icons and large text."
      >
        {(['light', 'dark'] as const).map((scheme) => (
          <Demo key={scheme} title={scheme === 'light' ? 'Light mode' : 'Dark mode'}>
            <div className="pairs" style={{ colorScheme: scheme }}>
              {PAIRS.map(([fg, bg]) => {
                const ratio = contrast(resolveHex(fg, scheme), resolveHex(bg, scheme));
                return (
                  <div
                    key={fg + bg}
                    className="pair"
                    style={{ background: `var(--color-${bg})`, color: `var(--color-${fg})` }}
                  >
                    <span>
                      {fg} on {bg}
                    </span>
                    <b data-pass={ratio >= 4.5 ? 'aa' : ratio >= 3 ? 'large' : 'fail'}>
                      {ratio.toFixed(1)} : 1
                    </b>
                  </div>
                );
              })}
            </div>
          </Demo>
        ))}
      </Section>
    </>
  );
};
ColourPage.displayName = 'ColourPage';

export { ColourPage };
