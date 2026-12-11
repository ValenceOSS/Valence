import { Hono } from 'hono';
import {
  QualityProfileChangeSchema,
  QualityProfileDraftSchema,
  ProfileOrderSchema,
} from '@ValenceContracts/schemas/QualityProfile';
import { readBody } from '@ValenceRequests/readBody';
import type { ProfileService } from '@ValenceRequests/profiles/createProfileService';
import { refuse } from '@ValenceI18n/refuse';

const NO_SUCH_PROFILE = refuse('error.common.noSuchProfile');

/**
 * The quality profiles, as routes under `/api`: listing, adding, changing, putting in order and
 * removing them. Music has one profile, which every music request uses, so a second is refused.
 *
 * @param profiles - The profiles.
 * @returns The routes.
 */
const createProfileRoutes = (profiles: ProfileService) => {
  const routes = new Hono();

  routes.get('/profiles', async (context) => context.json(await profiles.list()));

  const hasOtherMusic = async (id: string | null) =>
    (await profiles.list()).some((profile) => profile.kind === 'music' && profile.id !== id);

  routes.post('/profiles', async (context) => {
    const draft = await readBody(context.req.raw, QualityProfileDraftSchema);

    if (draft === null) {
      return context.json(refuse('error.profile.thatIsNotAProfile'), 400);
    }

    return draft.kind === 'music' && (await hasOtherMusic(null))
      ? context.json(refuse('error.profile.musicHasOneProfile'), 409)
      : context.json(await profiles.add(draft), 201);
  });

  routes.put('/profiles/order', async (context) => {
    const order = await readBody(context.req.raw, ProfileOrderSchema);

    return order === null
      ? context.json(refuse('error.profile.sayWhichOrderToPut'), 400)
      : context.json(await profiles.reorder(order.ids));
  });

  routes.patch('/profiles/:id', async (context) => {
    const change = await readBody(context.req.raw, QualityProfileChangeSchema);

    if (change === null) {
      return context.json(refuse('error.profile.thatIsNotAChangeTo'), 400);
    }

    if (change.kind === 'music' && (await hasOtherMusic(context.req.param('id')))) {
      return context.json(refuse('error.profile.musicHasOneProfile'), 409);
    }

    const changed = await profiles.change(context.req.param('id'), change);

    return changed === null ? context.json(NO_SUCH_PROFILE, 404) : context.json(changed);
  });

  routes.delete('/profiles/:id', async (context) =>
    (await profiles.remove(context.req.param('id')))
      ? context.body(null, 204)
      : context.json(NO_SUCH_PROFILE, 404),
  );

  return routes;
};

export { createProfileRoutes };
