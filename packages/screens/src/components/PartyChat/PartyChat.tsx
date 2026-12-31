import { useEffect, useRef, useState } from "react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { cn } from "@ValenceLabs/core/functions/cn";
import { PARTY_CHAT_LIMIT } from "@ValenceContracts/schemas/WatchParty";
import type { PartyChatProps } from "@ValenceScreens/components/PartyChat/PartyChat.types";
import { t } from "@ValenceI18n/t";

/**
 * What everybody in a watch party has said, newest at the foot, and somewhere to say something. The
 * list keeps to its newest line as lines arrive, so the conversation is where the eye already is.
 *
 * @param lines - What has been said, in order.
 * @param meConnectionId - This tab, whose own lines are marked as theirs.
 * @param onWrite - Told what was written, to pass on to the party.
 */
const PartyChat = ({ lines, meConnectionId, onWrite }: PartyChatProps) => {
  const [draft, setDraft] = useState("");
  const listRef = useRef<HTMLOListElement>(null);
  const isEmpty = draft.trim() === "";

  useEffect(() => {
    const list = listRef.current;

    if (list !== null) {
      list.scrollTop = list.scrollHeight;
    }
  }, [lines.length]);

  return (
    <div className="flex flex-col gap-3">
      <h3 className="sr-only">{t("common.partyChat.chat")}</h3>
      <div className="flex flex-col gap-3">
        {lines.length === 0 ? (
          <p className="m-0 py-6 text-center text-xs text-muted">
            {t("common.partyChat.nothingSaidYet")}
          </p>
        ) : (
          <ol
            ref={listRef}
            aria-live="polite"
            className="m-0 flex max-h-64 min-h-24 list-none flex-col gap-1.5 overflow-y-auto p-0"
          >
            {lines.map((line) => (
              <li
                key={line.id}
                className="text-sm leading-snug break-words [transition:opacity_0.2s_ease-out,translate_0.2s_var(--ease-out)] starting:translate-y-1 starting:opacity-0 motion-reduce:transition-none"
              >
                <span
                  className={cn(
                    "me-1.5 font-semibold",
                    line.byConnectionId === meConnectionId ? "text-muted" : "text-text",
                  )}
                >
                  {line.byConnectionId === meConnectionId
                    ? t("screens.ratingPanel.you")
                    : line.byName}
                </span>
                <span className="text-text">{line.text}</span>
              </li>
            ))}
          </ol>
        )}

        <form
          className="flex items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();

            if (!isEmpty) {
              onWrite(draft.trim().slice(0, PARTY_CHAT_LIMIT));
              setDraft("");
            }
          }}
        >
          <Input
            aria-label={t("common.partyChat.saySomething")}
            placeholder={t("common.partyChat.saySomething")}
            size="sm"
            value={draft}
            autoComplete="off"
            className="min-w-0 flex-1"
            onValueChange={setDraft}
          />

          <Button type="submit" variant="primary" size="sm" disabled={isEmpty}>
            {t("screens.adminArea.sessionMessageDialog.send")}
          </Button>
        </form>
      </div>
    </div>
  );
};

PartyChat.displayName = "PartyChat";

export { PartyChat };
