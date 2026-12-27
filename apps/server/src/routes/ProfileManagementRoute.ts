import { ProfileControlsChangeSchema } from '@ValenceContracts/schemas/ProfileControls';
import { AllowPluginSchema, ProfilePluginsSchema } from '@ValenceContracts/schemas/ProfilePlugins';
import { createRoute, z } from '@hono/zod-openapi';
import { RefusalSchema } from '@ValenceContracts/schemas/Refusal';
import {
  AgeExceptionListSchema,
  SetExceptionSchema,
} from '@ValenceContracts/schemas/LibraryAccess';
import {
  ViewerProfileSchema,
  ViewerProfileRequestSchema,
  ViewerProfileListSchema,
} from '@ValenceContracts/schemas/ViewerProfile';
import {
  ChooseProfileSchema,
  ProfileChoiceRefusalSchema,
  ProfilePinChangeSchema,
} from '@ValenceContracts/schemas/ProfilePin';
import {
  MayRequestSchema,
  ProfileCeilingRequestSchema,
  ProfileLibrariesSchema,
} from '@ValenceContracts/schemas/ProfileLibraries';
import {
  MoreTimeSchema,
  MoreTimeWithPinSchema,
  ProfileScreenTimeSchema,
  ScreenTimeRulesSchema,
  ScreenTimeStandingSchema,
} from '@ValenceContracts/schemas/ScreenTime';

const ManagementError = RefusalSchema.openapi('ProfileManagementError');

const refusals = {
  400: {
    description: 'That could not be read',
    content: { 'application/json': { schema: ManagementError } },
  },
  401: {
    description: 'Not signed in',
    content: { 'application/json': { schema: ManagementError } },
  },
  403: {
    description: 'Only the account’s owner, or an administrator, may do that',
    content: { 'application/json': { schema: ManagementError } },
  },
  404: {
    description: 'No such profile on this account',
    content: { 'application/json': { schema: ManagementError } },
  },
  409: {
    description: 'Not to the owner’s profile, or not without a PIN',
    content: { 'application/json': { schema: ManagementError } },
  },
  429: {
    description: 'Too many wrong PINs for now',
    content: { 'application/json': { schema: ManagementError } },
  },
};

/**
 * Describes the routes that manage the profiles on one account, at whichever address they are
 * reached: the account's own, for its owner and each profile acting for itself, or an
 * administrator's, for any account.
 *
 * @param base - Where the account's profiles are listed.
 * @param tag - Which part of the reference they belong to.
 * @param shape - What else the address names.
 * @returns The routes.
 */
