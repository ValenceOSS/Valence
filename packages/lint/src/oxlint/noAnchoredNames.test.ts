import { aRuleTester } from "@ValenceLint/oxlint/aRuleTester";
import { noAnchoredNames } from "@ValenceLint/oxlint/noAnchoredNames";

const ruleTester = aRuleTester();
const errors = [{ messageId: "anchored" }];

ruleTester.run("no-anchored-names", noAnchoredNames, {
  valid: [
    { code: 'screen.getByRole("button", { name: "Play" });' },
    { code: "screen.getByText(/min left/u);" },
    { code: 'screen.getByText(new RegExp(`${name} · `, "u"));' },
    { code: "expect(id).toMatch(/^[0-9a-f]{32}$/u);" },
    { code: "expect(send).toHaveBeenCalledWith(expect.stringMatching(/^streamed-/u));" },
    { code: "const UUID = /^[0-9a-f-]{36}$/u; expect(id).toMatch(UUID);" },
    { code: "const NAME = /Play/u; screen.getByText(NAME);" },
    { code: "const pick = (name) => press(name); pick(/No access/u);" },
    { code: "expect(style).toMatch(/^translate\\(0px, -10px\\)/u);" },
    { code: "expect(style).toMatch(/^rgb\\(255 /u);" },
    { code: "expect(name).toMatch(/^[a-z0-9 ]+$/u);" },
    { code: "expect(said).toMatch(/still watching until .*2099/u);" },
  ],
  invalid: [
    { code: 'screen.getByRole("button", { name: /^Play/u });', errors },
    { code: "within(row).queryByText(/^Play$/u);", errors },
    { code: "getByText(/^Play/u);", errors },
    { code: "await drawn.findAllByLabelText(/^Play/u);", errors },
    { code: "expect(box).toHaveTextContent(/^Films$/u);", errors },
    { code: "expect(box).toHaveAccessibleName(/^Films/u);", errors },
    { code: 'screen.getByText(new RegExp("^Play"));', errors },
    { code: 'screen.getByText(RegExp(`^${name}`, "u"));', errors },
    { code: 'const NAME = /^Play/u; screen.getByRole("button", { name: NAME });', errors },
    { code: "const pick = (name) => press(name); pick(/^No access/u);", errors },
    { code: "async function pick(name) { await press(name); } pick(/^No access/u);", errors },
    {
      code: 'const choice = (label) => new RegExp(`^${label}`, "u"); screen.getByText(choice("On"));',
      errors,
    },
    { code: "expect(said).toMatch(/^Every episode is hidden/u);", errors },
    { code: "expect(label).toMatch(/^Film Four, /u);", errors },
    { code: "expect(said).toMatch(/^1.434 tracks$/u);", errors },
    {
      code: "expect(tell).toHaveBeenCalledWith(expect.stringMatching(/^Expires .*2099/u));",
      errors,
    },
  ],
});
