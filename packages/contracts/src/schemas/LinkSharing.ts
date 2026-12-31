import { z } from "zod";
import { LibraryKindSchema } from "@ValenceContracts/schemas/Library";
import { QualityStepIdSchema } from "@ValenceContracts/schemas/QualityStep";

const FEDERATION_ACTIONS = [
  "libraries",
  "activity",
  "catalogue",
  "media",
  "parties",
  "requests",
  "subtitles",
] as const;

const FEDERATION_OUTCOMES = ["allowed", "notShared", "aboveTheAge", "blocked", "tooMany"] as const;

const FederationActionSchema = z.enum(FEDERATION_ACTIONS);

const FederationOutcomeSchema = z.enum(FEDERATION_OUTCOMES);

const LinkSharingSchema = z.object({
  libraryIds: z.array(z.string().uuid()),
  maximumAge: z.number().int().min(0).max(21).nullable(),
  allowsUnrated: z.boolean(),
  namesTravel: z.boolean(),
  showsActivity: z.boolean(),
  mostStreams: z.number().int().positive().max(50).nullable(),
  qualityCeiling: QualityStepIdSchema.nullable(),
  takesTheirControls: z.boolean(),
  allowsDownloads: z.boolean(),
  takesTheirRequests: z.boolean(),
  findsTheirSubtitles: z.boolean(),
  playsDirect: z.boolean(),
  invitesTheirPeople: z.boolean(),
});

const LinkSharingChangeSchema = z.object({
  libraryIds: z.array(z.string().uuid()).max(500).optional(),
  maximumAge: z.number().int().min(0).max(21).nullable().optional(),
  allowsUnrated: z.boolean().optional(),
  namesTravel: z.boolean().optional(),
  showsActivity: z.boolean().optional(),
  mostStreams: z.number().int().positive().max(50).nullable().optional(),
  qualityCeiling: QualityStepIdSchema.nullable().optional(),
  takesTheirControls: z.boolean().optional(),
  allowsDownloads: z.boolean().optional(),
  takesTheirRequests: z.boolean().optional(),
  findsTheirSubtitles: z.boolean().optional(),
  playsDirect: z.boolean().optional(),
  invitesTheirPeople: z.boolean().optional(),
});

const SharedLibrarySchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(100),
  kind: LibraryKindSchema,
});

const SharedLibrariesSchema = z.object({
  libraries: z.array(SharedLibrarySchema).max(500),
  allowsDownloads: z.boolean().default(false),
  takesRequests: z.boolean().default(false),
});

const RemotePersonSchema = z.object({
  id: z.string().uuid(),
  name: z.string().nullable(),
  firstSeenAt: z.string().datetime(),
  lastSeenAt: z.string().datetime(),
  blockedAt: z.string().datetime().nullable(),
});

const RemotePeopleSchema = z.object({ people: z.array(RemotePersonSchema) });

const FederationActivitySchema = z.object({
  id: z.string().uuid(),
  at: z.string().datetime(),
  personId: z.string().uuid().nullable(),
  personName: z.string().max(100).nullable(),
  action: FederationActionSchema,
  mediaTitle: z.string().max(300).nullable(),
  outcome: FederationOutcomeSchema,
  count: z.number().int().positive(),
});

const FederationActivityListSchema = z.object({
  entries: z.array(FederationActivitySchema).max(500),
});

const TheirLibrarySchema = SharedLibrarySchema.extend({ isTaken: z.boolean() });

const TheirLibrariesSchema = z.object({
  isReachable: z.boolean(),
  libraries: z.array(TheirLibrarySchema),
});

const TheirLibraryChoiceSchema = z.object({ isTaken: z.boolean() });

const TheirActivitySchema = z.object({
  standing: z.enum(["shown", "notShown", "unreachable"]),
  entries: z.array(FederationActivitySchema),
});

const LinkedServerFaceSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  colour: z.string(),
  isReachable: z.boolean(),
  takesRequests: z.boolean().default(false),
  pictureAt: z.string().nullable().default(null),
});

const ThisServerFaceSchema = z.object({
  name: z.string(),
  colour: z.string(),
  pictureAt: z.string().nullable().default(null),
});

const LinkedServerFacesSchema = z.object({
  servers: z.array(LinkedServerFaceSchema),
  here: ThisServerFaceSchema.nullable().default(null),
});

const AskableElsewhereSchema = z.object({
  people: z.array(
    z.object({
      id: z.string().min(1),
      name: z.string(),
      ownName: z.string().exactOptional(),
      server: z.object({ id: z.string().min(1), name: z.string() }).exactOptional(),
    }),
  ),
});

const AskedAlongSchema = z.object({
  pseudonym: z.string().min(1).max(64),
  partyId: z.string().min(1).max(100),
  mediaId: z.string().uuid(),
  byName: z.string().max(100),
});

type LinkedServerFace = z.infer<typeof LinkedServerFaceSchema>;
type AskedAlong = z.infer<typeof AskedAlongSchema>;
type FederationAction = z.infer<typeof FederationActionSchema>;
type FederationOutcome = z.infer<typeof FederationOutcomeSchema>;
type LinkSharing = z.infer<typeof LinkSharingSchema>;
type LinkSharingChange = z.infer<typeof LinkSharingChangeSchema>;
type SharedLibrary = z.infer<typeof SharedLibrarySchema>;
type RemotePerson = z.infer<typeof RemotePersonSchema>;
type FederationActivity = z.infer<typeof FederationActivitySchema>;
type TheirLibrary = z.infer<typeof TheirLibrarySchema>;
type TheirLibraries = z.infer<typeof TheirLibrariesSchema>;
type TheirLibraryChoice = z.infer<typeof TheirLibraryChoiceSchema>;
type TheirActivity = z.infer<typeof TheirActivitySchema>;
type ThisServerFace = z.infer<typeof ThisServerFaceSchema>;

export type {
  AskedAlong,
  LinkedServerFace,
  FederationAction,
  FederationActivity,
  FederationOutcome,
  LinkSharing,
  LinkSharingChange,
  RemotePerson,
  SharedLibrary,
  TheirActivity,
  TheirLibraries,
  TheirLibrary,
  TheirLibraryChoice,
  ThisServerFace,
};

export {
  FEDERATION_ACTIONS,
  FEDERATION_OUTCOMES,
  FederationActionSchema,
  FederationActivityListSchema,
  FederationActivitySchema,
  FederationOutcomeSchema,
  LinkSharingChangeSchema,
  LinkSharingSchema,
  LinkedServerFaceSchema,
  LinkedServerFacesSchema,
  AskableElsewhereSchema,
  AskedAlongSchema,
  RemotePeopleSchema,
  RemotePersonSchema,
  SharedLibrariesSchema,
  SharedLibrarySchema,
  TheirActivitySchema,
  TheirLibrariesSchema,
  TheirLibraryChoiceSchema,
  TheirLibrarySchema,
  ThisServerFaceSchema,
};
