import { useId } from "react";
import { ListRowAnswerContext } from "@ValenceLabs/core/components/ListRow/ListRowAnswerContext";
import type { ListRowProps } from "@ValenceLabs/core/components/List/List.types";
import { cn } from "@ValenceLabs/core/functions/cn";
import { listDescriptionStyles } from "@ValenceLabs/core/components/ListRow/listDescriptionStyles";
import { listRowStyles } from "@ValenceLabs/core/components/ListRow/listRowStyles";
import { listTitleStyles } from "@ValenceLabs/core/components/ListRow/listTitleStyles";
import { listWordsStyles } from "@ValenceLabs/core/components/ListRow/listWordsStyles";

/** One setting said in two lines and answered on the right, with the control moving beneath the words when there isn't room beside them, unless it's inline, or something such as an avatar leading, and anything that says more about it, such as an "i", beside its title. */
const ListRow = ({
  title,
  description,
  info,
  icon: Icon,
  media,
  inline = false,
  children,
  marked = false,
  className,
}: ListRowProps) => {
  const named = useId();
  return (
    <div className={cn(listRowStyles({ inline }), className)} data-marked={marked ? "" : undefined}>
      {Icon === undefined ? null : <Icon aria-hidden="true" />}
      {media === undefined ? null : <div className="flex shrink-0">{media}</div>}
      <div className={listWordsStyles()}>
        {info === undefined ? (
          <p id={named} className={listTitleStyles()}>
            {title}
          </p>
        ) : (
          <div className="flex min-w-0 items-center gap-1.5">
            <p id={named} className={listTitleStyles()}>
              {title}
            </p>
            {info}
          </div>
        )}
        {description === undefined ? null : (
          <div className={listDescriptionStyles()}>{description}</div>
        )}
      </div>
      {children === undefined ? null : (
        <div
          className={cn(
            "flex min-w-0 flex-[0_1_auto] items-center justify-end gap-2",
            !inline &&
              "[@container(max-width:520px)]:has-[:not(.v-switch,.v-switch_*)]:flex-[1_1_100%] [@container(max-width:520px)]:has-[:not(.v-switch,.v-switch_*)]:justify-stretch [@container(max-width:520px)]:has-[:not(.v-switch,.v-switch_*)]:*:flex-1!",
          )}
          role="group"
          aria-labelledby={named}
        >
          <ListRowAnswerContext value>{children}</ListRowAnswerContext>
        </div>
      )}
    </div>
  );
};
ListRow.displayName = "ListRow";

export { ListRow };
