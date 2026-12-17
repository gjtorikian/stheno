import { jsonLanguage } from "@codemirror/lang-json";
import { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { expect, it, vi } from "vitest";

import { getSthenoConfig, setDarkTheme, setLightTheme, sthenoConfig, KEYBINDINGS } from "./index";

it("honors JSON mode and keeps legacy Markdown aliases", () => {
  const state = EditorState.create(getSthenoConfig("json", EditorState.readOnly.of(true)));
  expect(jsonLanguage.isActiveAt(state, 0)).toBe(true);
  expect(state.readOnly).toBe(true);
  const md = EditorState.create(getSthenoConfig("md"));
  expect(jsonLanguage.isActiveAt(md, 0)).toBe(false);
});

it("allows host completions and independent feature opt-outs", () => {
  const source = () => null;
  const view = new EditorView({
    doc: "# Heading",
    extensions: sthenoConfig({ decorations: false, keybindings: false, completions: [source] }),
  });
  expect(view.state.languageDataAt("autocomplete", 0)).toContain(source);
  expect(KEYBINDINGS.get(view.state)).toEqual([]);
  expect(view.dom.querySelector(".stheno-line-h1")).toBeNull();
  view.destroy();
});

it("scopes the theme to each editor and removes system listeners", () => {
  const media = window.matchMedia("test");
  const add = vi.spyOn(media, "addEventListener");
  const remove = vi.spyOn(media, "removeEventListener");
  const original = window.matchMedia;
  const match = vi
    .spyOn(window, "matchMedia")
    .mockImplementation((query) =>
      query.includes("prefers-color-scheme") ? media : original(query),
    );
  const rootTheme = document.documentElement.dataset.theme;
  const a = new EditorView({ extensions: sthenoConfig() });
  const b = new EditorView({ extensions: sthenoConfig({ theme: "light" }) });
  try {
    setDarkTheme(b);
    expect(b.dom.classList.contains("stheno-dark")).toBe(true);
    expect(a.dom.classList.contains("stheno-dark")).toBe(false);
    expect(document.documentElement.dataset.theme).toBe(rootTheme);
    setLightTheme(b);
    expect(b.dom.classList.contains("stheno-dark")).toBe(false);
    expect(add).toHaveBeenCalledTimes(1);
  } finally {
    a.destroy();
    b.destroy();
    match.mockRestore();
  }
  expect(remove).toHaveBeenCalledWith("change", add.mock.calls[0][1]);
});
