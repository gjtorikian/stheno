import type { CompletionSource } from "@codemirror/autocomplete";
import { markdownLanguage } from "@codemirror/lang-markdown";
import { syntaxTree } from "@codemirror/language";
import { linter, type Diagnostic } from "@codemirror/lint";
import { EditorState, type Extension } from "@codemirror/state";
import type { SyntaxNode } from "@lezer/common";

import { livePreview } from "./markdown/decorations/preview";
import { markdownRoot } from "./markdown/decorations/util";

/** Keys are literal Liquid paths. No object traversal or template execution. */
export type LiquidValues = Readonly<Record<string, string | number | boolean | null | undefined>>;
export interface LiquidOptions {
  variables: LiquidValues;
  preview?: boolean;
  diagnostics?: boolean;
}

function isExample(state: EditorState, pos: number) {
  const root = markdownRoot(state);
  for (let node = root?.resolve(pos, -1); node; node = node.parent ?? undefined) {
    if (["InlineCode", "FencedCode", "CodeBlock", "HTMLBlock", "HTMLTag"].includes(node.name))
      return true;
  }
  // Liquid consumes an entire interpolation before Markdown sees it.
  // Recheck a line with backticks for a code span containing only a variable.
  const line = state.doc.lineAt(pos);
  if (!line.text.includes("`")) return false;
  const inner = markdownLanguage.parser.parse(line.text).resolve(pos - line.from, 1);
  return inner.name === "InlineCode";
}

function variableName(node: SyntaxNode, state: EditorState) {
  if (node.name !== "Interpolation") return null;
  const match = /^\{\{\s*([a-zA-Z_][\w-]*(?:\.[a-zA-Z_][\w-]*)*)\s*\}\}$/.exec(
    state.sliceDoc(node.from, node.to),
  );
  if (
    !match ||
    ["true", "false", "nil", "null", "empty", "blank"].includes(match[1]) ||
    isExample(state, node.from)
  )
    return null;
  return match[1];
}

function valueOf(variables: LiquidValues, name: string) {
  return Object.hasOwn(variables, name) ? variables[name] : undefined;
}

export function variableCompletions(variables: LiquidValues): CompletionSource {
  const options = Object.keys(variables).map((label) => ({ label, type: "variable" }));
  return (context) => {
    const { state, pos } = context;
    if (state.readOnly) return null;
    const token = context.matchBefore(/\{\{\s*[\w.-]*/);
    if (
      !token ||
      syntaxTree(state).resolve(token.from + 1, 1).parent?.name !== "Interpolation" ||
      isExample(state, token.from)
    )
      return null;
    const prefix = token.text.replace(/^\{\{\s*/, "");
    return { from: pos - prefix.length, options, validFor: /^[\w.-]*$/ };
  };
}

/** Return diagnostics for the currently parsed portion of the document. */
export function variableDiagnostics(state: EditorState, variables: LiquidValues): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  syntaxTree(state).iterate({
    enter(ref) {
      if (ref.name !== "Interpolation") return;
      const name = variableName(ref.node, state);
      if (name && valueOf(variables, name) == null) {
        diagnostics.push({
          from: ref.from,
          to: ref.to,
          source: "Liquid",
          severity: "warning",
          message: "Missing value for " + name,
        });
      }
    },
  });
  return diagnostics;
}

export function liquidVariables({
  variables,
  preview = true,
  diagnostics = true,
}: LiquidOptions): Extension {
  const autocomplete = variableCompletions(variables);
  return [
    EditorState.languageData.of(() => [{ autocomplete }]),
    preview
      ? livePreview({
          node: "Interpolation",
          language: "liquid",
          render(node, state) {
            const name = variableName(node, state);
            const value = name && valueOf(variables, name);
            return value == null ? null : String(value);
          },
        })
      : [],
    diagnostics
      ? linter((view) => variableDiagnostics(view.state, variables), {
          needsRefresh: (update) => syntaxTree(update.state) !== syntaxTree(update.startState),
        })
      : [],
  ];
}
