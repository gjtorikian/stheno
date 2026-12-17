import { Compartment, type Extension } from "@codemirror/state";
import { ViewPlugin, type Command, type EditorView } from "@codemirror/view";

import { yettoDark } from "./yettoDark";
import { yettoLight } from "./yettoLight";

export { yettoDark } from "./yettoDark";
export { yettoLight } from "./yettoLight";
export { sthenoHighlighting, sthenoHighlightStyle } from "../highlightStyles";

export type ThemePreference = "system" | "dark" | "light";
export const THEME = new Compartment();
const listen = new Compartment();
const query = "(prefers-color-scheme: dark)";

const themeListener = ViewPlugin.define((view) => {
  const media = view.dom.ownerDocument.defaultView?.matchMedia?.(query);
  const changed = ({ matches }: MediaQueryListEvent) => {
    view.dispatch({ effects: THEME.reconfigure(matches ? yettoDark : yettoLight) });
  };
  media?.addEventListener("change", changed);
  return { destroy: () => media?.removeEventListener("change", changed) };
});

function resolveTheme(mode: ThemePreference) {
  const dark =
    mode === "system"
      ? typeof window !== "undefined" && window.matchMedia?.(query).matches
      : mode === "dark";
  return dark ? yettoDark : yettoLight;
}

export function themeExtensions(mode: ThemePreference = "system"): Extension {
  return [THEME.of(resolveTheme(mode)), listen.of(mode === "system" ? themeListener : [])];
}

export function setThemePreference(view: EditorView, mode: ThemePreference): boolean {
  view.dispatch({
    effects: [
      THEME.reconfigure(resolveTheme(mode)),
      listen.reconfigure(mode === "system" ? themeListener : []),
    ],
  });
  return true;
}

export const setupThemeListener = (view: EditorView) => setThemePreference(view, "system");
export const toggleTheme: Command = (view) =>
  setThemePreference(view, THEME.get(view.state) === yettoDark ? "light" : "dark");
export const setDarkTheme: Command = (view) => setThemePreference(view, "dark");
export const setLightTheme: Command = (view) => setThemePreference(view, "light");

// Preserve the framework components' original boolean theme props.
export function themeFromProps(
  darkTheme: boolean | undefined,
  systemTheme: boolean,
  preference: ThemePreference = "system",
): ThemePreference {
  if (darkTheme !== undefined) return darkTheme ? "dark" : "light";
  return systemTheme ? preference : "light";
}
