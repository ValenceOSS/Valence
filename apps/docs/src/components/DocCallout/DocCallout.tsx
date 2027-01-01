import { Alert } from "@ValenceLabs/core/components/Alert/Alert";
import type { AlertTone } from "@ValenceLabs/core/components/Alert/Alert.types";
import type {
  DocCalloutProps,
  DocCalloutTone,
} from "@ValenceDocs/components/DocCallout/DocCallout.types";

const TONES: Record<DocCalloutTone, AlertTone> = {
  quiet: "quiet",
  warning: "warning",
  danger: "error",
};

/**
 * A note or warning set into a page, spaced for reading in the middle of it with the paragraphs
 * inside close together.
 *
 * @param title - What to know, in one line.
 * @param children - What follows from it.
 * @param tone - How loudly it is said.
 */
const DocCallout = ({ title, children, tone = "quiet" }: DocCalloutProps) => (
  <Alert
    title={title}
    tone={TONES[tone]}
    className="my-6 flex-nowrap! [&_p]:text-[0.9375rem] [&_p]:leading-relaxed [&_p+p]:mt-1.5!"
  >
    {children}
  </Alert>
);

DocCallout.displayName = "DocCallout";

export { DocCallout };
