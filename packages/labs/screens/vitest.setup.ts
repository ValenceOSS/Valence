import { MotionGlobalConfig } from "motion/react";
import { prepareTests } from "@ValenceLabs/core/testing/prepareTests";

MotionGlobalConfig.skipAnimations = true;

prepareTests([/You have Reduced Motion enabled on your device/u]);
