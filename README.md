# Paste N

Paste the last 2–6 clipboard text items directly into the active application with one action.

## Use

1. Enable Raycast Clipboard History.
2. Open **Paste Last N Items** (assign a hotkey or alias such as `pn` in Raycast settings).
3. Type a number or select a count and press Return.

Choose **Default Paste Order** in Raycast Settings → Extensions → Paste N:

- **Oldest First**: follows chronological copy order among the selected items.
- **Newest First**: follows Clipboard History display order.

The command opens with the saved default selected and listed first, marked `(Default)`.
Raycast supplies the initial default from the extension manifest (`package.json`).
Use the search bar dropdown (⌘ P) to override the order for the current command only.
Opening the command again restores the saved preference.

A newline separates items. Original whitespace, duplicate entries and line breaks are
preserved. If any selected item has no text representation, the entire operation stops
with an error; it does not skip entries.

The extension calls Raycast's Clipboard.paste API once and never calls Clipboard.copy,
writes to a history database, or stores clipboard contents. Raycast controls any
temporary clipboard changes and history recording during paste; preservation of the
system clipboard and history must be confirmed in the native application.

## Development

Requires macOS with Raycast and Node.js 22 or later (Node 24 recommended).

```sh
npm install
npm run dev
```

Run `npm run check` for the production build, generated preference types, type checking,
Raycast lint and unit tests.
Unit tests use Node's built-in test runner; they do not require Raycast.
Preference contract tests are separate from clipboard behavior tests.
The build generates Raycast's preference types before type checking a clean checkout.

## Design

- `src/core/paste.ts`: validates counts and prepares text with pure functions. An injected
  clipboard port performs reads and one paste. Every read settles before the operation ends.
- `src/ui/order-options.ts`: pure dropdown labels and default-first ordering.
- `src/raycast/clipboard.ts`: native API adapter and the documented history limit.
- `src/paste-last.tsx`: native searchable List and primary paste action.

The API supports offsets 0–5. The UI and core use the adapter's limit rather than
duplicating it. If the API expands, update the limit after validating the new offsets.

There is no external runtime service, telemetry, clipboard cache, or background polling.
The domain uses explicit result variants; failed reads cannot produce a paste payload.
Clipboard history reads are not transactional; avoid copying other content while pasting.

## Native acceptance checklist

- [ ] Copy six distinct text items; paste 2 and 6 into TextEdit and verify both paste order preferences.
- [ ] Set each default, verify the dropdown order and label, override it, and reopen the command.
- [ ] Confirm a hotkey opens the command and typing a number selects its row.
- [ ] Compare system clipboard and Raycast history before and after paste.
- [ ] Test insufficient history, non-text entries and disabled Clipboard History.
- [ ] Test rapid Return presses and failure recovery, including invalid preference recovery.
- [ ] Check the interface in light and dark appearance and a second destination app.

## References

- [Clipboard API](https://developers.raycast.com/api-reference/clipboard)
- [List API](https://developers.raycast.com/api-reference/user-interface/list)
- [Extension best practices](https://developers.raycast.com/information/best-practices)
- [Store and UI guidelines](https://developers.raycast.com/basics/prepare-an-extension-for-store)
