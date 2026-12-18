import { EditorSelection, EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { expect, it, vi } from "vitest";

import { images, livePreview, sthenoConfig } from "../../../index";

it("renders mid-line links after Liquid and reveals them for every selection", () => {
  const doc = "{{ greeting }} See the [help](url) and [FAQ](faq).";
  const view = new EditorView({ doc, extensions: sthenoConfig({ livePreview: true }) });
  const labels = () =>
    Array.from(view.dom.querySelectorAll(".stheno-preview"), (el) => el.textContent);
  expect(labels()).toEqual(["help", "FAQ"]);
  view.dispatch({
    selection: EditorSelection.create([
      EditorSelection.cursor(doc.indexOf("help")),
      EditorSelection.cursor(doc.indexOf("FAQ")),
    ]),
  });
  expect(labels()).toEqual([]);
  view.dispatch({ selection: { anchor: 0 } });
  expect(labels()).toEqual(["help", "FAQ"]);
  view.dom
    .querySelector(".stheno-preview")!
    .dispatchEvent(new MouseEvent("mousedown", { button: 0 }));
  expect(view.state.selection.main.head).toBe(doc.indexOf("help"));
  expect(labels()).toEqual(["FAQ"]);
  expect(view.state.sliceDoc()).toBe(doc);
  view.destroy();
});

it("uses plain text for host previews and leaves code examples alone", () => {
  const view = new EditorView({
    doc: "See [here](url) or `[raw](url)`",
    extensions: [...sthenoConfig(), livePreview({ node: "Link", render: () => "<img>" })],
  });
  expect(view.dom.querySelectorAll(".stheno-preview")).toHaveLength(1);
  expect(view.dom.querySelector(".stheno-preview")?.textContent).toBe("<img>");
  expect(view.dom.querySelector(".stheno-preview img")).toBeNull();
  view.destroy();
});

it("retains unrelated image widgets and handles structural edits", () => {
  const doc = "First paragraph\n\nImage in the middle ![name](a.png) here\n\n![other](b.jpg)";
  const view = new EditorView({ doc, extensions: [...sthenoConfig(), images()] });
  const urls = () => Array.from(view.dom.querySelectorAll("img"), (img) => img.getAttribute("src"));
  expect(urls()).toEqual(["a.png", "b.jpg"]);
  view.dispatch({ changes: { from: 3, insert: "!" } });
  expect(urls()).toEqual(["a.png", "b.jpg"]);
  const start = view.state.sliceDoc().indexOf("a.png");
  view.dispatch({ changes: { from: start, to: start + 5, insert: "new.gif" } });
  expect(urls()).toEqual(["new.gif", "b.jpg"]);
  view.dispatch({ changes: { from: 0, insert: "```\n" } });
  expect(urls()).toEqual([]);
  view.dispatch({ changes: { from: 0, to: 4 } });
  expect(urls()).toEqual(["new.gif", "b.jpg"]);
  view.destroy();
});

it("does not revisit unrelated image URLs on local edits", () => {
  const state = EditorState.create({
    doc: "hello\n\n![a](a.png)\n\n![b](b.png)",
    extensions: [...sthenoConfig(), images()],
  });
  const spy = vi.spyOn(EditorState.prototype, "sliceDoc");
  try {
    const next = state.update({ changes: { from: 2, insert: "!" } }).state;
    expect(next.doc.line(1).text).toBe("he!llo");
    expect(spy.mock.results.map((r) => r.value)).not.toContain("b.png");
  } finally {
    spy.mockRestore();
  }
});
