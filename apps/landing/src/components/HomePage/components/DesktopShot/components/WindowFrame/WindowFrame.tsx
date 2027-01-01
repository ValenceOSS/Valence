import { Minus, MoveLeft, MoveRight, Square, X } from "@keyline-icons/react";
import { CircleQuestion, Inbox } from "@keyline-icons/react/fill";
import { useId } from "react";
import type { WindowFrameProps } from "@ValenceLanding/components/HomePage/components/DesktopShot/components/WindowFrame/WindowFrame.types";

const LIGHTS = [
  {
    name: "close",
    x: 38,
    rim: "var(--window-close-rim)",
    body: "var(--window-close)",
    glow: "var(--window-close-glow)",
  },
  {
    name: "minimise",
    x: 84,
    rim: "var(--window-minimise-rim)",
    body: "var(--window-minimise)",
    glow: "var(--window-minimise-glow)",
  },
  {
    name: "zoom",
    x: 130,
    rim: "var(--window-zoom-rim)",
    body: "var(--window-zoom)",
    glow: "var(--window-zoom-glow)",
  },
] as const;

const GLASS =
  "M28 0H2532A28 28 0 0 1 2560 28V1572A28 28 0 0 1 2532 1600H28A28 28 0 0 1 0 1572V28A28 28 0 0 1 28 0Z" +
  "M33 69A18 18 0 0 0 15 87V1567A18 18 0 0 0 33 1585H2527A18 18 0 0 0 2545 1567V87A18 18 0 0 0 2527 69Z";

const BAR = "M16 0H2544A16 16 0 0 1 2560 16V69H0V16A16 16 0 0 1 16 0Z";

/**
 * The edge of the app's window and everything on its title bar, drawn as shapes so it stays sharp
 * however far the page is zoomed. Its middle is left open for the app to show through. A Mac window
 * is glass all round with its traffic lights at the left; on Windows and Linux it is the app's own
 * bar, with minimise, maximise and close at the right.
 *
 * @param isMac - Whether it is a Mac window.
 */
const WindowFrame = ({ isMac }: WindowFrameProps) => {
  const id = useId();
  const arrowsAt = isMac ? 187.5 : 24;
  const markAt = isMac ? 2443.5 : 2133.5;

  return (
    <svg
      aria-hidden
      viewBox="0 0 2560 1600"
      fill="none"
      className="pointer-events-none absolute inset-0 size-full select-none"
    >
      <defs>
        {LIGHTS.map((light) => (
          <g key={light.name}>
            <radialGradient id={`${id}-${light.name}-glow`} cx="0.5" cy="0.85" r="0.55">
              <stop offset="0.2" stopColor={light.glow} />
              <stop offset="1" stopColor={light.glow} stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`${id}-${light.name}-rim`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={light.rim} />
              <stop offset="0.35" stopColor={light.rim} stopOpacity="0.15" />
              <stop offset="0.65" stopColor={light.rim} stopOpacity="0.15" />
              <stop offset="1" stopColor={light.rim} />
            </linearGradient>
          </g>
        ))}
      </defs>

      <path
        d={isMac ? GLASS : BAR}
        fillRule="evenodd"
        fill="var(--window-glass)"
        fillOpacity={isMac ? 0.55 : 1}
      />

      {(isMac ? LIGHTS : []).map((light) => (
        <g key={light.name}>
          <circle cx={light.x} cy="36" r="14" fill={light.body} />
          <circle cx={light.x} cy="36" r="14" fill={`url(#${id}-${light.name}-glow)`} />
          <circle
            cx={light.x}
            cy="36"
            r="13.25"
            stroke={`url(#${id}-${light.name}-rim)`}
            strokeWidth="1.5"
          />
        </g>
      ))}

      <MoveLeft x={arrowsAt} y="21.5" width="29" height="29" color="white" opacity="0.35" />
      <MoveRight x={arrowsAt + 52} y="21.5" width="29" height="29" color="white" opacity="0.35" />

      <Inbox x={markAt} y="21.5" width="29" height="29" color="white" />
      <circle cx={markAt + 31} cy="22" r="6" fill="white" />
      <CircleQuestion x={markAt + 60} y="21.5" width="29" height="29" color="white" />

      {isMac ? null : (
        <>
          <path d="M2255 20V52" stroke="white" strokeOpacity="0.12" strokeWidth="2" />
          <Minus x="2297" y="22" width="26" height="26" color="white" />
          <Square x="2391" y="24" width="22" height="22" color="white" />
          <X x="2477" y="18" width="34" height="34" color="white" />
          <path d="M0 68H2560" stroke="white" strokeOpacity="0.08" strokeWidth="2" />
        </>
      )}
    </svg>
  );
};

WindowFrame.displayName = "WindowFrame";

export { WindowFrame };
