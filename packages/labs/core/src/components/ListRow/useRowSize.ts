import { useContext } from "react";
import { ListRowAnswerContext } from "@ValenceLabs/core/components/ListRow/ListRowAnswerContext";

/**
 * The size a control stands at: as asked, except that a small one answering a ListRow stands at
 * the medium size, level with the switches and segmented controls in the rows beside it.
 *
 * @param size - The size the control was asked for.
 */
const useRowSize = <Size extends string>(size: Size): Size | "md" => {
  const isAnswering = useContext(ListRowAnswerContext);

  return isAnswering && size === "sm" ? "md" : size;
};

export { useRowSize };
