import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ADMIN_PAGE_ACTIONS } from "@ValenceScreens/components/AdminPage/ADMIN_PAGE_ACTIONS";
import { AdminPageActions } from "@ValenceScreens/components/AdminPage/components/AdminPageActions/AdminPageActions";

describe("AdminPageActions", () => {
  it("puts a page’s actions in the bar along the top", () => {
    render(
      <>
        <div id={ADMIN_PAGE_ACTIONS} data-testid="bar" />
        <AdminPageActions>
          <span>Add a library</span>
        </AdminPageActions>
      </>,
    );

    expect(screen.getByTestId("bar")).toContainElement(screen.getByText("Add a library"));
  });
});
