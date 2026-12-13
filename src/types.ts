export type ClipboardPort = Readonly<{
  readText: (offset: number) => Promise<string | undefined>;
  pasteText: (text: string) => Promise<void>;
}>;

type ReadFailure = Readonly<{ ok: false; reason: "unavailable" | "read-failed" }>;

export type PasteResult =
  | Readonly<{ ok: true }>
  | ReadFailure
  | Readonly<{ ok: false; reason: "invalid-count" | "paste-failed" }>;

export type PreparedPaste = Readonly<{ ok: true; text: string }> | ReadFailure;
