import type { Role } from "@ValenceLabsSite/lab/palette.types";

const ROLES: readonly Role[] = [
  { name: "surface", light: "mist", dark: "void", use: "The page" },
  { name: "raised", light: "white", dark: "carbon", use: "Cards, popups and menus" },
  { name: "border", light: "fog", dark: "graphite", use: "Borders and dividers" },
  { name: "text", light: "ink", dark: "cloud", use: "Body text and icons" },
  { name: "muted", light: "stone", dark: "ash", use: "Secondary text" },
  { name: "primary", light: "ink", dark: "white", use: "Primary buttons and selected states" },
  { name: "on-primary", light: "white", dark: "void", use: "Text on primary" },
  { name: "accent", light: "blurple-ink", dark: "blurple", use: "Links, focus and brand moments" },
  { name: "success", light: "mint", dark: "mint", use: "Fills: done, healthy, online" },
  { name: "success-on", light: "mint-deep", dark: "mint-deep", use: "Text on a success fill" },
  { name: "success-ink", light: "mint-ink", dark: "mint", use: "Success text" },
  { name: "warning", light: "lemon", dark: "lemon", use: "Fills: needs a look soon" },
  { name: "warning-on", light: "lemon-deep", dark: "lemon-deep", use: "Text on a warning fill" },
  { name: "warning-ink", light: "lemon-ink", dark: "lemon", use: "Warning text" },
  { name: "attention", light: "peach", dark: "peach", use: "Fills: degraded, waiting" },
  {
    name: "attention-on",
    light: "peach-deep",
    dark: "peach-deep",
    use: "Text on an attention fill",
  },
  { name: "attention-ink", light: "peach-ink", dark: "peach", use: "Attention text" },
  { name: "error", light: "coral", dark: "coral", use: "Fills: failed, destructive" },
  { name: "error-on", light: "coral-deep", dark: "coral-deep", use: "Text on an error fill" },
  { name: "error-ink", light: "coral-ink", dark: "coral", use: "Error text" },
  { name: "info", light: "periwinkle", dark: "periwinkle", use: "Fills: news, in progress" },
  {
    name: "info-on",
    light: "periwinkle-deep",
    dark: "periwinkle-deep",
    use: "Text on an info fill",
  },
  { name: "info-ink", light: "periwinkle-ink", dark: "periwinkle", use: "Info text" },
];

export { ROLES };
