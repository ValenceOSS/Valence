const DECLARATION = /^<\?xml[^>]*\?>\s*/u;

/**
 * Writes the `addons.xml` a Kodi repository serves, listing each add-on it offers by its `addon.xml`.
 *
 * @param addOns - Each add-on's filled-in `addon.xml`.
 * @returns The index's text.
 */
const addOnIndexOf = (addOns: readonly string[]): string =>
  [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<addons>',
    ...addOns.map((addOn) => addOn.replace(DECLARATION, '').trimEnd()),
    '</addons>',
    '',
  ].join('\n');

export { addOnIndexOf };
