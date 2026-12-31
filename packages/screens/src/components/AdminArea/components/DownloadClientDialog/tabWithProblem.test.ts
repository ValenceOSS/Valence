import { describe, expect, it } from "vitest";
import { A_NEW_CLIENT } from "@ValenceScreens/components/AdminArea/components/DownloadClientDialog/readDownloadClientForm";
import { tabWithProblem } from "@ValenceScreens/components/AdminArea/components/DownloadClientDialog/tabWithProblem";

describe("tabWithProblem", () => {
  it("is none where nothing is wrong", () => {
    expect(tabWithProblem(A_NEW_CLIENT)).toBeNull();
  });

  it("is the connection for a missing name or address", () => {
    expect(tabWithProblem({ ...A_NEW_CLIENT, name: "" })).toBe("connection");
    expect(tabWithProblem({ ...A_NEW_CLIENT, url: "not an address" })).toBe("connection");
  });

  it("is the categories for two library types sharing one", () => {
    expect(
      tabWithProblem({
        ...A_NEW_CLIENT,
        categories: { ...A_NEW_CLIENT.categories, music: A_NEW_CLIENT.categories.movies },
      }),
    ).toBe("categories");
  });

  it("is the downloads for half a folder mapping or a priority out of range", () => {
    expect(tabWithProblem({ ...A_NEW_CLIENT, remotePath: "/downloads" })).toBe("downloads");
    expect(tabWithProblem({ ...A_NEW_CLIENT, priority: "99" })).toBe("downloads");
  });

  it("is the connection for the folder of a client that keeps its files here", () => {
    expect(tabWithProblem({ ...A_NEW_CLIENT, kind: "direct", url: "" })).toBe("connection");
  });
});
