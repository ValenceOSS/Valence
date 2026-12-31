import { VirtualizedList } from "react-native";

type ListsOwnWork = { _updateCellsToRender: () => void };

/** Makes every list under test work out which cells to draw as soon as it is asked, rather than on a timer fifty milliseconds later, so no list draws cells between two steps of a test, outside `act`. */
const drawListsAtOnce = (): void => {
  Object.defineProperty(VirtualizedList.prototype, "_scheduleCellsToRenderUpdate", {
    configurable: true,
    writable: true,
    value: function workOutTheCellsNow(this: ListsOwnWork) {
      this._updateCellsToRender();
    },
  });
};

export { drawListsAtOnce };
