import { TITLE_TABS } from '@ValenceScreens/components/AdminArea/components/MediaPanel/TITLE_TABS';
import {
  createRootRoute,
  createRoute,
  createRouter,
  lazyRouteComponent,
  redirect,
} from '@tanstack/react-router';
import { z } from 'zod';
import { TITLE_SHOWS, TITLE_SORTS } from '@ValenceContracts/schemas/TitleList';
import { ObservabilitySearchSchema } from '@ValenceClient/admin/ObservabilitySearchSchema';
import { CatalogueTabSchema } from '@ValenceContracts/schemas/AdminCatalogue';
import { readSearch } from '@ValenceClient/navigation/readSearch';
import { ValenceRoot } from '@ValenceScreens/components/ValenceRoot/ValenceRoot';
import { SignedIn } from '@ValenceScreens/components/SignedIn/SignedIn';
import { ValenceShell } from '@ValenceScreens/components/ValenceShell/ValenceShell';
import { HomePage } from '@ValenceScreens/components/HomePage/HomePage';
import { scrollKeysByVisit } from '@ValenceScreens/routes/scrollKeysByVisit';
import { restoresScrollBetweenPages } from '@ValenceScreens/routes/restoresScrollBetweenPages';
import { PageProblem } from '@ValenceScreens/components/PageProblem/PageProblem';
import { PageNotFound } from '@ValenceScreens/components/PageNotFound/PageNotFound';
import { say } from '@ValenceI18n/say';

const SharePage = lazyRouteComponent(
  async () => import('@ValenceScreens/components/SharePage/SharePage'),
  'SharePage',
);

const WelcomePage = lazyRouteComponent(
  async () => import('@ValenceScreens/components/WelcomePage/WelcomePage'),
  'WelcomePage',
);

const WatchPage = lazyRouteComponent(
  async () => import('@ValenceScreens/components/WatchPage/WatchPage'),
  'WatchPage',
);

const BrowsePage = lazyRouteComponent(
  async () => import('@ValenceScreens/components/BrowsePage/BrowsePage'),
  'BrowsePage',
);

const BooksPage = lazyRouteComponent(
  async () => import('@ValenceScreens/components/BooksPage/BooksPage'),
  'BooksPage',
);

const KeptPlayerPage = lazyRouteComponent(
  async () => import('@ValenceScreens/components/KeptPlayerPage/KeptPlayerPage'),
  'KeptPlayerPage',
);

const ReadPage = lazyRouteComponent(
  async () => import('@ValenceScreens/components/ReadPage/ReadPage'),
  'ReadPage',
);

const MusicPage = lazyRouteComponent(
  async () => import('@ValenceScreens/components/MusicPage/MusicPage'),
  'MusicPage',
);

const RequestsPage = lazyRouteComponent(
  async () => import('@ValenceScreens/components/RequestsPage/RequestsPage'),
  'RequestsPage',
);

const CalendarPage = lazyRouteComponent(
  async () => import('@ValenceScreens/components/CalendarPage/CalendarPage'),
  'CalendarPage',
);

const LiveTvPage = lazyRouteComponent(
  async () => import('@ValenceScreens/components/LiveTvPage/LiveTvPage'),
  'LiveTvPage',
);

const AdminPage = lazyRouteComponent(
  async () => import('@ValenceScreens/components/AdminPage/AdminPage'),
  'AdminPage',
);

const DeviceApproval = lazyRouteComponent(
  async () => import('@ValenceScreens/components/DeviceApproval/DeviceApproval'),
  'DeviceApproval',
);

const PhoneSignIn = lazyRouteComponent(
  async () => import('@ValenceScreens/components/PhoneSignIn/PhoneSignIn'),
  'PhoneSignIn',
);

const ResetPasswordPage = lazyRouteComponent(
  async () => import('@ValenceScreens/components/ResetPasswordPage/ResetPasswordPage'),
  'ResetPasswordPage',
);

const BROWSABLE = ['/shows', '/films', '/new', '/favourites'] as const;

const ADMIN_DEFAULT_PANEL = 'overview';

const adminSearch = z.object({
  job: z.string().optional(),
  folder: z.string().optional(),
  tab: CatalogueTabSchema.optional().catch(undefined),
  title: z.string().optional(),
  media: z.string().optional(),
  titleTab: z.enum(TITLE_TABS).optional().catch(undefined),
  mediaView: z.enum(['titles', 'folders']).optional().catch(undefined),
  season: z.coerce.number().int().nonnegative().optional().catch(undefined),
  episode: z.string().optional(),
  part: z.enum(['season']).optional().catch(undefined),
  library: z.string().optional().catch(undefined),
  find: z.string().optional().catch(undefined),
  quick: z.enum(TITLE_SHOWS).optional().catch(undefined),
  order: z.enum(TITLE_SORTS).optional().catch(undefined),
  desc: z.boolean().optional().catch(undefined),
  filter: z.array(z.string()).optional().catch(undefined),
  webhook: z.string().optional(),
  server: z.string().optional(),
  ...ObservabilitySearchSchema.shape,
});

const resetSearch = z.object({
  token: z.string().optional().catch(undefined),
  error: z.string().optional().catch(undefined),
});

const phoneSearch = z.object({
  challenge: z.string().optional(),
  profile: z.string().optional(),
  port: z.coerce.number().int().min(1024).max(65535).optional().catch(undefined),
});

