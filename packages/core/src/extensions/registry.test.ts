import { CompletionContext } from "@codemirror/autocomplete";
import { undo } from "@codemirror/commands";
import { EditorState } from "@codemirror/state";
import { EditorView, runScopeHandlers } from "@codemirror/view";
import { it, expect, vi } from "vitest";

import { availableCommands, runCommand, sthenoConfig } from "../index";
import { markdownCompletions } from "./markdown/completions";

const refund = {
  name: "refund",
  aliases: ["credit"],
  description: "Return payment",
  template: "Hi {{ customer.name }}!\nRefund issued.",
  key: "Ctrl-j",
};
function editor(doc: string) {
  return new EditorView({
    doc,
    selection: { anchor: doc.length },
    extensions: sthenoConfig({ commands: [refund] }),
  });
}
it("uses the same host command from its alias, shortcut and API", async () => {
  const view = editor("Reply /cred");
  const result = await markdownCompletions(
    new CompletionContext(view.state, view.state.doc.length, false),
  );
  expect(result?.options.map((c) => c.label)).toEqual(["/refund"]);
  const option = result!.options[0];
  if (typeof option.apply === "function")
    option.apply(view, option, result!.from, view.state.doc.length);
  expect(view.state.sliceDoc()).toBe("Reply " + refund.template);
  undo(view);
  expect(view.state.sliceDoc()).toBe("Reply /cred");
  view.dispatch({ changes: { from: 0, to: view.state.doc.length } });
  expect(
    runScopeHandlers(view, new KeyboardEvent("keydown", { key: "j", ctrlKey: true }), "editor"),
  ).toBe(true);
  expect(view.state.sliceDoc()).toBe(refund.template);
  expect(runCommand(view, "refund")).toBe(true);
  expect(view.state.sliceDoc()).toBe(refund.template.repeat(2));
  view.destroy();
});

it.each([
  "https://example.org/ref",
  "`/ref|`",
  "```\n/ref|\n```",
  "---\ntitle: /ref|\n---",
  "{{ /ref| }}",
  "[see /ref|](url)",
])("skips non-prose in %s", async (text) => {
  const pos = text.includes("|") ? text.indexOf("|") : text.length;
  const view = editor(text.replace("|", ""));
  view.dispatch({ selection: { anchor: pos } });
  expect(await markdownCompletions(new CompletionContext(view.state, pos, false))).toBeNull();
  view.destroy();
});
it("applies guards and read-only checks to all entry points", async () => {
  const run = vi.fn(() => true);
  const view = new EditorView({
    doc: "/",
    selection: { anchor: 1 },
    extensions: sthenoConfig({
      commands: [{ name: "link", description: "Disabled", when: () => false, run }],
    }),
  });
  expect(availableCommands(view.state).some((c) => c.name === "link")).toBe(false);
  expect(runCommand(view, "link")).toBe(false);
  expect(run).not.toHaveBeenCalled();
  view.setState(
    EditorState.create({ doc: "/", extensions: [sthenoConfig(), EditorState.readOnly.of(true)] }),
  );
  expect(runCommand(view, "bold")).toBe(false);
  expect(await markdownCompletions(new CompletionContext(view.state, 1, false))).toBeNull();
  view.destroy();
});
