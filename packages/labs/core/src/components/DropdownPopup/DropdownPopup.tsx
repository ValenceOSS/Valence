import { ContextMenu } from '@base-ui/react/context-menu';
import { Menu } from '@base-ui/react/menu';
import {
  createContext,
  useContext,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useDropdown } from '@ValenceLabs/core/components/Dropdown/useDropdown';
import { closeAt } from '@ValenceLabs/core/components/Dropdown/closeAt';
import { closeMorph } from '@ValenceLabs/core/components/Dropdown/closeMorph';
import { openAt } from '@ValenceLabs/core/components/Dropdown/openAt';
import { openMorph } from '@ValenceLabs/core/components/Dropdown/openMorph';
import { subClose } from '@ValenceLabs/core/components/Dropdown/subClose';
import { subOpen } from '@ValenceLabs/core/components/Dropdown/subOpen';

const ParentPopup = createContext('');
import { useSteadyAnchor } from '@ValenceLabs/core/components/Dropdown/useSteadyAnchor';
import { useHighlightPill } from '@ValenceLabs/core/components/Dropdown/useHighlightPill';
import { eventKey } from '@ValenceLabs/core/components/Dropdown/eventKey';
import '@ValenceLabs/core/components/Dropdown/dropdown.css';

type DropdownPopupProps = {
  children: ReactNode;
  side?: 'top' | 'bottom' | 'inline-start' | 'inline-end' | undefined;
  align?: 'start' | 'center' | 'end' | undefined;
  label?: string | undefined;
};

const DropdownPopup = ({ children, side, align, label }: DropdownPopupProps) => {
  const { open, trigger, nested, point } = useDropdown();
  const id = useId();
  const parent = useContext(ParentPopup);
  const [el, setEl] = useState<HTMLDivElement | null>(null);
  const pill = useRef<HTMLSpanElement | null>(null);
  const opened = useRef(false);
  const steady = useSteadyAnchor(trigger);
  useHighlightPill(el, pill);
  useLayoutEffect(() => {
    const at = () => {
      const p = point?.current;
      if (p) return p;
      const r = trigger.current?.getBoundingClientRect();
      return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: 0, y: 0 };
    };
    const tr = trigger.current;
    if (!el || !tr) return undefined;
    if (open) {
      if (opened.current) return undefined;
      opened.current = true;
      if (!nested && !point) tr.setAttribute('data-anchor', '');
      el.style.setProperty('opacity', '0');
      requestAnimationFrame(() => {
        el.style.removeProperty('opacity');
        if (!opened.current) return;
        if (nested) subOpen(el, tr, parent);
        else if (point) {
          const p = at();
          openAt(el, p.x, p.y);
        } else openMorph(el, tr);
      });
      return undefined;
    }
    if (!opened.current) return undefined;
    opened.current = false;
    const p = at();
    const anim = nested ? subClose(el, parent) : point ? closeAt(el, p.x, p.y) : closeMorph(el, tr);
    anim.finished.then(
      () => tr.removeAttribute('data-anchor'),
      () => undefined,
    );
    return undefined;
  }, [open, el, trigger, nested, parent, point]);
  useLayoutEffect(() => () => trigger.current?.removeAttribute('data-anchor'), [trigger]);
  const Positioner = point && !nested ? ContextMenu.Positioner : Menu.Positioner;
  return (
    <Menu.Portal>
      <Positioner
        className="dd-pos"
        {...(point && !nested
          ? {}
          : {
              anchor: steady,
              side: side ?? (nested ? 'inline-end' : 'bottom'),
              align: align ?? (nested ? 'start' : 'end'),
              sideOffset: nested ? 12 : 6,
              alignOffset: nested ? -6 : 0,
            })}
      >
        <Menu.Popup
          ref={setEl}
          onKeyDownCapture={(e) => {
            const combo = eventKey(e);
            if (combo === 'enter' || combo === ' ') return;
            const hit = [...(el?.querySelectorAll<HTMLElement>('[data-shortcut]') ?? [])].find(
              (x) =>
                x.closest('.dd-popup') === el &&
                x.dataset.shortcut === combo &&
                !x.hasAttribute('data-disabled'),
            );
            if (!hit) return;
            e.preventDefault();
            e.stopPropagation();
            hit.click();
          }}
          className="dd-popup"
          aria-label={label}
          data-popup-id={id}
          data-parent={nested ? parent : undefined}
        >
          <ParentPopup.Provider value={id}>{children}</ParentPopup.Provider>
          <span ref={pill} className="dd-hl" aria-hidden="true" />
        </Menu.Popup>
      </Positioner>
    </Menu.Portal>
  );
};
DropdownPopup.displayName = 'DropdownPopup';

export { DropdownPopup };
