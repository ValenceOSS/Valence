/** The items inside a popup, leaving out its highlight pill. */
const contentOf = (el: HTMLElement) =>
  [...el.children].filter(
    (c): c is HTMLElement => c instanceof HTMLElement && !c.classList.contains('dd-hl'),
  );

export { contentOf };
