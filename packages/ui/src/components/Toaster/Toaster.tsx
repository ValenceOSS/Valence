import { Toaster as SonnerToaster } from "sonner";
import type { ToasterProps } from "@ValenceUI/Toaster.types";

/**
 * Where everything the application has to say arrives. Mounted once, near the root; a second one
 * would show every message twice.
 *
 * Sonner is wrapped rather than reached for directly so that where toasts arrive, how far apart they
 * stack and how many show is decided once. What each toast looks like is decided by `notify`, which
 * draws every one as Valence's own notice card, so callers say what happened rather than how it
 * should look, which is what stops sixty screens each inventing their own banner.
 *
 * They stand one above another rather than stacked behind each other, so a new one slides in at the
 * edge and pushes the ones before it along, and every message showing can be read without pointing at
 * the pile first.
 *
 * There is normally one, at the root. The exception is the player: it goes fullscreen, and a toast
 * portalled to the document is drawn behind a fullscreen video, which is to say not drawn. A named
 * toaster inside the player takes the messages addressed to it and nothing else.
 *
 * @param theme - Which way round to paint, following whatever the page is set to.
 * @param id - Which toaster this is, for messages addressed somewhere other than the page.
 * @param position - Which corner they arrive in, since a toast over a film wants to be clear of the controls.
 * @returns Where toasts are drawn.
 */
const Toaster = ({ theme = "system", id, position = "bottom-right" }: ToasterProps) => (
  <SonnerToaster
    {...(id === undefined ? {} : { id })}
    theme={theme}
    position={position}
    className="[--width:min(26rem,calc(100vw-2rem))]"
    offset={24}
    mobileOffset={16}
    gap={10}
    visibleToasts={4}
    expand
  />
);

Toaster.displayName = "Toaster";

export { Toaster };
