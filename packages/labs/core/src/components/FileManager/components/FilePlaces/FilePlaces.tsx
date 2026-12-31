import { ChevronDown, Folder } from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ButtonMenu } from "@ValenceLabs/core/components/ButtonMenu/ButtonMenu";
import { DropdownItem } from "@ValenceLabs/core/components/DropdownItem/DropdownItem";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import type { FilePlacesProps } from "@ValenceLabs/core/components/FileManager/components/FilePlaces/FilePlaces.types";

/** The places a file manager starts from, in a menu at the head of its toolbar that names the one the open folder is in. */
const FilePlaces = ({ label, places, current, onNavigate }: FilePlacesProps) => {
  const here = places.find((place) => current.includes(place.id));

  return (
    <Button
      variant="subtle"
      size="xs"
      icon={here?.icon ?? Folder}
      aria-label={label}
      className="shrink-0 gap-1.5"
    >
      <span className="max-w-40 truncate">{here?.label ?? label}</span>
      <Icon of={ChevronDown} size={12} tone="muted" />
      <ButtonMenu align="start">
        {places.map((place) => (
          <DropdownItem
            key={place.id}
            icon={place.icon ?? Folder}
            current={place.id === here?.id}
            onClick={() => {
              onNavigate(place.id);
            }}
          >
            {place.label}
          </DropdownItem>
        ))}
      </ButtonMenu>
    </Button>
  );
};

FilePlaces.displayName = "FilePlaces";

export { FilePlaces };
