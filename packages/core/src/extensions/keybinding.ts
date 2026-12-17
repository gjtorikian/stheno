import { closeBracketsKeymap, completionKeymap } from "@codemirror/autocomplete";
import {
  defaultKeymap as codemirrorDefaultKeymap,
  historyKeymap,
  indentLess,
  indentMore,
} from "@codemirror/commands";
import { lintKeymap } from "@codemirror/lint";
import { searchKeymap } from "@codemirror/search";
import type { Extension } from "@codemirror/state";
import { Compartment, Transaction } from "@codemirror/state";
import type { KeyBinding } from "@codemirror/view";
import { keymap } from "@codemirror/view";

import { runCommand, type SthenoCommand } from "./registry";

// technically, this can all be done with `indentWithTab`: https://codemirror.net/examples/tab/
// this adds some extra niceities, and servers as an overall demonstration of how to add custom keybindings;
// we are breaking W3C Web Content Accessibility Guidelines, see link for more information
const customKeybindings: KeyBinding[] = [
  {
    key: "Tab",
    run: ({ dispatch, state }) => {
      if (state.readOnly) return false;
      if (state.selection.ranges.some((r) => !r.empty)) {
        return indentMore({ dispatch, state });
      }
      dispatch(
        state.update(state.replaceSelection("\t"), {
          annotations: Transaction.userEvent.of("input"),
          scrollIntoView: true,
        }),
      );

      return true;
    },
    shift: indentLess,
  },
];

export const KEYBINDINGS = new Compartment();

const defaultKeymap = codemirrorDefaultKeymap
  // Disabling cmd + enter
  .filter((conf) => conf.key !== "Mod-Enter");

export const keymaps = (commands: readonly SthenoCommand[]): Extension => {
  const formatting = commands
    .filter((cmd) => cmd.key || cmd.mac)
    .map(
      ({ name, key, mac }): KeyBinding => ({
        key,
        mac,
        run: (view) => runCommand(view, name),
      }),
    );
  return keymap.of([
    ...formatting,
    ...defaultKeymap,
    ...customKeybindings,
    ...lintKeymap,
    ...completionKeymap,
    ...historyKeymap,
    ...searchKeymap,
    ...closeBracketsKeymap,
  ]);
};
