# Paste N

Paste the last 2–6 text items from Raycast Clipboard History in one action.

## Use

1. Enable Raycast Clipboard History.
2. Open **Paste Last N Items**.
3. Select the number of items and press Return.

## Paste order

Set **Default Paste Order** in Raycast Settings → Extensions → Paste N.

- **Oldest First**: paste items in the order in which you copied them.
- **Newest First**: paste the most recent item first.

Press `⌘ P` to change the order for the current command.

## Notes

- Paste N inserts a newline between items.
- If an item has no text, Paste N stops without pasting.
- Paste N does not store clipboard data or send it to external services.

## Constraints

- The Raycast Clipboard API provides access to the six most recent clipboard history items.
- Clipboard history can change during a paste operation.

[Development guide](DEVELOPMENT.md)
