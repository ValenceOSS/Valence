import { afterEach, beforeEach, expect } from 'vitest';
import { saidMatchesItsEnglish } from '@ValenceI18n/testing/saidMatchesItsEnglish';
import { failOnConsole } from '@ValenceCore/testing/failOnConsole';

expect.addEqualityTesters([saidMatchesItsEnglish]);

failOnConsole({ beforeEach, afterEach }, console);
