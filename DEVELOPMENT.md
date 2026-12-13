# Development guide

## Setup

Requires macOS, Raycast and Node.js 22 or later. Node.js 24 is recommended.

```sh
npm ci
npm run dev
```

## Verification

Run `npm run check` to build the extension, check types, run Raycast lint and run unit tests.

The build generates the Raycast preference types before the type check.
Unit tests use the Node.js test runner and do not require Raycast.
Preference tests and clipboard tests are in separate files.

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

## Clipboard behavior

The extension calls `Clipboard.paste` once. It does not call `Clipboard.copy`,
write to a history database, or store clipboard contents.

Raycast controls temporary changes to the system clipboard and history records.
Verify clipboard and history preservation in the native application.

The text transformation preserves whitespace, duplicate items and line breaks.
If a selected item has no text representation, the operation stops before paste.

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
