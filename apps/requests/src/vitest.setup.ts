import { afterEach, beforeEach, expect } from "vitest";
import { messageMatchesTranslation } from "@ValenceI18n/testing/messageMatchesTranslation";
import { failOnConsole } from "@ValenceCore/testing/failOnConsole";

expect.addEqualityTesters([messageMatchesTranslation]);

failOnConsole({ beforeEach, afterEach }, console);
