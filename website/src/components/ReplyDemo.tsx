import { setDiagnosticsEffect } from "@codemirror/lint";
import { Compartment } from "@codemirror/state";
import { liquidVariables, type SthenoOptions } from "@yettoapp/stheno";
import { SthenoEditor, type SthenoEditorRef } from "@yettoapp/stheno-react";
import { useRef, useState } from "react";

const refund = {
  name: "refund",
  aliases: ["credit"],
  description: "Confirm a refund",
  template:
    "Hi {{ customer.name }},\n\nWe issued your refund of {{ refund.amount }} on {{ refund.date }}. Your bank may take a few days to post it.\n\nThanks,\nSam",
};
function ticket(hasDate: boolean) {
  return liquidVariables({
    variables: {
      "customer.name": "Alice",
      "refund.amount": "$42.00",
      "refund.date": hasDate ? "December 12" : null,
    },
  });
}

export default function ReplyDemo() {
  const editor = useRef<SthenoEditorRef>(null);
  const [context] = useState(() => new Compartment());
  const [hasDate, setHasDate] = useState(false);
  const [notes, setNotes] = useState<string[] | null>(null);
  const options: SthenoOptions = {
    commands: [refund],
    extensions: context.of(ticket(false)),
    writing: {
      terminology: { "end user": "customer" },
      tone: { obviously: "Explain the next step without assuming prior knowledge." },
      placeholders: ["TODO", "[NAME]"],
    },
  };

  function toggleDate() {
    editor.current?.view?.dispatch({ effects: context.reconfigure(ticket(!hasDate)) });
    setHasDate(!hasDate);
    setNotes(null);
  }

  return (
    <div className="not-prose grid gap-5 lg:grid-cols-[1.5fr_1fr]">
      <div className="min-w-0">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="font-semibold">Reply to Alice</h3>
          <button
            type="button"
            className="toolbar-btn text-sm"
            onClick={() => {
              editor.current?.setValue("");
              editor.current?.focus();
            }}
          >
            Clear draft
          </button>
        </div>
        <SthenoEditor
          ref={editor}
          defaultValue={refund.template}
          options={options}
          imageConfig={null}
          minHeight="220px"
          onUpdate={(update) => {
            if (update.docChanged) setNotes(null);
            for (const tr of update.transactions) {
              for (const effect of tr.effects) {
                if (effect.is(setDiagnosticsEffect)) {
                  setNotes(effect.value.map((d) => d.message));
                }
              }
            }
          }}
        />
      </div>
      <div className="rounded-lg border border-[var(--border-color)] bg-[var(--page-bg)] p-5">
        <h3 className="font-semibold mb-3">Before you send</h3>
        <div aria-live="polite" className="text-sm mb-4">
          {notes === null ? (
            "Checking the draft…"
          ) : notes.length ? (
            <ul className="list-disc pl-5 space-y-1">
              {notes.map((note, i) => (
                <li key={i}>{note}</li>
              ))}
            </ul>
          ) : (
            "No suggestions for this draft."
          )}
        </div>
        <button
          type="button"
          className="rounded-md px-3 py-2 text-sm bg-purple-600 text-white hover:bg-purple-700"
          onClick={toggleDate}
        >
          {hasDate ? "Remove refund date" : "Supply refund date"}
        </button>
        <p className="mt-4 text-sm leading-relaxed">
          Click a value to edit its Liquid source. Clear the draft and type <code>/refund</code> to
          insert the reply again. Try adding <code>TODO</code> or <code>obviously</code> to see the
          writing checks.
        </p>
      </div>
    </div>
  );
}
