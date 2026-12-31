import { readEnv } from "@ValenceServer/env/Env";
import { answerSetupCode } from "@ValenceServer/setup/answerSetupCode";
import { setupCodePath } from "@ValenceServer/setup/setupCodePath";

const { text, isProblem } = await answerSetupCode(
  setupCodePath(readEnv(process.env).PROFILE_IMAGE_DIR),
);

if (isProblem) {
  process.stderr.write(text);
  process.exitCode = 1;
} else {
  process.stdout.write(text);
}
