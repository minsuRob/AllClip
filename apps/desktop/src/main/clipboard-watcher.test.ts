import { describe, expect, it } from "vitest";
import { ClipboardWatcher, type ClipboardReader } from "./clipboard-watcher";
import type { LocalClipboardChange } from "../shared/ipc";

class FakeClipboard implements ClipboardReader {
  text = "";
  image: string | null = null;
  readText() {
    return this.text;
  }
  readImageDataUrl() {
    return this.image;
  }
}

describe("ClipboardWatcher", () => {
  it("emits on new text but not on the seeded value", () => {
    const fake = new FakeClipboard();
    fake.text = "preexisting";
    const w = new ClipboardWatcher(fake);
    const events: LocalClipboardChange[] = [];
    w.on("change", (e) => events.push(e));

    w.start(); // seeds with "preexisting"
    w.poll(); // no change
    expect(events).toHaveLength(0);

    fake.text = "copied text";
    w.poll();
    expect(events).toEqual([{ type: "text", text: "copied text" }]);
    w.stop();
  });

  it("suppresses a self-written value (no echo loop)", () => {
    const fake = new FakeClipboard();
    const w = new ClipboardWatcher(fake);
    const events: LocalClipboardChange[] = [];
    w.on("change", (e) => events.push(e));
    w.start();

    // Simulate writing a received clip into the OS clipboard.
    w.suppressNext("from-peer");
    fake.text = "from-peer";
    w.poll();
    expect(events).toHaveLength(0); // suppressed

    // A subsequent genuine copy of the same value still emits.
    fake.text = "another";
    w.poll();
    fake.text = "from-peer";
    w.poll();
    expect(events.map((e) => e.text)).toEqual(["another", "from-peer"]);
    w.stop();
  });

  it("detects image changes", () => {
    const fake = new FakeClipboard();
    const w = new ClipboardWatcher(fake);
    const events: LocalClipboardChange[] = [];
    w.on("change", (e) => events.push(e));
    w.start();

    fake.image = "data:image/png;base64,AAAA";
    w.poll();
    expect(events).toEqual([
      { type: "image", dataUrl: "data:image/png;base64,AAAA" },
    ]);
    w.stop();
  });
});
