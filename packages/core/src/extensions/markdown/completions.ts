import { insertCompletionText, type CompletionSource } from "@codemirror/autocomplete";
import { syntaxTree } from "@codemirror/language";
import type { EditorState } from "@codemirror/state";

import { availableCommands } from "../registry";
import { markdownRoot } from "./decorations/util";

const excluded = new Set([
  "FencedCode",
  "CodeBlock",
  "InlineCode",
  "URL",
  "Link",
  "Image",
  "HTMLBlock",
  "HTMLTag",
]);

function inProse(state: EditorState, pos: number) {
  // A partially typed expression can be parsed as Text after the error.
  const prefix = state.sliceDoc(state.doc.lineAt(pos).from, pos);
  if (/\{(?:\{|%)[^}]*$/.test(prefix)) return false;
  const outer = syntaxTree(state).resolve(pos, -1);
  if (!["Text", "Template"].includes(outer.name)) return false;
  const root = markdownRoot(state);
  if (!root) return !state.doc.length;
  for (let node = root.resolve(pos, -1); node !== root && node.parent; node = node.parent) {
    if (excluded.has(node.name)) return false;
  }
  return true;
}

/** Also expose a palette at the cursor on explicit completion (Ctrl-Space). */
export const markdownCompletions: CompletionSource = (context) => {
  const { state, pos } = context;
  const token = context.matchBefore(/\/[\w-]*/);
  if (!token && !context.explicit) return null;
  if (token && token.from && !/\s/.test(state.sliceDoc(token.from - 1, token.from))) return null;
  if (state.selection.ranges.length !== 1 || !state.selection.main.empty || !inProse(state, pos))
    return null;
  const query = token?.text.slice(1).toLowerCase() ?? "";
  const commands = availableCommands(state).filter((command) =>
    [command.name, ...(command.aliases ?? [])].some((name) => name.toLowerCase().startsWith(query)),
  );
  if (!commands.length) return null;
  return {
    from: token?.from ?? pos,
    filter: false,
    options: commands.map((command) => ({
      label: "/" + command.name,
      detail: command.description,
      type: "function",
      apply(view, _completion, from, to) {
        if (!availableCommands(view.state).includes(command)) return;
        if (command.template !== undefined) {
          view.dispatch(insertCompletionText(view.state, command.template, from, to));
          return;
        }
        if (from !== to) {
          view.dispatch({
            changes: { from, to },
            selection: { anchor: from },
            userEvent: "input.complete",
          });
        }
        command.run(view);
      },
    })),
  };
};
