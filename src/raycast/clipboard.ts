import { Clipboard } from "@raycast/api";
import type { ClipboardPort } from "../core/paste";

// Raycast documents offsets 0 through 5. Update this when the API changes.
export const MAX_HISTORY_ITEMS = 6;

export const clipboard: ClipboardPort = {
  readText: (offset) => Clipboard.readText({ offset }),
  pasteText: (text) => Clipboard.paste(text),
};