const profileManagementRoutes = <Shape extends z.ZodRawShape>(
  base: string,
  tag: string,
  shape: Shape,
) => {
  const account = z.object(shape);
  const one = z.object({ ...shape, profileId: z.string().uuid() });
  const shelf = z.object({ ...shape, profileId: z.string().uuid(), libraryId: z.string().min(1) });
  const title = z.object({
    ...shape,
    profileId: z.string().uuid(),
    kind: z.enum(['item', 'series']),
    subjectId: z.string().uuid(),
  });

  return {
    list: createRoute({
      method: 'get',
      path: base,
      tags: [tag],
      summary: 'List the profiles on an account',
      request: { params: account },
      responses: {
        200: {
          description: 'The profiles',
          content: { 'application/json': { schema: ViewerProfileListSchema } },
        },
        ...refusals,
      },
    }),
    create: createRoute({
      method: 'post',
      path: base,
      tags: [tag],
      summary: 'Add a profile to an account',
      request: {
        params: account,
        body: { content: { 'application/json': { schema: ViewerProfileRequestSchema } } },
      },
      responses: {
        201: {
          description: 'The profile that was added',
          content: { 'application/json': { schema: ViewerProfileSchema } },
        },
        ...refusals,
      },
    }),
    update: createRoute({
      method: 'patch',
      path: `${base}/{profileId}`,
      tags: [tag],
      summary: 'Rename or recolour a profile',
      request: {
        params: one,
        body: { content: { 'application/json': { schema: ViewerProfileRequestSchema } } },
      },
      responses: { 204: { description: 'Changed' }, ...refusals },
    }),
    remove: createRoute({
      method: 'delete',
      path: `${base}/{profileId}`,
      tags: [tag],
      summary: 'Remove a profile, and everything it watched',
      request: { params: one },
      responses: { 204: { description: 'Removed' }, ...refusals },
    }),
    pin: createRoute({
      method: 'put',
      path: `${base}/{profileId}/pin`,
      tags: [tag],
      summary: 'Set, change or remove the PIN a profile is chosen with',
      request: {
        params: one,
        body: { content: { 'application/json': { schema: ProfilePinChangeSchema } } },
      },
      responses: { 204: { description: 'Changed' }, ...refusals },
    }),
    mayRequest: createRoute({
      method: 'put',
      path: `${base}/{profileId}/may-request`,
      tags: [tag],
      summary: 'Let a profile ask for things, or stop it',
      request: {
        params: one,
        body: { content: { 'application/json': { schema: MayRequestSchema } } },
      },
      responses: { 204: { description: 'Changed' }, ...refusals },
    }),
    controls: createRoute({
      method: 'patch',
      path: `${base}/{profileId}/controls`,
      tags: [tag],
      summary: 'Make a profile a kids’ one, or change what it may do',
      request: {
        params: one,
        body: { content: { 'application/json': { schema: ProfileControlsChangeSchema } } },
      },
      responses: { 204: { description: 'Changed' }, ...refusals },
    }),
    owner: createRoute({
      method: 'post',
      path: `${base}/{profileId}/owner`,
      tags: [tag],
      summary: 'Make a profile the account’s owner',
      request: { params: one },
      responses: { 204: { description: 'Handed over' }, ...refusals },
    }),
    libraries: createRoute({
      method: 'get',
      path: `${base}/{profileId}/libraries`,
      tags: [tag],
      summary: 'What a profile may watch, within what its account may',
      request: { params: one },
      responses: {
        200: {
          description: 'Each library the account reaches, and the profile’s limits in it',
          content: { 'application/json': { schema: ProfileLibrariesSchema } },
        },
        ...refusals,
      },
    }),
    allowLibrary: createRoute({
      method: 'put',
      path: `${base}/{profileId}/libraries/{libraryId}`,
      tags: [tag],
      summary: 'Let a profile reach a library',
      request: { params: shelf },
      responses: { 204: { description: 'Allowed' }, ...refusals },
    }),
    refuseLibrary: createRoute({
      method: 'delete',
      path: `${base}/{profileId}/libraries/{libraryId}`,
      tags: [tag],
      summary: 'Keep a profile out of a library',
      request: { params: shelf },
      responses: { 204: { description: 'Refused' }, ...refusals },
    }),
    setCeiling: createRoute({
      method: 'put',
      path: `${base}/{profileId}/libraries/{libraryId}/ceiling`,
      tags: [tag],
      summary: 'Cap the age of what a profile sees in a library',
      request: {
        params: shelf,
        body: { content: { 'application/json': { schema: ProfileCeilingRequestSchema } } },
      },
      responses: { 204: { description: 'Capped' }, ...refusals },
    }),
    clearCeiling: createRoute({
      method: 'delete',
      path: `${base}/{profileId}/libraries/{libraryId}/ceiling`,
      tags: [tag],
      summary: 'Lift a profile’s age cap in a library',
      request: { params: shelf },
      responses: { 204: { description: 'Lifted' }, ...refusals },
    }),
    titles: createRoute({
      method: 'get',
      path: `${base}/{profileId}/titles`,
      tags: [tag],
      summary: 'The single titles allowed or denied a profile, whatever its age caps say',
      request: { params: one },
      responses: {
        200: {
          description: 'Each film, episode or series allowed or denied the profile, newest first',
          content: { 'application/json': { schema: AgeExceptionListSchema } },
        },
        ...refusals,
      },
    }),
    nameTitle: createRoute({
      method: 'put',
      path: `${base}/{profileId}/titles`,
      tags: [tag],
      summary: 'Allow or deny a profile one film, episode or series, whatever its age caps say',
      request: {
        params: one,
        body: { content: { 'application/json': { schema: SetExceptionSchema } } },
      },
      responses: { 204: { description: 'Set' }, ...refusals },
    }),
    forgetTitle: createRoute({
      method: 'delete',
      path: `${base}/{profileId}/titles/{kind}/{subjectId}`,
      tags: [tag],
      summary: 'Forget a single title allowed or denied a profile, leaving its age caps to decide',
      request: { params: title },
      responses: { 204: { description: 'Forgotten' }, ...refusals },
    }),
    plugins: createRoute({
      method: 'get',
      path: `${base}/{profileId}/plugins`,
      tags: [tag],
      summary: 'The plugins suitable for children, and which of them a child’s profile may use',
      request: { params: one },
      responses: {
        200: {
          description: 'Each plugin that says it is suitable for children',
          content: { 'application/json': { schema: ProfilePluginsSchema } },
        },
        ...refusals,
      },
    }),
    allowPlugin: createRoute({
      method: 'put',
      path: `${base}/{profileId}/plugins/{pluginId}`,
      tags: [tag],
      summary: 'Let a child’s profile use a plugin suitable for children, or turn it off for them',
      request: {
        params: z.object({ ...shape, profileId: z.string().uuid(), pluginId: z.string().min(1) }),
        body: { content: { 'application/json': { schema: AllowPluginSchema } } },
      },
      responses: { 204: { description: 'Changed' }, ...refusals },
    }),
    screenTime: createRoute({
      method: 'get',
      path: `${base}/{profileId}/screen-time`,
      tags: [tag],
      summary: 'A profile’s screen-time rules, where it stands today, and its last week',
      request: { params: one },
      responses: {
        200: {
          description: 'The profile’s screen time',
          content: { 'application/json': { schema: ProfileScreenTimeSchema } },
        },
        ...refusals,
      },
    }),
    setScreenTime: createRoute({
      method: 'put',
      path: `${base}/{profileId}/screen-time`,
      tags: [tag],
      summary: 'Set how long and until when a profile may watch, listen and read each day',
      request: {
        params: one,
        body: { content: { 'application/json': { schema: ScreenTimeRulesSchema } } },
      },
      responses: { 204: { description: 'Set' }, ...refusals },
    }),
    clearScreenTime: createRoute({
      method: 'delete',
      path: `${base}/{profileId}/screen-time`,
      tags: [tag],
      summary: 'Take away a profile’s screen-time rules',
      request: { params: one },
      responses: { 204: { description: 'Taken away' }, ...refusals },
    }),
    giveMoreTime: createRoute({
      method: 'post',
      path: `${base}/{profileId}/screen-time/more`,
      tags: [tag],
      summary: 'Give a profile more screen time today, or put its bedtime off',
      request: {
        params: one,
        body: { content: { 'application/json': { schema: MoreTimeSchema } } },
      },
      responses: { 204: { description: 'Given' }, ...refusals },
    }),
  };
};

