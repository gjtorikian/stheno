import { autocompletion, closeBrackets, type CompletionSource } from "@codemirror/autocomplete";
import { history } from "@codemirror/commands";
import { json } from "@codemirror/lang-json";
import { bracketMatching, indentOnInput } from "@codemirror/language";
import { highlightSelectionMatches } from "@codemirror/search";
import type { Extension } from "@codemirror/state";
import { EditorState } from "@codemirror/state";
import { drawSelection, dropCursor, EditorView, highlightSpecialChars } from "@codemirror/view";

import { LANGUAGE, markdownWithFrontmatterConfig } from "./config";
import { KEYBINDINGS, keymaps } from "./extensions/keybinding";
import { liquidVariables, type LiquidOptions } from "./extensions/liquid";
import { markdownCompletions } from "./extensions/markdown/completions";
import { lists } from "./extensions/markdown/decorations/container_block/lists";
import { inlineCode } from "./extensions/markdown/decorations/inline/code";
import {
  fencedCode,
  languageCompletions,
} from "./extensions/markdown/decorations/leaf_block/fenced_code";
import { frontmatter } from "./extensions/markdown/decorations/leaf_block/frontmatter";
import "./styles/inject";
import { heading } from "./extensions/markdown/decorations/leaf_block/heading";
import { horizontalRule } from "./extensions/markdown/decorations/leaf_block/horizontal_rule";
import { linkPreviews } from "./extensions/markdown/decorations/preview";
import { commandRegistry, defaultCommands, type SthenoCommand } from "./extensions/registry";
import { writingTools, type WritingOptions } from "./extensions/writing";
import { sthenoHighlighting, themeExtensions, type ThemePreference } from "./themes/index";

export { writingTools, writingDiagnostics, type WritingOptions } from "./extensions/writing";

export {
  liquidVariables,
  variableDiagnostics,
  variableCompletions,
  type LiquidOptions,
  type LiquidValues,
} from "./extensions/liquid";

export {
  availableCommands,
  runCommand,
  toolbarCommands,
  defaultCommands,
  type SthenoCommand,
} from "./extensions/registry";

// Re-export disableable decorations
export { images } from "./extensions/markdown/decorations/leaf_block/image";
export {
  livePreview,
  linkPreviews,
  type LivePreviewOptions,
} from "./extensions/markdown/decorations/preview";

// Re-export event system for programmatic use
export {
  createEventExtensions,
  type SthenoEventHandlers,
  type SelectionRange,
  type ViewUpdate,
} from "./events";

// Re-export style utilities
export { injectStyles, removeStyles, getStyles } from "./styles/inject";

// Re-export theme system
export {
  THEME,
  type ThemePreference,
  setupThemeListener,
  setThemePreference,
  themeFromProps,
  toggleTheme,
  setDarkTheme,
  setLightTheme,
  yettoDark,
  yettoLight,
  sthenoHighlighting,
  sthenoHighlightStyle,
} from "./themes/index";

// Re-export compartments for advanced usage
export { LANGUAGE } from "./config";
export { KEYBINDINGS } from "./extensions/keybinding";

// Re-export commands for programmatic use (toolbar buttons, etc.)
export { createWrapTextCommand } from "./extensions/markdown/commands/inline";
export { createMultiLineCommand } from "./extensions/markdown/commands/container_block";
export { createLeafBlockCommand } from "./extensions/markdown/commands/leaf_block";

// Re-export keybindings (for keyboard shortcuts)
export {
  BoldText,
  BulletedList,
  CodeText,
  FencedCode,
  HorizontalRule,
  ItalicText,
  LinkText,
  OrderedList,
  QuoteBlock,
  StrikethroughText,
  TaskList,
} from "./extensions/markdown/commands/index";

export interface SthenoOptions {
  language?: "markdown" | "json";
  theme?: ThemePreference;
  decorations?: boolean;
  livePreview?: boolean;
  liquid?: LiquidOptions;
  writing?: WritingOptions;
  keybindings?: boolean;
  commands?: readonly SthenoCommand[];
  slashCommands?: boolean;
  completions?: readonly CompletionSource[];
  extensions?: Extension;
}

export function sthenoConfig(options: SthenoOptions = {}): Extension[] {
  const markdown = options.language !== "json";
  const commands = new Map((markdown ? defaultCommands : []).map((cmd) => [cmd.name, cmd]));
  for (const command of options.commands ?? []) commands.set(command.name, command);
  const registry = Array.from(commands.values());
  const sources = [...(options.completions ?? [])];
  if (markdown) sources.push(languageCompletions);
  if (markdown && options.slashCommands !== false) sources.push(markdownCompletions);
  return [
    commandRegistry.of(registry),
    highlightSpecialChars(),
    history(),
    drawSelection(),
    dropCursor(),
    EditorView.lineWrapping,
    EditorState.allowMultipleSelections.of(true),
    autocompletion(),
    EditorState.languageData.of(() => sources.map((autocomplete) => ({ autocomplete }))),
    highlightSelectionMatches(),
    indentOnInput(),
    bracketMatching(),
    closeBrackets(),
    KEYBINDINGS.of(options.keybindings === false ? [] : keymaps(registry)),
    themeExtensions(options.theme),
    LANGUAGE.of(markdown ? markdownWithFrontmatterConfig() : json()),
    sthenoHighlighting,
    markdown && options.decorations !== false
      ? [heading(), lists(), horizontalRule(), fencedCode(), frontmatter(), inlineCode()]
      : [],
    markdown && options.livePreview && options.decorations !== false ? linkPreviews() : [],
    markdown && options.liquid
      ? liquidVariables({
          ...options.liquid,
          preview: options.decorations !== false && options.liquid.preview !== false,
        })
      : [],
    markdown && options.writing ? writingTools(options.writing) : [],
    options.extensions ?? [],
  ];
}

// Keep accepting legacy aliases such as "md".
export const getSthenoConfig = (lang: string, ...extensions: Extension[]) => ({
  extensions: sthenoConfig({ language: lang === "json" ? "json" : "markdown", extensions }),
});
