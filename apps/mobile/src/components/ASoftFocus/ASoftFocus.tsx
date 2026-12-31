import { requireNativeView } from "expo";
import type { ASoftFocusProps } from "@ValenceMobile/components/ASoftFocus/ASoftFocus.types";

const TheFocus = requireNativeView<ASoftFocusProps>("ValenceSoftFocus");

/**
 * Whatever is inside, out of focus by as much as asked, easing from one blur to the next — as the
 * web blurs the lines of a song's words away from the one being sung.
 *
 * @param radius - How blurred, in points, as a CSS blur is measured; nothing is sharp.
 * @param children - What is blurred.
 */
const ASoftFocus = ({ radius, children }: ASoftFocusProps) => (
  <TheFocus radius={radius}>{children}</TheFocus>
);

ASoftFocus.displayName = "ASoftFocus";

export { ASoftFocus };
