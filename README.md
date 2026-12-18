# Stheno

Stheno is a CodeMirror 6 editor toolkit for support teams writing in Markdown. The editor keeps the source text editable while showing formatting, syntax highlighting, and optional image previews. It also supports JSON configuration files.

## Usage

Use the core directly or choose a [React](packages/react), [Vue](packages/vue), or [Svelte](packages/svelte) component. Each component accepts an initial `options` object with the same settings as `sthenoConfig`.

```ts
import { EditorView } from "@codemirror/view";
import { sthenoConfig, type SthenoOptions } from "@yettoapp/stheno";

const options: SthenoOptions = {
  language: "markdown", // or "json"
  theme: "system", // or "light" or "dark"
  decorations: true,
  keybindings: true,
  completions: [], // additional CodeMirror completion sources
  extensions: [], // host extensions
};
const view = new EditorView({ parent: document.body, extensions: sthenoConfig(options) });
// Call view.destroy() when unmounting.
```

The defaults above enable Markdown with Liquid and YAML frontmatter. JSON uses its own parser and skips Markdown formatting shortcuts and decorations. System theme changes are scoped to each editor.

### Stimulus and native forms

At Yetto, we use Stimulus.js to provide Stheno as part of our application, and assume that you're placing the editor in an HTML Form element.

To provide a minimal example, this is a simplified version of a real Stheno controller:

```typescript
import { Controller } from "@hotwired/stimulus"
import { EditorView } from "@codemirror/view"
import { EditorState, Transaction } from "@codemirror/state"
import { getSthenoConfig } from "@yettoapp/stheno"

// data-controller="stheno"
export default class SthenoController extends Controller {

  // data-stheno-target="editor"
  // data-stheno-target="formInput"
  static targets: string[] = ['editor', 'formInput']

  // data-stheno-lang-value="markdown | json"
  static values = {
    lang: {
      type: String,
      default: "markdown",
    }
  }

  connect() {
    this.view = new EditorView({
      parent: this.editorTarget,
      state: EditorState.create(getSthenoConfig(this.langValue))
    })
  }

  submit() {
    // Update the hidden form input with the state of the editor
    // That way normal HTML form submission mechanics will work
    // with the editor
    this.formInputTarget.value = this.view.state.doc.toString()

    // Dispatch a transaction to clear the editor
    this.view.dispatch({
      changes: [{
        from: 0,
        to: this.view.state.doc.length,
        insert: ""
      }]
    })
  }
}
```

Which allows us to have the following HTML structure for the editor:

```html
<form action="/comment"
      method="POST"
      data-controller="stheno"
      data-stheno-lang-value="markdown"
  >
    <!-- INSERT TOOLBARS OR OTHER FORM INPUTS HERE -->
    <input type="hidden" data-stheno-target="formInput" name="comment" id="comment">
    <div data-stheno-target="editor">
      <!-- Stheno will be here -->
    </div>
    <button data-action="stheno#submit">Submit</button>
  </form>
```

That way Stheno can handle all the presentation and functionality for the editor _without_ requiring you to deal with the form submission.

## Inspirations

* https://github.com/yeliex/codemirror-extensions
* https://github.com/silverbulletmd/silverbullet

## Live previews

Pass `livePreview: true` to `sthenoConfig` to show links as their labels. Move a cursor into the label or click it to edit the original Markdown. The underlying text, undo history and form submission keep the source. To preview another single-line construct, register a CodeMirror extension.

```ts
import { livePreview, sthenoConfig } from "@yettoapp/stheno";

const extensions = sthenoConfig({
  extensions: livePreview({
    node: "InlineCode",
    render: (node, state) => state.sliceDoc(node.firstChild!.to, node.lastChild!.from),
  }),
});
```

The renderer returns plain text. Return `null` to leave the source visible. Preview only immutable data available synchronously in the editor state.

## Liquid variables

Pass a flat map of known paths to offer completion inside `{{ … }}`, show sample values inline, and underline missing values. A null or undefined entry offers a completion but still warns the writer. Set `preview` or `diagnostics` to false to disable either feature.

```ts
const extensions = sthenoConfig({
  liquid: {
    variables: { "customer.name": "Alice", "ticket.number": 4821, "customer.plan": null },
  },
});
```

To change context as a ticket changes, use the standalone extension in a CodeMirror compartment instead of supplying the `liquid` option.

```ts
import { Compartment } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { liquidVariables, sthenoConfig } from "@yettoapp/stheno";

const ticket = new Compartment();
const view = new EditorView({
  doc: "Hello {{ customer.name }}!",
  extensions: sthenoConfig({
    extensions: ticket.of(liquidVariables({ variables: { "customer.name": "Alice" } })),
  }),
});
view.dispatch({
  effects: ticket.reconfigure(liquidVariables({ variables: { "customer.name": "Bob" } })),
});
```

The draft stays unchanged. The helper recognizes simple output paths and displays plain text. Filters, conditions and complex expressions remain source text. Use your application's Liquid renderer for final validation and delivery.

## Writing checks

Use `sthenoConfig({ writing: { terminology: { "end user": "customer" }, tone: { obviously: "Explain this step." }, placeholders: ["TODO"] } })` or add the standalone `writingTools` extension. The [support reply guide](website/src/content/docs/writing.mdx) shows how to register a refund template, supply a link checker, and combine rules with Liquid previews.
