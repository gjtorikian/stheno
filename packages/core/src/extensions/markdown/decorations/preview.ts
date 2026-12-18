import { syntaxTree } from "@codemirror/language";
import type { EditorState, Extension, Range } from "@codemirror/state";
import { Decoration, WidgetType, type EditorView } from "@codemirror/view";
import type { SyntaxNode } from "@lezer/common";

import { createViewportDecorator, iterateOverlayNodesInRange } from "./util";

export interface LivePreviewOptions {
  node: string;
  /** Return plain text, or null to leave the source visible. */
  render(node: SyntaxNode, state: EditorState): string | null;
  language?: "markdown" | "liquid";
}

class Preview extends WidgetType {
  constructor(
    readonly value: string,
    readonly source: string,
  ) {
    super();
  }
  eq(other: Preview) {
    return this.value === other.value && this.source === other.source;
  }
  toDOM(view: EditorView) {
    const span = view.dom.ownerDocument.createElement("span");
    span.className = "stheno-preview";
    span.textContent = this.value;
    span.title = this.source;
    span.addEventListener("mousedown", (event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      view.dispatch({ selection: { anchor: view.posAtDOM(span) + 1 } });
      view.focus();
    });
    return span;
  }
}

/** Inline previews never modify the document or evaluate HTML. */
export function livePreview(options: LivePreviewOptions): Extension {
  return createViewportDecorator({
    selectionSensitive: true,
    buildDecorations(state, from, to) {
      const ranges: Range<Decoration>[] = [];
      const visit = (node: SyntaxNode) => {
        if (
          node.name !== options.node ||
          node.from === node.to ||
          state.doc.lineAt(node.from).to < node.to ||
          state.selection.ranges.some((r) => r.from <= node.to && r.to >= node.from)
        )
          return;
        const value = options.render(node, state);
        if (!value) return;
        const widget = new Preview(value, state.sliceDoc(node.from, node.to));
        ranges.push(Decoration.replace({ widget }).range(node.from, node.to));
      };
      if (options.language === "liquid") {
        syntaxTree(state).iterate({ from, to, enter: (ref) => visit(ref.node) });
      } else {
        iterateOverlayNodesInRange(state, from, to, visit);
      }
      return ranges;
    },
  });
}

export function linkPreviews(): Extension {
  return livePreview({
    node: "Link",
    render(node, state) {
      const [open, close] = node.getChildren("LinkMark");
      if (!open || !close || !node.getChild("URL")) return null;
      const text = state.sliceDoc(open.to, close.from);
      return text.includes("{{") ? null : text;
    },
  });
}
