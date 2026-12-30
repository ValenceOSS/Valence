import { expect } from "vitest";
import { messageMatchesTranslation } from "@ValenceI18n/testing/messageMatchesTranslation";

expect.addEqualityTesters([messageMatchesTranslation]);
