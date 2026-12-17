import { syntaxTree } from "@codemirror/language";
import { linter, type Diagnostic, type LintSource } from "@codemirror/lint";
import type { EditorState, Extension } from "@codemirror/state";

import { iterateOverlayNodesInRange } from "./markdown/decorations/util";

export interface WritingOptions {
  /** Map terms to preferred replacements. */
  terminology?: Readonly<Record<string, string>>;
  /** Map phrases to editorial advice. */
  tone?: Readonly<Record<string, string>>;
  placeholders?: readonly string[];
  /** Return false for a broken destination, undefined if unknown. No network access by default. */
  links?: boolean | ((url: string) => boolean | undefined | Promise<boolean | undefined>);
  /** Additional CodeMirror lint sources for application-specific rules. */
  rules?: readonly LintSource[];
}

interface Span {
  from: number;
  to: number;
}
interface Finding extends Span {
  source: string;
  message: string;
  replacement?: string;
}
const nonProse = new Set([
  "FencedCode",
  "CodeBlock",
  "InlineCode",
  "HTMLBlock",
  "HTMLTag",
  "URL",
  "LinkTitle",
  "LinkLabel",
  "LinkReference",
]);

function phraseMatch(phrase: string) {
  const literal = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const before = /^[\p{L}\p{N}_]/u.test(phrase) ? "(?<![\\p{L}\\p{N}_])" : "";
  const after = /[\p{L}\p{N}_]$/u.test(phrase) ? "(?![\\p{L}\\p{N}_])" : "";
  return new RegExp(before + literal + after, "giu");
}

function proseRules(options: WritingOptions) {
  return [
    ...Object.entries(options.terminology ?? {}).map(([phrase, replacement]) => ({
      phrase,
      source: "Terminology",
      message: "Use “" + replacement + "” instead.",
      replacement,
    })),
    ...Object.entries(options.tone ?? {}).map(([phrase, message]) => ({
      phrase,
      source: "Tone",
      message,
    })),
    ...(options.placeholders ?? []).map((phrase) => ({
      phrase,
      source: "Placeholder",
      message: "Replace “" + phrase + "” before sending.",
    })),
  ]
    .filter((rule) => rule.phrase.length)
    .map(({ phrase, ...rule }) => ({ ...rule, pattern: phraseMatch(phrase) }));
}

function diagnostic(
  { from, to, source, message, replacement }: Finding,
  state: EditorState,
): Diagnostic {
  const original = state.sliceDoc(from, to);
  return {
    from,
    to,
    source,
    message,
    severity: "warning",
    actions:
      replacement === undefined || state.readOnly
        ? []
        : [
            {
              name: "Replace",
              apply(view, start, end) {
                if (!view.state.readOnly && view.state.sliceDoc(start, end) === original) {
                  view.dispatch({
                    changes: { from: start, to: end, insert: replacement },
                    userEvent: "input",
                  });
                }
              },
            },
          ],
  };
}

function writingSource(options: WritingOptions) {
  const rules = proseRules(options);
  return async (state: EditorState) => {
    const results: Diagnostic[] = [];
    const excluded: Span[] = [];
    const targets = new Map<string, Span[]>();
    const limit = syntaxTree(state).length;
    syntaxTree(state).iterate({
      enter(node) {
        if (["Interpolation", "Tag", "EndTag", "RawDirective", "Comment"].includes(node.name)) {
          excluded.push({ from: node.from, to: node.to });
          return false;
        }
      },
    });
    iterateOverlayNodesInRange(state, 0, limit, (node) => {
      if (nonProse.has(node.name)) excluded.push({ from: node.from, to: node.to });
      if (options.links === false || (node.name !== "Link" && node.name !== "Image")) return;
      const marks = node.getChildren("LinkMark");
      if (marks.length < 4) return; // reference link
      const start = marks[2].to,
        end = marks[3].from;
      if (state.sliceDoc(start, end).includes("{{")) return;
      const dest = node.getChild("URL");
      const url = dest ? state.sliceDoc(dest.from, dest.to) : "";
      const span = dest
        ? { from: dest.from, to: dest.to }
        : { from: marks[2].from, to: marks[3].to };
      const spans = targets.get(url) ?? [];
      spans.push(span);
      targets.set(url, spans);
    });

    function checkText(from: number, to: number) {
      if (from >= to || !rules.length) return;
      const text = state.sliceDoc(from, to);
      for (const { pattern, ...rule } of rules) {
        for (const m of text.matchAll(pattern)) {
          const start = from + m.index;
          results.push(diagnostic({ ...rule, from: start, to: start + m[0].length }, state));
        }
      }
    }
    let offset = 0;
    for (const span of excluded.sort((a, b) => a.from - b.from)) {
      checkText(offset, span.from);
      offset = Math.max(offset, span.to);
    }
    checkText(offset, limit);

    const check = options.links;
    await Promise.all(
      Array.from(targets, async ([url, spans]) => {
        let message: string;
        if (!url || url === "url" || /^https?:\/\/?$/i.test(url))
          message = "Add a link destination.";
        else {
          if (typeof check !== "function") return;
          try {
            if ((await check(url)) !== false) return;
          } catch {
            // A failed lookup says nothing about the target.
            return;
          }
          message = "Link destination could not be found.";
        }
        for (const span of spans)
          results.push(diagnostic({ ...span, source: "Link", message }, state));
      }),
    );
    return results.sort((a, b) => a.from - b.from);
  };
}

/** Run the built-in checks on the parsed portion of a draft. */
export function writingDiagnostics(state: EditorState, options: WritingOptions) {
  return writingSource(options)(state);
}

export function writingTools(options: WritingOptions): Extension {
  const check = writingSource(options);
  return [
    linter((view) => check(view.state), {
      needsRefresh: (update) => syntaxTree(update.state) !== syntaxTree(update.startState),
    }),
    ...(options.rules ?? []).map((rule) => linter(rule)),
  ];
}
