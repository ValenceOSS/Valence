import { Avatar } from "@ValenceLabs/core/components/Avatar/Avatar";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import type { OnScreenPersonProps } from "@ValenceScreens/components/VideoPlayer/components/OnScreenPerson/OnScreenPerson.types";

/**
 * Somebody in the scene, over the film: their face, their name and who they play, opening their
 * own page.
 *
 * @param person - Who they are.
 * @param onOpen - Told whose page to open.
 */
const OnScreenPerson = ({ person, onOpen }: OnScreenPersonProps) => (
  <Button
    variant="ghost"
    tooltip={false}
    onClick={() => {
      onOpen(person.personId);
    }}
    className="flex h-auto w-full min-w-0 items-center justify-start gap-3 p-1.5 text-start"
  >
    <Avatar name={person.name} src={person.imageUrl} size="md" shape="squircle" tooltip={false} />

    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span className="truncate text-sm font-medium">{person.name}</span>
      {person.role === "" ? null : (
        <span className="truncate text-xs text-muted">{person.role}</span>
      )}
    </span>
  </Button>
);

OnScreenPerson.displayName = "OnScreenPerson";

export { OnScreenPerson };
