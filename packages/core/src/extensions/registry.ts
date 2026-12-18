import { Facet, type EditorState } from "@codemirror/state";
import type { Command, EditorView, KeyBinding } from "@codemirror/view";

import {
  BoldText,
  ItalicText,
  CodeText,
  LinkText,
  StrikethroughText,
  QuoteBlock,
  OrderedList,
  BulletedList,
  TaskList,
  FencedCode,
  HorizontalRule,
} from "./markdown/commands";

export type SthenoCommand = {
  name: string;
  description: string;
  aliases?: readonly string[];
  key?: string;
  mac?: string;
  when?: (state: EditorState) => boolean;
} & ({ template: string; run?: never } | { run: Command; template?: never });

function builtin(name: string, description: string, { key, mac, run }: KeyBinding): SthenoCommand {
  return { name, description, key, mac, run: run! };
}

export const defaultCommands: readonly SthenoCommand[] = [
  builtin("bold", "Bold", BoldText),
  builtin("italic", "Italic", ItalicText),
  builtin("code", "Inline code", CodeText),
  builtin("link", "Insert link", LinkText),
  builtin("strikethrough", "Strikethrough", StrikethroughText),
  builtin("quote", "Blockquote", QuoteBlock),
  builtin("orderedList", "Numbered list", OrderedList),
  builtin("bulletList", "Bullet list", BulletedList),
  builtin("taskList", "Task list", TaskList),
  builtin("codeBlock", "Fenced code block", FencedCode),
  builtin("horizontalRule", "Horizontal rule", HorizontalRule),
  { name: "image", description: "Insert image", template: "![alt text](url)" },
];

export const commandRegistry = Facet.define<readonly SthenoCommand[], readonly SthenoCommand[]>({
  combine: (groups) => groups.flat(),
});

export function availableCommands(state: EditorState) {
  if (state.readOnly) return [];
  return state.facet(commandRegistry).filter((command) => command.when?.(state) ?? true);
}

export function runCommand(view: EditorView, name: string): boolean {
  const { state } = view;
  const command = availableCommands(state).find((item) => item.name === name);
  if (!command) return false;
  if (command.run) return command.run(view);
  view.dispatch({ ...state.replaceSelection(command.template), userEvent: "input.complete" });
  return true;
}

/** Bind framework toolbar callbacks once, resolving the current view at invocation. */
export function toolbarCommands(getView: () => EditorView | null) {
  function bind(name: string) {
    return () => {
      const view = getView();
      if (view && runCommand(view, name)) view.focus();
    };
  }
  return {
    bold: bind("bold"),
    italic: bind("italic"),
    code: bind("code"),
    link: bind("link"),
    strikethrough: bind("strikethrough"),
    quote: bind("quote"),
    orderedList: bind("orderedList"),
    bulletList: bind("bulletList"),
    taskList: bind("taskList"),
    codeBlock: bind("codeBlock"),
    horizontalRule: bind("horizontalRule"),
  };
}
