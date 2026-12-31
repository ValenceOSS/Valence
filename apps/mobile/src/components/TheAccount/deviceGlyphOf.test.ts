import { Gamepad, Globe, Monitor, Smartphone, Tablet, Tv } from "@keyline-icons/react-native";
import type { DeviceIdentity } from "@ValenceContracts/schemas/DeviceIdentity";
import { deviceGlyphOf } from "@ValenceMobile/components/TheAccount/deviceGlyphOf";

const A_DEVICE: DeviceIdentity = {
  app: "phone",
  system: "ios",
  form: "phone",
  browser: null,
  inApp: null,
  maker: "Apple",
  model: "iPhone",
  name: null,
};

describe("deviceGlyphOf", () => {
  it("draws each kind of device as what it is", () => {
    expect(deviceGlyphOf({ ...A_DEVICE, form: "phone" })).toBe(Smartphone);
    expect(deviceGlyphOf({ ...A_DEVICE, form: "tablet" })).toBe(Tablet);
    expect(deviceGlyphOf({ ...A_DEVICE, form: "computer" })).toBe(Monitor);
    expect(deviceGlyphOf({ ...A_DEVICE, form: "tv" })).toBe(Tv);
    expect(deviceGlyphOf({ ...A_DEVICE, form: "console" })).toBe(Gamepad);
  });

  it("draws a globe where what kind of device it is is not known", () => {
    expect(deviceGlyphOf({ ...A_DEVICE, form: null })).toBe(Globe);
    expect(deviceGlyphOf(null)).toBe(Globe);
  });
});
