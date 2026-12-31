/** How round to clip a menu partway through growing: its own corner, eased down because a clip's circular corner cuts deeper than the menu's squircle. */
const cornerOf = (el: HTMLElement) =>
  (Number.parseFloat(getComputedStyle(el).borderTopLeftRadius) || 14) * 0.6;

export { cornerOf };