const chooseProfileRoute = createRoute({
  method: 'post',
  path: '/api/profiles/{profileId}/choose',
  tags: ['Profiles'],
  summary: 'Choose who is watching on this device, with the profile’s PIN where it has one',
  description:
    'A profile with no PIN that needs one, because another profile on the account has parental controls, is chosen with the account’s `password`, and a `newPin` to give it where the app asks for one. Refused without them, it says it `needs` `newPinWithPassword` only where `understands` lists that; otherwise it says `pin`, which older apps answer through their forgotten-PIN step. With `isOnlyChecking`, it checks all of that, counting a wrong PIN or password as it always does, without choosing the profile or keeping a new PIN, so an app can let go of what the current profile was doing only once the choice will be taken.',
  request: {
    params: z.object({ profileId: z.string().uuid() }),
    body: {
      content: {
        'application/json': {
          schema: ChooseProfileSchema.extend({ password: z.string().min(1).max(200).optional() }),
        },
      },
    },
  },
  responses: {
    200: {
      description: 'The profile now acting for this device, or that would be where only checking',
      content: { 'application/json': { schema: ViewerProfileSchema } },
    },
    400: {
      description: 'A password was sent without a new PIN for a profile that has a PIN',
      content: { 'application/json': { schema: ProfileChoiceRefusalSchema } },
    },
    401: {
      description: 'The PIN is missing or wrong',
      content: { 'application/json': { schema: ProfileChoiceRefusalSchema } },
    },
    403: {
      description: 'An API key acts for its own profile',
      content: { 'application/json': { schema: ProfileChoiceRefusalSchema } },
    },
    404: {
      description: 'No such profile on this account',
      content: { 'application/json': { schema: ProfileChoiceRefusalSchema } },
    },
    409: {
      description: 'The owner needs a PIN first',
      content: { 'application/json': { schema: ProfileChoiceRefusalSchema } },
    },
    429: {
      description: 'Too many wrong PINs for now',
      content: { 'application/json': { schema: ProfileChoiceRefusalSchema } },
    },
  },
});

