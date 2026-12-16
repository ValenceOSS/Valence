import { cleanup } from '@testing-library/react-native';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { failOnConsole } from '@ValenceCore/testing/failOnConsole';
import { letUnmountingFinish } from '@ValenceCore/testing/letUnmountingFinish';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { releaseQueryTimers } from '@ValenceClient/testing/releaseQueryTimers';

releaseQueryTimers();

failOnConsole({ beforeEach, afterEach }, console, [
  /^Image: style\.tintColor is deprecated\. Please use props\.tintColor\.$/u,
]);

beforeEach(() => {
  installPlatform(aFakePlatform({ thisClientKind: () => 'tv' }));
});

afterEach(async () => {
  await cleanup();
  await letUnmountingFinish();
});
