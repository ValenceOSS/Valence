import { SHEETS_LEAVING } from "@ValenceMobile/components/ABottomSheet/SHEETS_LEAVING";
import { whenNoSheetIsLeaving } from "@ValenceMobile/components/ABottomSheet/whenNoSheetIsLeaving";

describe("whenNoSheetIsLeaving", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    SHEETS_LEAVING.clear();
  });

  afterEach(() => {
    jest.useRealTimers();
    SHEETS_LEAVING.clear();
  });

  it("settles a frame later where no sheet is leaving", async () => {
    const settled = jest.fn();

    void whenNoSheetIsLeaving().then(settled);
    await jest.advanceTimersByTimeAsync(40);

    expect(settled).toHaveBeenCalled();
  });

  it("waits for a sheet that starts leaving just after it is asked", async () => {
    const settled = jest.fn();

    void whenNoSheetIsLeaving().then(settled);
    SHEETS_LEAVING.add("the sheet the choice was made in");
    await jest.advanceTimersByTimeAsync(200);

    expect(settled).not.toHaveBeenCalled();
  });

  it("waits for a sheet on its way out to go", async () => {
    const settled = jest.fn();

    SHEETS_LEAVING.add("a sheet");
    void whenNoSheetIsLeaving().then(settled);

    await jest.advanceTimersByTimeAsync(200);

    expect(settled).not.toHaveBeenCalled();

    SHEETS_LEAVING.delete("a sheet");
    await jest.advanceTimersByTimeAsync(40);

    expect(settled).toHaveBeenCalled();
  });

  it("stops waiting on a sheet that never says it has gone", async () => {
    const settled = jest.fn();

    SHEETS_LEAVING.add("a sheet");
    void whenNoSheetIsLeaving().then(settled);

    await jest.advanceTimersByTimeAsync(1600);

    expect(settled).toHaveBeenCalled();
  });
});
