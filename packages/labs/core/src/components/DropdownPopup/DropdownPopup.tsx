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
import { closeAt } from '@ValenceLabs/core/animations/closeAt';
import { closeMorph } from '@ValenceLabs/core/animations/closeMorph';
import { openAt } from '@ValenceLabs/core/animations/openAt';
import { openMorph } from '@ValenceLabs/core/animations/openMorph';
import { subClose } from '@ValenceLabs/core/animations/subClose';
import { subOpen } from '@ValenceLabs/core/animations/subOpen';

const ParentPopup = createContext('');
import { useSteadyAnchor } from '@ValenceLabs/core/components/Dropdown/useSteadyAnchor';
import { useHighlightPill } from '@ValenceLabs/core/components/Dropdown/useHighlightPill';
import { eventKey } from '@ValenceLabs/core/components/Dropdown/eventKey';
import '@ValenceLabs/core/components/Dropdown/dropdown.css';
import { dropdownHighlightStyles } from '@ValenceLabs/core/components/Dropdown/dropdownHighlightStyles';
import { dropdownPopupStyles } from '@ValenceLabs/core/components/Dropdown/dropdownPopupStyles';
import { dropdownPositionerStyles } from '@ValenceLabs/core/components/Dropdown/dropdownPositionerStyles';
import { usePortalContainer } from '@ValenceLabs/core/functions/usePortalContainer';

type DropdownPopupProps = {
  children: ReactNode;
  side?: 'top' | 'bottom' | 'inline-start' | 'inline-end' | undefined;
  align?: 'start' | 'center' | 'end' | undefined;
  label?: string | undefined;
  maxHeight?: number | undefined;
};

const DropdownPopup = ({ children, side, align, label, maxHeight }: DropdownPopupProps) => {
  const home = usePortalContainer();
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
        el.style.setProperty('overflow-y', 'hidden');
        const settle = () => el.style.removeProperty('overflow-y');
        if (nested) subOpen(el, tr, parent);
        else if (point) {
          const p = at();
          openAt(el, p.x, p.y);
        } else openMorph(el, tr);
        const moving = el.getAnimations({ subtree: true }).map((a) => a.finished);
        Promise.all(moving).then(settle, settle);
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
    <Menu.Portal container={home}>
      <Positioner
        className={dropdownPositionerStyles()}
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
          className={dropdownPopupStyles()}
          style={{
            maxHeight:
              maxHeight === undefined
                ? 'var(--available-height)'
                : `min(${maxHeight.toString()}px, var(--available-height))`,
          }}
          aria-label={label}
          data-popup-id={id}
          data-parent={nested ? parent : undefined}
        >
          <ParentPopup.Provider value={id}>{children}</ParentPopup.Provider>
          <span ref={pill} className={dropdownHighlightStyles()} aria-hidden="true" />
        </Menu.Popup>
      </Positioner>
    </Menu.Portal>
  );
};
DropdownPopup.displayName = 'DropdownPopup';

export { DropdownPopup };
