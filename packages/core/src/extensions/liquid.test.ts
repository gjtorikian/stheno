import { CompletionContext } from "@codemirror/autocomplete";
import { Compartment, EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { expect, it } from "vitest";

import { sthenoConfig, variableCompletions, variableDiagnostics, liquidVariables } from "../index";

const variables = {
  "customer.name": "Alice",
  "ticket.number": 0,
  "ticket.open": false,
  "customer.plan": null,
};
it("previews supplied values, reveals source for editing and flags missing data", () => {
  const doc =
    "Hi {{ customer.name }} #{{ ticket.number }} {{ ticket.open }} {{ customer.plan }} {{ missing }}";
  const view = new EditorView({ doc, extensions: sthenoConfig({ liquid: { variables } }) });
  const rendered = () =>
    Array.from(view.dom.querySelectorAll(".stheno-preview"), (el) => el.textContent);
  expect(rendered()).toEqual(["Alice", "0", "false"]);
  view.dispatch({ selection: { anchor: doc.indexOf("name") } });
  expect(rendered()).toEqual(["0", "false"]);
  expect(view.state.sliceDoc()).toBe(doc);
  expect(variableDiagnostics(view.state, variables).map((d) => doc.slice(d.from, d.to))).toEqual([
    "{{ customer.plan }}",
    "{{ missing }}",
  ]);
  view.destroy();
});

it("can switch ticket context without touching the draft", () => {
  const ticket = new Compartment();
  const doc = "Hello {{ customer.name }}!";
  const view = new EditorView({
    doc,
    extensions: sthenoConfig({ extensions: ticket.of(liquidVariables({ variables })) }),
  });
  view.dispatch({
    effects: ticket.reconfigure(liquidVariables({ variables: { "customer.name": "<b>Bob</b>" } })),
  });
  expect(view.dom.querySelector(".stheno-preview")?.textContent).toBe("<b>Bob</b>");
  expect(view.dom.querySelector("b")).toBeNull();
  expect(view.state.sliceDoc()).toBe(doc);
  view.destroy();
});

it("does not treat filters, literals, raw text or code examples as missing values", () => {
  const doc = [
    "---",
    "title: {{ hidden }}",
    "---",
    "",
    "Use `{{ example }}`",
    "{{ amount | money }} {{ true }}",
    "{% raw %}{{ x }}{% endraw %}",
    "```",
    "{{ code }}",
    "```",
  ].join("\n");
  const state = EditorState.create({ doc, extensions: sthenoConfig() });
  expect(variableDiagnostics(state, {})).toEqual([]);
});

it("previews only explicitly supplied paths", () => {
  const state = EditorState.create({
    doc: "{{ constructor }} {{ toString }}",
    extensions: sthenoConfig(),
  });
  expect(variableDiagnostics(state, {})).toHaveLength(2);
});

it("completes partial paths in output expressions only", async () => {
  const complete = variableCompletions(variables);
  for (const doc of ["Hi {{ customer.na", "{{ ", "{{"]) {
    const state = EditorState.create({ doc, extensions: sthenoConfig() });
    const result = await complete(new CompletionContext(state, doc.length, false));
    expect(result?.options.map((c) => c.label)).toContain("customer.name");
    expect(result?.from).toBe(doc.indexOf("customer") < 0 ? doc.length : doc.indexOf("customer"));
  }
  for (const doc of ["Hi customer.na", "{% raw %}{{ cust", "```\n{{ cust", "{{ name | cust"]) {
    const state = EditorState.create({ doc, extensions: sthenoConfig() });
    expect(await complete(new CompletionContext(state, doc.length, false))).toBeNull();
  }
});
