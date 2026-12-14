import { DEMO_URL } from '@ValenceLanding/content/DEMO_URL';
import { DOCS_URL } from '@ValenceLanding/content/DOCS_URL';

const HOME_STARTS = [
  {
    id: 'install',
    label: 'Get started',
    go: (isStill: boolean) => {
      document
        .getElementById('download')
        ?.scrollIntoView({ behavior: isStill ? 'auto' : 'smooth' });
    },
  },
  {
    id: 'docs',
    label: 'Read the docs',
    go: () => {
      window.location.assign(`${DOCS_URL}/start/quick-start`);
    },
  },
  {
    id: 'demo',
    label: 'Try the demo',
    go: () => {
      window.location.assign(DEMO_URL);
    },
  },
] as const;

export { HOME_STARTS };