const forgetChosenProfileRoute = createRoute({
  method: 'delete',
  path: '/api/profiles/chosen',
  tags: ['Profiles'],
  summary: 'Lock this device’s profile, so somebody has to choose again',
  responses: {
    204: { description: 'Locked' },
    401: {
      description: 'Not signed in',
      content: { 'application/json': { schema: ManagementError } },
    },
  },
});

const ownScreenTimeRoute = createRoute({
  method: 'get',
  path: '/api/profiles/screen-time',
  tags: ['Profiles'],
  summary: 'Where the profile acting for this device stands with its screen time today',
  responses: {
    200: {
      description: 'Where it stands',
      content: { 'application/json': { schema: ScreenTimeStandingSchema } },
    },
    401: {
      description: 'Not signed in',
      content: { 'application/json': { schema: ManagementError } },
    },
    403: {
      description: 'Nobody has chosen who is watching',
      content: { 'application/json': { schema: ManagementError } },
    },
  },
});

const askForMoreTimeRoute = createRoute({
  method: 'post',
  path: '/api/profiles/screen-time/more',
  tags: ['Profiles'],
  summary: 'Ask for more screen time today, with the owner’s PIN',
  request: {
    body: { content: { 'application/json': { schema: MoreTimeWithPinSchema } } },
  },
  responses: {
    204: { description: 'Given' },
    401: {
      description: 'Not signed in, or the PIN is wrong',
      content: { 'application/json': { schema: ProfileChoiceRefusalSchema } },
    },
    403: {
      description: 'Nobody has chosen who is watching',
      content: { 'application/json': { schema: ProfileChoiceRefusalSchema } },
    },
    404: {
      description: 'No profile is acting for this device',
      content: { 'application/json': { schema: ProfileChoiceRefusalSchema } },
    },
    409: {
      description: 'The profile has no screen-time rules, or the owner has no PIN',
      content: { 'application/json': { schema: ProfileChoiceRefusalSchema } },
    },
    429: {
      description: 'Too many wrong PINs for now',
      content: { 'application/json': { schema: ProfileChoiceRefusalSchema } },
    },
  },
});

const ownProfileRoutes = profileManagementRoutes('/api/profiles', 'Profiles', {});

const accountProfileRoutes = profileManagementRoutes(
  '/api/admin/accounts/{userId}/profiles',
  'Admin',
  { userId: z.string().min(1) },
);

export {
  accountProfileRoutes,
  askForMoreTimeRoute,
  chooseProfileRoute,
  forgetChosenProfileRoute,
  ownProfileRoutes,
  ownScreenTimeRoute,
};
