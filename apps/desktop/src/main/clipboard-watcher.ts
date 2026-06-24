import { EventEmitter } from "node:events";
import type { LocalClipboardChange } from "../shared/ipc";

/** Minimal slice of Electron's clipboard module we depend on (keeps this testable). */
export interface ClipboardReader {
  readText(): string;
  readImageDataUrl(): string | null;
}

/**
 * Polls the OS clipboard and emits "change" when the content differs from what
 * we last saw. Desktop is the workhorse for capture because it can read the
 * clipboard continuously in the background, unlike mobile/web.
 *
 * To avoid echo loops, call `suppressNext(value)` right before programmatically
 * writing a received clip into the OS clipboard.
 */
export class ClipboardWatcher extends EventEmitter {
  private timer?: ReturnType<typeof setInterval>;
  private lastText = "";
  private lastImage = "";
  private suppressed = new Set<string>();

  constructor(
    private readonly clipboard: ClipboardReader,
    private readonly intervalMs = 700,
  ) {
    super();
  }

  start(): void {
    if (this.timer) return;
    // Seed with current content so we don't emit the pre-existing clipboard.
    this.lastText = this.clipboard.readText();
    this.lastImage = this.clipboard.readImageDataUrl() ?? "";
    this.timer = setInterval(() => this.poll(), this.intervalMs);
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = undefined;
  }

  /** Mark a value as self-written so the next poll won't re-broadcast it. */
  suppressNext(value: string): void {
    this.suppressed.add(value);
  }

  /** Exposed for tests / manual ticks. */
  poll(): void {
    const text = this.clipboard.readText();
    if (text && text !== this.lastText) {
      this.lastText = text;
      if (this.suppressed.delete(text)) return; // our own write — ignore
      this.emit("change", { type: "text", text } satisfies LocalClipboardChange);
      return;
    }

    const image = this.clipboard.readImageDataUrl() ?? "";
    if (image && image !== this.lastImage) {
      this.lastImage = image;
      if (this.suppressed.delete(image)) return;
      this.emit("change", {
        type: "image",
        dataUrl: image,
      } satisfies LocalClipboardChange);
    }
  }
}
