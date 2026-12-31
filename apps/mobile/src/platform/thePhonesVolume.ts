import { requireOptionalNativeModule } from "expo";
import type { VolumeModule } from "@ValenceMobile/platform/thePhonesVolume.types";

const thePhonesVolume = requireOptionalNativeModule<VolumeModule>("ValenceVolume");

export { thePhonesVolume };
