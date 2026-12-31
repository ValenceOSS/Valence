import { describe, expect, it } from "vitest";
import { nameTheAddress } from "@ValenceClient/format/nameTheAddress";

describe("nameTheAddress", () => {
  it.each(["::1", "127.0.0.1", "127.1.2.3", "::ffff:127.0.0.1", "::FFFF:127.0.0.1"])(
    "calls %s localhost",
    (address) => {
      expect(nameTheAddress(address)).toBe("Localhost");
    },
  );

  it.each(["10.0.0.2", "192.168.1.36", "2001:db8::1", "::ffff:10.0.0.2", "1127.0.0.1"])(
    "leaves %s as it is",
    (address) => {
      expect(nameTheAddress(address)).toBe(address);
    },
  );
});
