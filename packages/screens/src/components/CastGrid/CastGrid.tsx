import { MediaTile } from "@ValenceLabs/core/components/MediaTile/MediaTile";
import { Rail } from "@ValenceLabs/core/components/Rail/Rail";
import { useHrefOf } from "@ValenceScreens/navigation/useHrefOf";
import { NOTHING_OPEN } from "@ValenceScreens/navigation/NOTHING_OPEN";
import { canOpenPerson } from "@ValenceContracts/schemas/Person";
import type { CastGridProps } from "@ValenceScreens/components/CastGrid/CastGrid.types";
import { t } from "@ValenceI18n/t";
import { useContext } from "react";
import { AreSectionsOpen } from "@ValenceScreens/components/DialogSections/AreSectionsOpen";

/**
 * Shows the cast of a film or programme as a rail of portraits, each with the performer's name and
 * part, opening the ones the catalogue matched and leaving the rest still.
 *
 * @param members - The cast in billing order, each with a name, a role and an image if one is known.
 * @param title - What the row is called, the cast unless said — the people a search found, say.
 * @param onOpenPerson - Told which performer to open, where opening one is offered at all.
 */
const CastGrid = ({ members, title = t("common.cast"), onOpenPerson }: CastGridProps) => {
  const hrefOf = useHrefOf();
  const isOpen = useContext(AreSectionsOpen);

  return (
    <Rail title={title} count={members.length} cards="poster" look={isOpen ? "title" : "section"}>
      {members.map((member) => {
        const opens = canOpenPerson(member.personId) && onOpenPerson !== undefined;

        return (
          <MediaTile
            key={`${member.name}-${member.role}`}
            title={member.name}
            subtitle={member.role}
            picture={member.imageUrl}
            {...(opens
              ? {
                  label: t("common.aboutName", { name: member.name }),
                  onPress: () => {
                    onOpenPerson(member);
                  },
                  ...(hrefOf === null
                    ? {}
                    : { href: hrefOf({ ...NOTHING_OPEN, person: member.personId ?? null }) }),
                }
              : {})}
          />
        );
      })}
    </Rail>
  );
};

CastGrid.displayName = "CastGrid";

export { CastGrid };
