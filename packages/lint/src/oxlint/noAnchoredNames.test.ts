import { aRuleTester } from './aRuleTester';
import { noAnchoredNames } from './noAnchoredNames';

const ruleTester = aRuleTester();
const errors = [{ messageId: 'anchored' }];

ruleTester.run('no-anchored-names', noAnchoredNames, {
  valid: [
    { code: 'screen.getByRole("button", { name: "Play" });' },
    { code: 'screen.getByText(/min left/u);' },
    { code: 'screen.getByText(new RegExp(`${name} · `, "u"));' },
    { code: 'expect(id).toMatch(/^[0-9a-f]{32}$/u);' },
    { code: 'expect(send).toHaveBeenCalledWith(expect.stringMatching(/^streamed-/u));' },
    { code: 'const UUID = /^[0-9a-f-]{36}$/u; expect(id).toMatch(UUID);' },
    { code: 'const NAME = /Play/u; screen.getByText(NAME);' },
  ],
  invalid: [
    { code: 'screen.getByRole("button", { name: /^Play/u });', errors },
    { code: 'within(row).queryByText(/^Play$/u);', errors },
    { code: 'getByText(/^Play/u);', errors },
    { code: 'await drawn.findAllByLabelText(/^Play/u);', errors },
    { code: 'expect(box).toHaveTextContent(/^Films$/u);', errors },
    { code: 'expect(box).toHaveAccessibleName(/^Films/u);', errors },
    { code: 'screen.getByText(new RegExp("^Play"));', errors },
    { code: 'screen.getByText(RegExp(`^${name}`, "u"));', errors },
    { code: 'const NAME = /^Play/u; screen.getByRole("button", { name: NAME });', errors },
  ],
});
