import { motion } from "motion/react";
import { Menu } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ButtonMenu } from "@ValenceLabs/core/components/ButtonMenu/ButtonMenu";
import { DropdownItem } from "@ValenceLabs/core/components/DropdownItem/DropdownItem";
import { TabNav } from "@ValenceLabs/core/components/TabNav/TabNav";
import type { ShellBarProps } from "@ValenceScreens/components/AppShell/components/ShellBar/ShellBar.types";
import { t } from "@ValenceI18n/t";

/**
 * The bar along the top of the app: Valence's mark on the left, the places to go in a capsule in
 * the middle, which folds into a menu on a narrow window, and the tools on the right. It fills in
 * behind as the page is scrolled under it.
 *
 * @param props - What it holds, and how solid it is from 0 to 1.
 * @returns The bar.
 */
const ShellBar = ({ brand, places, section, onSelect, tools, solidity }: ShellBarProps) => (
  <header className="valence-navbar fixed inset-x-0 top-0 z-30">
    <motion.span
      aria-hidden
      data-slot="nav-bar-fill"
      style={{ opacity: solidity }}
      className="pointer-events-none absolute inset-0 -z-10 bg-surface/85 shadow-[0_1px_0_var(--color-line)] backdrop-blur-xl opaque:bg-surface"
    />

    <div className="flex h-16 items-center gap-4 px-4 sm:gap-6 sm:px-6">
      <div className="flex flex-1 basis-0 items-center gap-3">
        <span className="flex shrink-0 items-center">{brand}</span>

        {places.length === 0 ? null : (
          <span className="flex shrink-0 md:hidden">
            <Button variant="ghost" icon={Menu} label={t("common.places")}>
              <ButtonMenu align="start">
                {places.map((place) => (
                  <DropdownItem
                    key={place.value}
                    icon={place.value === section ? (place.activeIcon ?? place.icon) : place.icon}
                    current={place.value === section}
                    onClick={() => {
                      onSelect(place.value);
                    }}
                  >
                    {place.label}
                  </DropdownItem>
                ))}
              </ButtonMenu>
            </Button>
          </span>
        )}
      </div>

      {places.length === 0 ? null : (
        <TabNav
          label={t("common.sections")}
          items={places}
          value={section}
          onNavigate={onSelect}
          shape="pill"
          className="hidden min-w-0 shrink self-center md:flex"
        />
      )}

      <div className="flex flex-1 basis-0 items-center justify-end gap-0.5">{tools}</div>
    </div>
  </header>
);

ShellBar.displayName = "ShellBar";

export { ShellBar };
