import type { FileManagerLabels } from "@ValenceLabs/core/components/FileManager/FileManager.types";

const FILE_MANAGER_LABELS: FileManagerLabels = {
  back: "Back",
  forward: "Forward",
  up: "Enclosing folder",
  search: "Search this folder",
  views: "View as",
  list: "List",
  grid: "Grid",
  columns: "Columns",
  inspector: "Details",
  places: "Places",
  name: "Name",
  size: "Size",
  changed: "Changed",
  loading: "Reading the folder",
  empty: "This folder is empty",
  emptyDetail: "Nothing has been put here yet.",
  dropToUpload: "Drop to upload here",
  holds: "Contains",
  items: (count) => (count === 1 ? "1 item" : `${String(count)} items`),
  actionsFor: (name) => `Actions for ${name}`,
  clear: "Clear",
  actions: "Actions",
  selectAll: (count) => `Select all ${String(count)}`,
  selected: (count) => (count === 1 ? "1 item selected" : `${String(count)} items selected`),
};

export { FILE_MANAGER_LABELS };
