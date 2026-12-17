import { createElement } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";

import { createTestEditor, setSelection, cleanupEditor } from "../packages/core/src/test-utils";
import { useStheno as useReact, type UseSthenoReturn } from "../packages/react/src/useStheno";
import { createSthenoStore } from "../packages/svelte/src/stheno";
import { useStheno as useVue } from "../packages/vue/src/useStheno";

it("inserts complete links and paired code fences across all three frameworks", () => {
  const root = createRoot(document.createElement("div"));
  let react!: UseSthenoReturn;
  function Hook() {
    react = useReact();
    return null;
  }
  flushSync(() => {
    root.render(createElement(Hook));
  });
  const vue = useVue();
  const svelte = createSthenoStore();
  for (const toolbar of [react, vue, svelte]) {
    const view = createTestEditor("help");
    react.editorRef.current = view;
    vue.editorRef.value = view;
    svelte.view.set(view);
    setSelection(view, 0, 4);
    toolbar.link();
    expect(view.state.sliceDoc()).toBe("[help](url)");
    expect(view.state.selection.main.head).toBe(7);
    view.dispatch({ changes: { from: 0, to: view.state.doc.length } });
    toolbar.codeBlock();
    expect(view.state.sliceDoc()).toBe("```\n\n```");
    expect(view.state.selection.main.head).toBe(4);
    cleanupEditor(view);
  }
  root.unmount();
});
