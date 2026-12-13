# Development guide

## Setup

Requires Raycast and Node.js 22 or later.

```sh
npm ci
npm run dev
```

## Verification

Run `npm run check` to build the extension, check types, run Raycast lint and run unit tests.

## Architecture

- `src/core/` — Clipboard processing.
- `src/ui/` — UI helpers.
- `src/raycast/` — Raycast API integration.
- `src/paste-last.tsx` — Command interface.
- `tests/` — Automated tests.

## Clipboard behavior

The extension calls `Clipboard.paste` once. It does not call `Clipboard.copy`,
write to a history database, or store clipboard contents.

Raycast controls temporary changes to the system clipboard and history records.
Verify clipboard and history preservation in the native application.

The text transformation preserves whitespace, duplicate items and line breaks.
If a selected item has no text representation, the operation stops before paste.

## Manual verification

- [ ] Paste all supported counts in both orders.
- [ ] Verify saved preferences and temporary overrides.
- [ ] Verify keyboard navigation.
- [ ] Verify clipboard and history preservation.
- [ ] Test invalid inputs and failure recovery.
- [ ] Check for duplicate paste operations.
- [ ] Test light and dark appearance.
- [ ] Test multiple destination applications.

## References

- [Clipboard API](https://developers.raycast.com/api-reference/clipboard)
- [List API](https://developers.raycast.com/api-reference/user-interface/list)
- [Extension best practices](https://developers.raycast.com/information/best-practices)
- [Store and UI guidelines](https://developers.raycast.com/basics/prepare-an-extension-for-store)
