"use client";

import { useState } from "react";
import { Info as InfoIcon } from "@keyline-icons/react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Tooltip } from "@ValenceLabs/core/components/Tooltip/Tooltip";
import type { InfoHintProps } from "@ValenceMetrics/components/InfoHint/InfoHint.types";

/**
 * A small mark beside a title that explains it in a tooltip. It opens for a pointer, for the
 * keyboard and for a tap, since a touch screen has no hover.
 *
 * @param children - The explanation.
 */
const InfoHint = ({ children }: InfoHintProps) => {
  const [isOpen, setIsOpen] = useState(false);

  const open = () => {
    setIsOpen(true);
  };

  const close = () => {
    setIsOpen(false);
  };

  return (
    <Tooltip label={children} open={isOpen}>
      <Button
        variant="ghost"
        size="xs"
        shape="pill"
        icon={InfoIcon}
        label={children}
        tooltip={false}
        className="relative z-10 -my-1.5 shrink-0 text-text-muted max-md:after:absolute max-md:after:-inset-2"
        onMouseEnter={open}
        onMouseLeave={close}
        onFocus={open}
        onBlur={close}
        onClick={open}
      />
    </Tooltip>
  );
};

InfoHint.displayName = "InfoHint";

export { InfoHint };
