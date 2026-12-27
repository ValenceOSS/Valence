import { SpacedTime } from '@ValenceLabs/core/components/SpacedTime/SpacedTime';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import '@ValenceLabsSite/styles/typography.css';

const SCALE = [
  {
    name: 'text-5xl',
    size: 64,
    lead: 'tight',
    track: 'display',
    face: 'display',
    weight: 600,
    sample: 'Arrival',
  },
  {
    name: 'text-4xl',
    size: 48,
    lead: 'tight',
    track: 'display',
    face: 'display',
    weight: 600,
    sample: 'What Valence is built on',
  },
  {
    name: 'text-3xl',
    size: 36,
    lead: 'tight',
    track: 'display',
    face: 'display',
    weight: 600,
    sample: 'Continue watching',
  },
  {
    name: 'text-2xl',
    size: 28,
    lead: 'snug',
    track: 'heading',
    face: 'sans',
    weight: 600,
    sample: 'Directed by Denis Villeneuve',
  },
  {
    name: 'text-xl',
    size: 22,
    lead: 'snug',
    track: 'heading',
    face: 'sans',
    weight: 600,
    sample: 'Libraries and storage',
  },
  {
    name: 'text-lg',
    size: 18,
    lead: 'snug',
    track: 'heading',
    face: 'sans',
    weight: 600,
    sample: 'Season 2 · 8 episodes',
  },
  {
    name: 'text-md',
    size: 16,
    lead: 'normal',
    track: 'body',
    face: 'sans',
    weight: 400,
    sample: 'A linguist works with the military to talk with visitors from elsewhere.',
  },
  {
    name: 'text-base',
    size: 14,
    lead: 'normal',
    track: 'body',
    face: 'sans',
    weight: 400,
    sample: 'Transcoding uses the graphics card on Home when it can.',
  },
  {
    name: 'text-sm',
    size: 13,
    lead: 'normal',
    track: 'body',
    face: 'sans',
    weight: 400,
    sample: 'Last scanned 4 minutes ago',
  },
  {
    name: 'text-xs',
    size: 12,
    lead: 'normal',
    track: 'body',
    face: 'sans',
    weight: 500,
    sample: '2h 3m · 4K · Dolby Vision',
  },
  {
    name: 'text-2xs',
    size: 11,
    lead: 'normal',
    track: 'caps',
    face: 'sans',
    weight: 600,
    sample: 'Recently added',
  },
] as const;

const FACES = [
  {
    name: 'Clash Grotesk',
    token: '--font-display',
    use: 'Titles, heroes and the biggest numbers. Never below 28px.',
    face: 'display',
  },
  {
    name: 'Outfit',
    token: '--font-sans',
    use: 'Everything else: controls, body, labels and figures.',
    face: 'sans',
  },
  {
    name: 'System mono',
    token: '--font-mono',
    use: 'Code, paths, keys and anything copied exactly.',
    face: 'mono',
  },
] as const;

const WEIGHTS = [300, 400, 500, 600, 700] as const;

const TypographyPage = () => (
  <>
    <Section
      title="Typography"
      note="Two faces and a mono. Clash Grotesk sets titles and the largest figures. Outfit sets everything a person reads or presses. The system mono sets code and anything copied exactly. Sizes come from one scale of eleven steps, each with the line height and tracking it's meant to be set with: tighter as type grows, looser as it shrinks, and widened for the small capitals that head a group. Every step is a token, so a component says text-sm rather than 13px."
    >
      <Demo title="Faces" wide>
        <div className="ty-faces">
          {FACES.map((f) => (
            <div key={f.name} className="ty-face" data-face={f.face}>
              <span className="ty-face-glyphs">Aa</span>
              <div>
                <p className="ty-face-name">{f.name}</p>
                <p className="ty-face-use">{f.use}</p>
                <code>{f.token}</code>
              </div>
            </div>
          ))}
        </div>
      </Demo>
      <Demo title="Scale" wide>
        <ol className="ty-scale">
          {SCALE.map((s) => (
            <li key={s.name}>
              <span className="ty-meta">
                <code>{s.name}</code>
                <span>{`${s.size}px · ${s.lead} · ${s.track}`}</span>
              </span>
              <span
                className="ty-sample"
                data-face={s.face}
                data-caps={s.track === 'caps' || undefined}
                style={{
                  fontSize: `var(--${s.name})`,
                  lineHeight: `var(--leading-${s.lead})`,
                  letterSpacing: `var(--tracking-${s.track})`,
                  fontWeight: s.weight,
                }}
              >
                {s.sample}
              </span>
            </li>
          ))}
        </ol>
      </Demo>
    </Section>
    <Section
      title="Weights and figures"
      note="Outfit runs from light to bold. Body is 400, labels and controls 500, headings and figures 600. Bold is kept for the rare word that has to stop you. Figures that change in place, such as times, sizes and counts, are set tabular so they don't jitter. Figures in a sentence stay proportional."
    >
      <Demo title="Weights" wide>
        <div className="ty-weights">
          {WEIGHTS.map((w) => (
            <span key={w} style={{ fontWeight: w }}>
              <b>{w}</b>Blade Runner 2049
            </span>
          ))}
        </div>
      </Demo>
      <Demo title="Tabular and proportional figures">
        <div className="ty-figures">
          <div>
            <span className="ty-caption">Tabular</span>
            <span style={{ fontVariantNumeric: 'tabular-nums' }}>
              1:11:11
              <br />
              2:48:09
              <br />
              0:04:17
            </span>
          </div>
          <div>
            <span className="ty-caption">Proportional</span>
            <span>
              1:11:11
              <br />
              2:48:09
              <br />
              0:04:17
            </span>
          </div>
        </div>
      </Demo>
    </Section>
    <Section
      title="Reading"
      note="Long text is set in text-md at loose leading, at most about 68 characters to a line, with a paragraph's worth of space between paragraphs rather than an indent. Muted text is for what can be skipped, never for what has to be read."
    >
      <Demo title="A synopsis" wide>
        <article className="ty-prose">
          <h2>Arrival</h2>
          <p className="ty-lede">2016 · Science fiction · 1h 56m</p>
          <p>
            When twelve mysterious spacecraft appear around the world, linguistics professor Louise
            Banks is asked to lead an elite team of investigators to find out why they've come.
          </p>
          <p>
            As the nations of the world stand on the edge of war, Banks and her team race against
            time for answers, and take a chance that could threaten her life and quite possibly
            humanity.
          </p>
          <p className="ty-quiet">Based on Story of Your Life by Ted Chiang.</p>
        </article>
      </Demo>
      <Demo title="Lengths of time" wide>
        <p className="ty-lede">
          Discovery · 14 songs · <SpacedTime time="1:00:52" />
        </p>
      </Demo>
    </Section>
  </>
);
TypographyPage.displayName = 'TypographyPage';

export { TypographyPage };
