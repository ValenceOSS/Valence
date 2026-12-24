import { useLayoutEffect, type RefObject } from 'react';

/** Slides one pill under whichever item of a menu is highlighted, hiding it a moment after nothing is. An item that lights itself, such as a profile tile, is left to do so. */
const useHighlightPill = (el: HTMLElement | null, pill: RefObject<HTMLElement | null>) => {
  useLayoutEffect(() => {
    const hl = pill.current;
    if (!el || !hl) return undefined;
    let hide = 0;
    const place = () => {
      const found = [...el.querySelectorAll<HTMLElement>('[data-highlighted]')].find(
        (x) =>
          x.closest('.dd-popup') === el &&
          !x.hasAttribute('data-disabled') &&
          !x.hasAttribute('data-own-highlight'),
      );
      const away =
        document.activeElement instanceof HTMLElement &&
        !el.contains(document.activeElement) &&
        document.activeElement.closest('.dd-popup') !== null;
      const waiting = el.hasAttribute('data-pointer-open');
      const item =
        found && !waiting && !(away && found.hasAttribute('data-popup-open')) ? found : undefined;
      if (!item) {
        window.clearTimeout(hide);
        hide = window.setTimeout(() => hl.removeAttribute('data-on'), 90);
        return;
      }
      window.clearTimeout(hide);
      const fresh = !hl.hasAttribute('data-on');
      if (fresh) hl.style.setProperty('transition', 'none');
      let x = 0;
      let y = 0;
      for (
        let n: HTMLElement | null = item;
        n !== null && n !== el;
        n = n.offsetParent instanceof HTMLElement ? n.offsetParent : null
      ) {
        x += n.offsetLeft;
        y += n.offsetTop;
      }
      hl.style.setProperty('width', `${item.offsetWidth}px`);
      hl.style.setProperty('height', `${item.offsetHeight}px`);
      hl.style.setProperty('transform', `translate(${x}px, ${y}px)`);
      hl.dataset.tone = item.dataset.tone ?? '';
      hl.setAttribute('data-on', '');
      if (fresh) {
        void hl.offsetWidth;
        hl.style.removeProperty('transition');
      }
    };
    const intent = () => {
      if (!el.hasAttribute('data-pointer-open')) return;
      el.removeAttribute('data-pointer-open');
      place();
    };
    el.addEventListener('pointermove', intent);
    el.addEventListener('keydown', intent);
    const resize = new ResizeObserver(() => {
      if (hl.hasAttribute('data-on')) place();
    });
    resize.observe(el);
    const watch = new MutationObserver(place);
    watch.observe(el, {
      attributes: true,
      subtree: true,
      attributeFilter: ['data-highlighted', 'data-popup-open'],
    });
    document.addEventListener('focusin', place);
    return () => {
      watch.disconnect();
      resize.disconnect();
      document.removeEventListener('focusin', place);
      el.removeEventListener('pointermove', intent);
      el.removeEventListener('keydown', intent);
      window.clearTimeout(hide);
    };
  }, [el, pill]);
};

export { useHighlightPill };
