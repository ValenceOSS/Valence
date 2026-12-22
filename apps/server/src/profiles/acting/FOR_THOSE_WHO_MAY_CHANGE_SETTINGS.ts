const FOR_THOSE_WHO_MAY_CHANGE_SETTINGS: readonly { method: string; path: RegExp }[] = [
  { method: 'PATCH', path: /^\/api\/profiles\/[^/]+$/u },
  { method: 'PUT', path: /^\/api\/profiles\/[^/]+\/pin$/u },
  { method: 'PUT', path: /^\/api\/profiles\/[^/]+\/photo$/u },
  { method: 'PATCH', path: /^\/api\/home-preferences$/u },
  { method: 'PATCH', path: /^\/api\/music\/preferences$/u },
  { method: 'PUT', path: /^\/api\/notifications\/preferences$/u },
  { method: 'PUT', path: /^\/api\/(?:media|series|libraries)\/[^/]+\/hidden$/u },
  { method: 'DELETE', path: /^\/api\/(?:media|series|libraries)\/[^/]+\/hidden$/u },
  { method: 'PUT', path: /^\/api\/plugins\/[^/]+\/home-rows\/[^/]+$/u },
  { method: 'PUT', path: /^\/api\/books\/discover\/hidden$/u },
  { method: 'DELETE', path: /^\/api\/books\/discover\/hidden\/[^/]+\/[^/]+$/u },
];

export { FOR_THOSE_WHO_MAY_CHANGE_SETTINGS };
