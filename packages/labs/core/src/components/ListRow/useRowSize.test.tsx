import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { ListRowAnswerContext } from "@ValenceLabs/core/components/ListRow/ListRowAnswerContext";
import { useRowSize } from "@ValenceLabs/core/components/ListRow/useRowSize";

const inARow = ({ children }: { children: ReactNode }) => (
  <ListRowAnswerContext value>{children}</ListRowAnswerContext>
);

describe("useRowSize", () => {
  it("stands a small control in a row at the medium size", () => {
    expect(renderHook(() => useRowSize("sm"), { wrapper: inARow }).result.current).toBe("md");
  });

  it("leaves the smallest and the largest as they are in a row", () => {
    expect(renderHook(() => useRowSize("xs"), { wrapper: inARow }).result.current).toBe("xs");
    expect(renderHook(() => useRowSize("lg"), { wrapper: inARow }).result.current).toBe("lg");
  });
});
