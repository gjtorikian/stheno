import { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { expect, it, vi } from "vitest";

import { sthenoConfig, writingDiagnostics } from "../index";

const check = {
  terminology: { ticket: "request", "C++": "C plus plus" },
  tone: { obviously: "Explain this step." },
  placeholders: ["[NAME]", "TODO"],
};
function state(doc: string) {
  return EditorState.create({ doc, extensions: sthenoConfig() });
}

it("finds literal terms on word boundaries and offers a guarded replacement", async () => {
  const view = new EditorView({ state: state("Ticket, tickets and C++. Obviously [NAME] TODO") });
  const found = await writingDiagnostics(view.state, check);
  expect(found.map((d) => [d.source, view.state.sliceDoc(d.from, d.to)])).toEqual([
    ["Terminology", "Ticket"],
    ["Terminology", "C++"],
    ["Tone", "Obviously"],
    ["Placeholder", "[NAME]"],
    ["Placeholder", "TODO"],
  ]);
  const first = found[0];
  first.actions![0].apply(view, first.from, first.to);
  expect(view.state.sliceDoc()).toBe("request, tickets and C++. Obviously [NAME] TODO");
  first.actions![0].apply(view, first.from, first.to);
  expect(view.state.sliceDoc()).toBe("request, tickets and C++. Obviously [NAME] TODO");
  view.destroy();
});

it("checks prose and link labels while skipping code, frontmatter, URLs and Liquid", async () => {
  const draft = state(
    [
      "---",
      "title: ticket",
      "---",
      "",
      "[ticket](https://example.org/ticket)",
      "{{ ticket.number }} `TODO`",
      "```",
      "obviously",
      "```",
    ].join("\n"),
  );
  const found = await writingDiagnostics(draft, check);
  expect(found.map((d) => draft.sliceDoc(d.from, d.to))).toEqual(["ticket"]);
});

it("flags missing links locally and only passes static targets to the supplied resolver", async () => {
  const draft = state("[add]() [x](url) [a](gone) [b](gone) [c](here) [d]({{ url }}) [ref][k]");
  const links = vi.fn(async (url: string) => url !== "gone");
  const found = await writingDiagnostics(draft, { links });
  expect(links).toHaveBeenCalledTimes(2);
  expect(found.map((d) => draft.sliceDoc(d.from, d.to))).toEqual(["()", "url", "gone", "gone"]);
  expect(await writingDiagnostics(draft, { links: false })).toEqual([]);
});

it("treats lookup failures as unknown and leaves independent findings intact", async () => {
  const draft = state("TODO [article](doc)");
  const result = await writingDiagnostics(draft, {
    ...check,
    links: async () => {
      throw new Error("offline");
    },
  });
  expect(result.map((d) => d.source)).toEqual(["Placeholder"]);
});
