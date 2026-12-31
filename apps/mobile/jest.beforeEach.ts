import { act, cleanup } from "@testing-library/react-native";
import { notifyManager } from "@tanstack/react-query";
import { installPlatform } from "@ValenceClient/platform/installPlatform";
import { failOnConsole } from "@ValenceCore/testing/failOnConsole";
import { letUnmountingFinish } from "@ValenceCore/testing/letUnmountingFinish";
import { letTheTestSettle } from "@ValenceNative/testing/letTheTestSettle";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { releaseQueryTimers } from "@ValenceClient/testing/releaseQueryTimers";
import { forgetTheFakePlayer } from "@ValenceMobile/testing/theFakePlayer";
import { View } from "react-native";

const NOT_YET_LAID_OUT = { x: 0, y: 0, width: 0, height: 0, top: 0, right: 0, bottom: 0, left: 0 };

if ("prototype" in View && typeof View.prototype === "object") {
  Object.assign(View.prototype, {
    getBoundingClientRect: () => NOT_YET_LAID_OUT,
    measureInWindow: (told: (x: number, y: number, width: number, height: number) => void) => {
      told(0, 0, 0, 0);
    },
  });
}

releaseQueryTimers();

notifyManager.setScheduler(queueMicrotask);

beforeEach(() => {
  installPlatform(aFakePlatform());
  forgetTheFakePlayer();
});

afterEach(async () => {
  await letTheTestSettle(act);
  await cleanup();
  await letUnmountingFinish();
});

failOnConsole({ beforeEach, afterEach }, console);
