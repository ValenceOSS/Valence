import { Children, isValidElement, type ReactNode } from "react";
import type { SelectItemProps } from "@ValenceLabs/core/components/Select/Select.types";

type Option = Pick<SelectItemProps, "value" | "children" | "icon" | "detail">;

const hasChildren = (props: object): props is { children?: ReactNode | undefined } =>
  "children" in props;

const isOption = (props: object): props is Option =>
  "value" in props && "children" in props && typeof props.children === "string";

/** Every option written inside a Select, however deeply grouped, so the trigger can show the chosen one's name and icon. */
const optionsOf = (nodes: ReactNode): Option[] =>
  Children.toArray(nodes).flatMap((node) => {
    if (!isValidElement<object>(node)) return [];
    if (isOption(node.props)) return [node.props];
    return hasChildren(node.props) ? optionsOf(node.props.children) : [];
  });

export { optionsOf };
export type { Option };
