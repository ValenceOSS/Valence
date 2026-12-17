import { useEffect, useState, type RefObject } from 'react';

/** Tells whether a scrolling box has more above or below, so its edges can fade into what's hidden. */
const useEdgeFade = (box: RefObject<HTMLElement | null>) => {
  const [edges, setEdges] = useState({ above: false, below: false });
  useEffect(() => {
    const el = box.current;
    if (el === null) return;
    const measure = () => {
      const next = {
        above: el.scrollTop > 1,
        below: el.scrollTop + el.clientHeight < el.scrollHeight - 1,
      };
      setEdges((was) => (was.above === next.above && was.below === next.below ? was : next));
    };
    measure();
    const sizes = new ResizeObserver(measure);
    sizes.observe(el);
    [...el.children].forEach((child) => sizes.observe(child));
    el.addEventListener('scroll', measure, { passive: true });
    return () => {
      sizes.disconnect();
      el.removeEventListener('scroll', measure);
    };
  }, [box]);
  return edges;
};

export { useEdgeFade };
