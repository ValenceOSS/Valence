import { act, cleanup } from "@testing-library/react-native";
import { notifyManager } from "@tanstack/react-query";
import { installPlatform } from "@ValenceClient/platform/installPlatform";
import { failOnConsole } from "@ValenceCore/testing/failOnConsole";
import { letUnmountingFinish } from "@ValenceCore/testing/letUnmountingFinish";
import { letTheTestSettle } from "@ValenceNative/testing/letTheTestSettle";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { releaseQueryTimers } from "@ValenceClient/testing/releaseQueryTimers";

releaseQueryTimers();

notifyManager.setScheduler(queueMicrotask);

beforeEach(() => {
  installPlatform(aFakePlatform({ thisClientKind: () => "tv" }));
});

afterEach(async () => {
  await letTheTestSettle(act);
  await cleanup();
  await letUnmountingFinish();
});

failOnConsole({ beforeEach, afterEach }, console);
