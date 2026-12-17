import { useEffect } from 'react';

type Limits = {
  allow?: RegExp | undefined;
  min?: number | string | undefined;
  max?: number | string | undefined;
};

const setValue = (el: HTMLInputElement, value: string) => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(el, value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
};

/** Keeps an input to what it may hold: characters outside allow never arrive, a number never passes max, and one below min is raised to it on leaving. */
const useRestrict = (el: HTMLInputElement | null, { allow, min, max }: Limits) => {
  useEffect(() => {
    if (el === null || (allow === undefined && min === undefined && max === undefined))
      return undefined;
    const lo = min === undefined ? undefined : Number(min);
    const hi = max === undefined ? undefined : Number(max);
    let last = el.value;
    const fits = (v: string) => {
      if (allow !== undefined && !allow.test(v)) return false;
      if (v === '' || v === '-' || v === '.' || v === '-.')
        return lo === undefined || lo < 0 || !v.startsWith('-');
      const n = Number(v);
      if (Number.isNaN(n)) return lo === undefined && hi === undefined;
      if (hi !== undefined && n > hi) return false;
      if (lo !== undefined && lo >= 0 && n < 0) return false;
      return true;
    };
    const onInput = () => {
      if (fits(el.value)) {
        last = el.value;
        return;
      }
      el.value = last;
    };
    const onBlur = () => {
      if (lo === undefined || el.value === '') return;
      const n = Number(el.value);
      if (!Number.isNaN(n) && n < lo) {
        setValue(el, String(lo));
        last = el.value;
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (el.type !== 'number' || e.metaKey || e.ctrlKey) return;
      if (
        e.key === 'e' ||
        e.key === 'E' ||
        e.key === '+' ||
        (e.key === '-' && lo !== undefined && lo >= 0)
      )
        e.preventDefault();
    };
    el.addEventListener('keydown', onKey);
    el.addEventListener('input', onInput);
    el.addEventListener('blur', onBlur);
    return () => {
      el.removeEventListener('keydown', onKey);
      el.removeEventListener('input', onInput);
      el.removeEventListener('blur', onBlur);
    };
  }, [el, allow, min, max]);
};

export { useRestrict };