/**
 * Builds the router: every address Valence serves, what it carries, and what is drawn there.
 *
 * Three layers, because three things have different lifetimes. The root decides which application
 * this is — the ordinary one or the small offline one — and then whether this server has been set up
 * at all. Inside it, everything but a share link, a reset link and a setup link is behind the way
 * in, and that layer holds what the pages share — who is watching, what has been seen, the watch
 * party. Inside that again, the sections sit in the chrome, so moving between them changes the page
 * and leaves the dock, the dialogs and the player alone.
 *
 * Everything but the home page is loaded when it is first asked for, so an account that never opens
 * the admin page never downloads it. A page that throws draws its own apology rather than taking the
 * application with it, and the browser is left to put the scroll back where it was.
 *
 * @param title - What this instance is called.
 * @returns The router, ready to hand to a provider.
 */
const buildRouter = (title = say('common.valence')) => {
  const root = createRootRoute({ component: () => <ValenceRoot initialTitle={title} /> });

  const carries = { validateSearch: readSearch };

  const share = createRoute({
    getParentRoute: () => root,
    path: '/share/$token',
    component: Object.assign(() => <SharePage name={title} />, {
      preload: async () => SharePage.preload?.(),
    }),
    ...carries,
  });

  const reset = createRoute({
    getParentRoute: () => root,
    path: '/reset-password',
    component: Object.assign(() => <ResetPasswordPage name={title} />, {
      preload: async () => ResetPasswordPage.preload?.(),
    }),
    validateSearch: resetSearch,
  });

  const welcome = createRoute({
    getParentRoute: () => root,
    path: '/welcome/$token',
    component: Object.assign(() => <WelcomePage name={title} />, {
      preload: async () => WelcomePage.preload?.(),
    }),
  });

  const signedIn = createRoute({
    getParentRoute: () => root,
    id: 'signed-in',
    component: () => <SignedIn title={title} />,
  });

  const watch = createRoute({
    getParentRoute: () => signedIn,
    path: '/watch/$mediaId',
    component: WatchPage,
    ...carries,
  });

  const kept = createRoute({
    getParentRoute: () => signedIn,
    path: '/kept/$downloadId',
    component: KeptPlayerPage,
  });

  const read = createRoute({
    getParentRoute: () => signedIn,
    path: '/read/$bookId',
    component: ReadPage,
    ...carries,
  });

  const adminIndex = createRoute({
    getParentRoute: () => signedIn,
    path: '/admin',
    beforeLoad: () => {
      redirect({
        to: '/admin/$panel',
        params: { panel: ADMIN_DEFAULT_PANEL },
        replace: true,
        throw: true,
      });
    },
  });

  const admin = createRoute({
    getParentRoute: () => signedIn,
    path: '/admin/$panel',
    component: AdminPage,
    validateSearch: adminSearch,
  });

  const device = createRoute({
    getParentRoute: () => signedIn,
    path: '/device',
    component: Object.assign(() => <DeviceApproval name={title} />, {
      preload: async () => DeviceApproval.preload?.(),
    }),
  });

  const phone = createRoute({
    getParentRoute: () => signedIn,
    path: '/phone-sign-in',
    component: Object.assign(() => <PhoneSignIn name={title} />, {
      preload: async () => PhoneSignIn.preload?.(),
    }),
    validateSearch: phoneSearch,
  });

  const shell = createRoute({
    getParentRoute: () => signedIn,
    id: 'shell',
    component: ValenceShell,
  });

  const sections = [
    createRoute({ getParentRoute: () => shell, path: '/', component: HomePage, ...carries }),
    createRoute({ getParentRoute: () => shell, path: '/read', component: BooksPage, ...carries }),
    createRoute({ getParentRoute: () => shell, path: '/audio', component: MusicPage, ...carries }),
    createRoute({
      getParentRoute: () => shell,
      path: '/music',
      beforeLoad: ({ location }) => {
        redirect({
          href: location.href.replace(/^\/music/u, '/audio'),
          replace: true,
          throw: true,
        });
      },
    }),
    createRoute({
      getParentRoute: () => shell,
      path: '/requests',
      component: RequestsPage,
      ...carries,
    }),
    createRoute({
      getParentRoute: () => shell,
      path: '/live',
      component: LiveTvPage,
      ...carries,
    }),
    createRoute({
      getParentRoute: () => shell,
      path: '/calendar',
      component: CalendarPage,
      ...carries,
    }),
    createRoute({
      getParentRoute: () => shell,
      path: '/search',
      beforeLoad: ({ location }) => {
        const query = new URLSearchParams(location.searchStr);

        query.set('search', 'open');
        redirect({ href: `/?${query.toString()}`, replace: true, throw: true });
      },
    }),
    ...BROWSABLE.map((path) =>
      createRoute({ getParentRoute: () => shell, path, component: BrowsePage, ...carries }),
    ),
    createRoute({ getParentRoute: () => shell, path: '/$', component: PageNotFound, ...carries }),
  ];

  const scrollKeyOfVisit = scrollKeysByVisit();

  return createRouter({
    routeTree: root.addChildren([
      share,
      welcome,
      reset,
      signedIn.addChildren([
        watch,
        kept,
        read,
        adminIndex,
        admin,
        device,
        phone,
        shell.addChildren(sections),
      ]),
    ]),
    defaultErrorComponent: PageProblem,
    defaultNotFoundComponent: PageNotFound,
    scrollRestoration: restoresScrollBetweenPages(scrollKeyOfVisit),
    getScrollRestorationKey: scrollKeyOfVisit,
    scrollToTopSelectors: ['body'],
  });
};

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof buildRouter>;
  }
}

export { buildRouter };
