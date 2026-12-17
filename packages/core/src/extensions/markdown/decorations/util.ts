import { syntaxTree } from "@codemirror/language";
import type { EditorState, Range } from "@codemirror/state";
import type { DecorationSet, ViewUpdate } from "@codemirror/view";
import { Decoration, EditorView, ViewPlugin } from "@codemirror/view";
import { NodeProp, type SyntaxNode } from "@lezer/common";

interface ViewportDecoratorConfig {
  selectionSensitive?: boolean;
  buildDecorations: (state: EditorState, from: number, to: number) => Range<Decoration>[];
}

/**
 * Creates a ViewPlugin that builds decorations only for visible viewport ranges.
 * This only processes content that's actually visible to the user.
 *
 * Falls back to processing the full document if visibleRanges is empty or
 * doesn't cover meaningful content.
 */
export function createViewportDecorator(config: ViewportDecoratorConfig) {
  return ViewPlugin.fromClass(
    class {
      decorations: DecorationSet;

      constructor(view: EditorView) {
        this.decorations = this.build(view);
      }

      build(view: EditorView): DecorationSet {
        const widgets: Range<Decoration>[] = [];
        const ranges = view.visibleRanges;

        // Fallback to full document if no visible ranges or range is empty
        if (ranges.length === 0 || (ranges.length === 1 && ranges[0].from === ranges[0].to)) {
          widgets.push(...config.buildDecorations(view.state, 0, view.state.doc.length));
        } else {
          for (const { from, to } of ranges) {
            widgets.push(...config.buildDecorations(view.state, from, to));
          }
        }
        return Decoration.set(widgets, true);
      }

      update(update: ViewUpdate) {
        if (
          (config.selectionSensitive && !update.startState.selection.eq(update.state.selection)) ||
          update.docChanged ||
          update.viewportChanged ||
          syntaxTree(update.state) !== syntaxTree(update.startState)
        ) {
          this.decorations = this.build(update.view);
        }
      }
    },
    { decorations: (v) => v.decorations },
  );
}

/** Liquid mounts Markdown over the text between tags. Entering the overlay
 * keeps the original document offsets, even when the first token is Liquid. */
export function markdownRoot(state: EditorState): SyntaxNode | null {
  const tree = syntaxTree(state);
  if (tree.topNode.name === "Document") return tree.topNode;
  const first = tree.prop(NodeProp.mounted)?.overlay?.[0];
  return first ? tree.topNode.enter(first.from, 1) : null;
}

/** Visit the actual Markdown nodes, including inline markup mid-paragraph. */
export function iterateOverlayNodesInRange(
  state: EditorState,
  from: number,
  to: number,
  callback: (node: SyntaxNode) => void,
): void {
  const root = markdownRoot(state);
  if (!root) return;
  for (let block = root.childAfter(from); block && block.from <= to; block = block.nextSibling) {
    block.cursor().iterate((ref) => {
      if (ref.to < from || ref.from > to) return false;
      callback(ref.node);
    });
  }
}
