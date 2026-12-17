import { syntaxTree } from "@codemirror/language";
import type { EditorState, Extension, Range } from "@codemirror/state";
import { StateField, type Transaction } from "@codemirror/state";
import type { DecorationSet } from "@codemirror/view";
import { Decoration, EditorView, WidgetType } from "@codemirror/view";

import { createViewportDecorator, iterateOverlayNodesInRange, markdownRoot } from "../util";

interface ImageExtensionParams {
  container: string;
  img: string;
}
interface ImageWidgetParams {
  classes?: ImageExtensionParams;
  url: string;
}

class ImageWidget extends WidgetType {
  readonly classes;
  readonly url;

  constructor({ classes, url }: ImageWidgetParams) {
    super();

    this.url = url;
    this.classes = classes;
  }

  eq(imageWidget: ImageWidget) {
    return imageWidget.url === this.url;
  }

  toDOM() {
    const container = document.createElement("div");
    const image = container.appendChild(document.createElement("img"));

    container.setAttribute("aria-hidden", "true");
    container.className = this.classes?.container || "";
    image.className = this.classes?.img || "";
    image.src = this.url;

    return container;
  }
}

/**
 * Apply styling to image markdown syntax.
 * Mutes ![, ], (, ), and URL while styling alt text as a link.
 */
function imageMarkStylingPlugin() {
  return createViewportDecorator({
    buildDecorations: (state, from, to) => {
      const widgets: Range<Decoration>[] = [];

      iterateOverlayNodesInRange(state, from, to, (node) => {
        if (node.name === "Image") {
          const linkMarks = node.getChildren("LinkMark");
          const urlNode = node.getChild("URL");

          if (linkMarks.length >= 2) {
            // "![" - apply stheno-meta
            widgets.push(
              Decoration.mark({ class: "stheno-meta" }).range(linkMarks[0].from, linkMarks[0].to),
            );

            // Alt text between first and second LinkMark - use stheno-link styling
            const altStart = linkMarks[0].to;
            const altEnd = linkMarks[1].from;
            if (altEnd > altStart) {
              widgets.push(Decoration.mark({ class: "stheno-link" }).range(altStart, altEnd));
            }

            // Remaining LinkMarks ("]", "(", ")") and URL - apply stheno-meta
            for (let i = 1; i < linkMarks.length; i++) {
              widgets.push(
                Decoration.mark({ class: "stheno-meta" }).range(linkMarks[i].from, linkMarks[i].to),
              );
            }

            if (urlNode) {
              widgets.push(
                Decoration.mark({ class: "stheno-meta stheno-url" }).range(
                  urlNode.from,
                  urlNode.to,
                ),
              );
            }
          }
        }
      });

      return widgets;
    },
  });
}

// An ordinary paragraph edit cannot invalidate unrelated image widgets.
// Changes to fences, block boundaries or a partially parsed tree are less
// predictable. Rebuild from the parsed nodes in those cases.
function changedParagraph(tr: Transaction) {
  const { startState, state, changes } = tr;
  if (
    !tr.docChanged ||
    tr.reconfigured ||
    syntaxTree(state).length < state.doc.length ||
    syntaxTree(startState).length < startState.doc.length
  )
    return null;

  let from = startState.doc.length,
    to = 0;
  changes.iterChangedRanges((a, b) => {
    from = Math.min(from, a);
    to = Math.max(to, b);
  });
  const old = markdownRoot(startState)?.childAfter(Math.max(0, from - 1));
  if (!old || old.name !== "Paragraph" || old.from > from || old.to < to) return null;
  const start = changes.mapPos(old.from, -1);
  const block = markdownRoot(state)?.childAfter(start);
  if (
    !block ||
    block.name !== "Paragraph" ||
    block.from !== start ||
    block.to !== changes.mapPos(old.to, 1)
  )
    return null;
  return { from: state.doc.lineAt(start).from, to: state.doc.lineAt(block.to).to };
}

function createImageWidgetField(styles: ImageExtensionParams | null) {
  const build = (state: EditorState, from = 0, to = state.doc.length) => {
    const widgets: Range<Decoration>[] = [];
    iterateOverlayNodesInRange(state, from, to, (node) => {
      if (node.name !== "Image") return;
      const dest = node.getChild("URL");
      if (!dest) return;
      const url = state.sliceDoc(dest.from, dest.to);
      if (!/\.(?:png|jpe?g|gif|ico)$/i.test(url)) return;
      widgets.push(
        Decoration.widget({
          block: true,
          side: 1,
          widget: new ImageWidget({ url, classes: styles ?? undefined }),
        }).range(state.doc.lineAt(node.to).to),
      );
    });
    return widgets;
  };
  return StateField.define<DecorationSet>({
    create: (state) => Decoration.set(build(state), true),
    provide: (field) => EditorView.decorations.from(field),
    update(value, tr) {
      if (!tr.docChanged && syntaxTree(tr.state) === syntaxTree(tr.startState)) return value;
      const region = changedParagraph(tr);
      if (!region) return Decoration.set(build(tr.state), true);
      return value.map(tr.changes).update({
        filterFrom: region.from,
        filterTo: region.to,
        filter: (pos) => pos < region.from || pos > region.to,
        add: build(tr.state, region.from, region.to),
        sort: true,
      });
    },
  });
}

export const images = (styles: ImageExtensionParams | null = null): Extension => {
  return [createImageWidgetField(styles), imageMarkStylingPlugin()];
};
