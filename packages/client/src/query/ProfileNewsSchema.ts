import { z } from "zod";

const ProfileNewsSchema = z.object({ event: z.enum(["favourites", "recentSearches"]) });

export { ProfileNewsSchema };
