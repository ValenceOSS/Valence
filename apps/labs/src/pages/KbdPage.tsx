import { Kbd } from '@ValenceLabs/core/components/Kbd/Kbd';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';

const KbdPage = () => (
  <>
    <Section
      title="Keys"
      note="Kbd draws a shortcut as flat keycaps, with Button's border styles. A key's letter sits on the line of the text around it. keys takes a list or a label such as '⌘⇧S', split into its modifiers and the key. mod shows ⌘ on Apple devices and Ctrl elsewhere. Screen readers hear the keys by name, so ⌘K reads as Command K."
    >
      <Demo title="Caps" wide>
        <div className="kb-rows">
          <span className="kb-row">
            <Kbd keys={['mod', 'K']} />
            <span className="muted">Search everything</span>
          </span>
          <span className="kb-row">
            <Kbd keys="⌘⇧S" />
            <span className="muted">Strikethrough</span>
          </span>
          <span className="kb-row">
            <Kbd keys={['Space']} />
            <span className="muted">Play or pause</span>
          </span>
          <span className="kb-row">
            <Kbd keys={['←', '→']} />
            <span className="muted">Skip back or forward</span>
          </span>
          <span className="kb-row">
            <Kbd keys={['Esc']} size="sm" />
            <span className="muted">Close, small</span>
          </span>
        </div>
      </Demo>
      <Demo title="Borders" wide>
        <div className="kb-rows">
          {(['secondary', 'outline', 'dashed', 'ghost'] as const).map((v) => (
            <span key={v} className="kb-row">
              <Kbd variant={v} keys={['mod', '⇧', 'P']} />
              <span className="muted">{v}</span>
            </span>
          ))}
        </div>
      </Demo>
      <Demo title="In a sentence" wide>
        <p className="lk-copy">
          Press <Kbd keys={['mod', 'K']} size="sm" /> to search, or <Kbd keys={['?']} size="sm" />{' '}
          to see every shortcut.
        </p>
      </Demo>
      <Demo title="Over video" wide>
        <div className="sl-video kb-video">
          <span className="kb-row">
            <Kbd tone="overlay" keys={['F']} />
            <span>Full screen</span>
          </span>
          <span className="kb-row">
            <Kbd tone="overlay" keys={['M']} />
            <span>Mute</span>
          </span>
          <span className="kb-row">
            <Kbd tone="overlay" keys={['C']} />
            <span>Subtitles</span>
          </span>
        </div>
      </Demo>
    </Section>
    <Section
      title="Plain"
      note="The plain look drops the caps for the quieter symbols a menu shows, as Dropdown and ContextMenu items now do. There the keys are hidden from screen readers and the item states its shortcut in aria-keyshortcuts instead, so its name stays just its words."
    >
      <Demo title="As in a menu" wide>
        <div className="kb-menu">
          <span>Rename</span>
          <Kbd look="plain" keys="⌘R" />
          <span>Duplicate</span>
          <Kbd look="plain" keys="⌘D" />
          <span>Move to trash</span>
          <Kbd look="plain" keys="⌘⌫" />
        </div>
      </Demo>
    </Section>
  </>
);
KbdPage.displayName = 'KbdPage';

export { KbdPage };
