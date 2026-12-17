const eventKey = (
  e:
    | KeyboardEvent
    | { key: string; metaKey: boolean; ctrlKey: boolean; altKey: boolean; shiftKey: boolean },
) => {
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key.toLowerCase();
  return `${e.metaKey || e.ctrlKey ? 'mod+' : ''}${e.altKey ? 'alt+' : ''}${e.shiftKey && key.length > 1 ? 'shift+' : ''}${key}`;
};

export { eventKey };
