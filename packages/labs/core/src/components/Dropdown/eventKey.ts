/** A key press written the way a shortcut is, such as mod+shift+s, for matching against a menu item's shortcut. */
const eventKey = (
  e:
    | KeyboardEvent
    | { key: string; metaKey: boolean; ctrlKey: boolean; altKey: boolean; shiftKey: boolean },
) => {
  const key = e.key.toLowerCase();
  return `${e.metaKey || e.ctrlKey ? 'mod+' : ''}${e.altKey ? 'alt+' : ''}${e.shiftKey && key.length > 1 ? 'shift+' : ''}${key}`;
};

export { eventKey };
