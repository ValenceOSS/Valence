import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { AlertDialog } from "@ValenceLabs/core/components/AlertDialog/AlertDialog";
import { namesOfSession } from "@ValenceScreens/devices/namesOfSession";
import type { ActiveSession } from "@ValenceClient/admin/fetchAdmin";
import { nameOfSession } from "@ValenceScreens/admin/nameOfSession";
import { useState } from "react";
import { SessionCards } from "@ValenceScreens/components/AdminArea/components/SessionCards/SessionCards";
import { SessionMessageDialog } from "@ValenceScreens/components/AdminArea/components/SessionMessageDialog/SessionMessageDialog";
import {
  readSessionLayout,
  saveSessionLayout,
} from "@ValenceScreens/components/AdminArea/sessionLayoutPreference";
import { readGridSize, saveGridSize } from "@ValenceScreens/library/gridSizePreference";
import { GridSizeChooser } from "@ValenceScreens/components/GridSizeChooser/GridSizeChooser";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { SessionTable } from "@ValenceScreens/components/AdminArea/components/SessionTable/SessionTable";
import { Grid2x2 as CardsIcon, Table as TableIcon } from "@keyline-icons/react";
import { ToggleGroup } from "@ValenceLabs/core/components/ToggleGroup/ToggleGroup";
import { Toggle } from "@ValenceLabs/core/components/Toggle/Toggle";
import type { ActivityPanelProps } from "@ValenceScreens/components/AdminArea/components/ActivityPanel/ActivityPanel.types";
import { t } from "@ValenceI18n/t";

const LAYOUTS = [
  { id: "table", label: t("screens.adminArea.activityPanel.showAsATable"), glyph: TableIcon },
  { id: "cards", label: t("screens.adminArea.activityPanel.showAsCards"), glyph: CardsIcon },
] as const;

const CARD_SIZE_KEY = "valence.sessionCardSize";

/**
 * Who has the app open, what they are watching, and how well it is going for them — grouped by viewer
 * rather than listed flat, since one person with several tabs open is one person. Carries the
 * controls for intervening: stopping a session outright, or pausing it with a reason the viewer will
 * be shown. Shown as a table unless the cards are asked for.
 *
 * @param sessions - Every session open at the moment.
 * @param isReading - Whether they are still being read for the first time.
 * @param busyClientId - The session an instruction is in flight for, if any.
 * @param onStop - Called with the session to stop.
 * @param onPause - Called with the session to pause.
 * @param onResume - Called with the session to let carry on.
 * @param onMessage - Called with the session to tell something, and what to tell it.
 * @param onSignOut - Called with the session whose device to sign out once that is confirmed, where
 *   the person looking may.
 * @returns The panel.
 */
const ActivityPanel = ({
  sessions,
  isReading = false,
  busyClientId,
  onStop,
  onPause,
  onResume,
  onMessage,
  onSignOut,
}: ActivityPanelProps) => {
  const [messaging, setMessaging] = useState<string | null>(null);
  const [layout, setLayout] = useState(readSessionLayout);
  const [size, setSize] = useState(() => readGridSize(CARD_SIZE_KEY));
  const [lastMessaged, setLastMessaged] = useState("");
  const [signingOut, setSigningOut] = useState<ActiveSession | null>(null);
  const askToSignOut = onSignOut === undefined ? {} : { onSignOut: setSigningOut };

  const watcher = sessions.find((session) => session.clientId === messaging);

  return (
    <Card
      title={t("common.sessions")}
      padding={layout === "table" ? "none" : "md"}
      {...(layout === "cards" ? { look: "plain" as const } : {})}
      actions={
        <>
          {layout === "cards" ? (
            <GridSizeChooser
              value={size}
              onValueChange={(chosen) => {
                setSize(chosen);
                saveGridSize(chosen, CARD_SIZE_KEY);
              }}
            />
          ) : null}
          <ToggleGroup
            label={t("screens.adminArea.activityPanel.showSessionsAs")}
            size="sm"
            value={layout}
            onValueChange={(id) => {
              const chosen = LAYOUTS.find((one) => one.id === id);

              if (chosen !== undefined) {
                setLayout(chosen.id);
                saveSessionLayout(chosen.id);
              }
            }}
          >
            {LAYOUTS.map((one) => (
              <Toggle key={one.id} value={one.id} icon={one.glyph} label={one.label} />
            ))}
          </ToggleGroup>
        </>
      }
    >
      {isReading ? (
        <Spinner center="area" size="sm" label={t("common.loading")} />
      ) : layout === "table" ? (
        <SessionTable
          sessions={sessions}
          busyClientId={busyClientId}
          onStop={onStop}
          onPause={onPause}
          onResume={onResume}
          onMessage={(session) => {
            setMessaging(session.clientId);
            setLastMessaged(nameOfSession(session));
          }}
          {...askToSignOut}
        />
      ) : (
        <SessionCards
          sessions={sessions}
          size={size}
          busyClientId={busyClientId}
          onStop={onStop}
          onPause={onPause}
          onResume={onResume}
          onMessage={(session) => {
            setMessaging(session.clientId);
            setLastMessaged(nameOfSession(session));
          }}
          {...askToSignOut}
        />
      )}
      <SessionMessageDialog
        watcher={watcher === undefined ? lastMessaged : nameOfSession(watcher)}
        isOpen={watcher !== undefined}
        onSend={async (text) => {
          if (watcher !== undefined) {
            await onMessage(watcher.clientId, text);
          }
        }}
        onClose={() => {
          setMessaging(null);
        }}
      />
      <AlertDialog
        title={t("common.signThisDeviceOut")}
        detail={
          signingOut === null
            ? ""
            : t("common.nameWillBeSignedOutAnd", { name: namesOfSession(signingOut).device })
        }
        confirmLabel={t("common.signItOut")}
        destructive
        open={signingOut !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSigningOut(null);
          }
        }}
        onConfirm={() => {
          const session = signingOut;

          setSigningOut(null);

          if (session !== null && onSignOut !== undefined) {
            onSignOut(session.clientId);
          }
        }}
      />
    </Card>
  );
};

ActivityPanel.displayName = "ActivityPanel";

export { ActivityPanel };
