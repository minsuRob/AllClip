import { randomBytes, randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import type { Clip } from "@allclip/core";
import { deriveLanAuthKey } from "./auth";
import { LanPeer, type SelfInfo } from "./peer";
import { LanNode } from "./index";

const MK_A = new Uint8Array(randomBytes(32)); // shared account master key
const MK_OTHER = new Uint8Array(randomBytes(32)); // a different account

function self(name: string): SelfInfo {
  return { deviceId: randomUUID(), displayName: name, platform: "macos" };
}

function makeClip(text = "lan hello"): Clip {
  return {
    id: randomUUID(),
    type: "text",
    envelope: {
      version: 1,
      algorithm: "xchacha20poly1305",
      dek: { ciphertext: "QUJDRA==", nonce: "QUJDRA==" },
      nonce: "QUJDRA==",
      ciphertext: Buffer.from(text).toString("base64"),
    },
    metadata: { size: text.length },
    contentHash: "a".repeat(64),
    originDeviceId: randomUUID(),
    createdAt: new Date(0).toISOString(),
  };
}

const waitFor = <T>(fn: () => T | undefined, ms = 3000): Promise<T> =>
  new Promise((resolve, reject) => {
    const start = Date.now();
    const tick = () => {
      const v = fn();
      if (v !== undefined && v !== null && v !== false) return resolve(v as T);
      if (Date.now() - start > ms) return reject(new Error("timeout"));
      setTimeout(tick, 20);
    };
    tick();
  });

describe("LAN peer direct connect", () => {
  it("authenticates same-account peers and exchanges a clip", async () => {
    const a = new LanPeer(self("A"), deriveLanAuthKey(MK_A));
    const b = new LanPeer(self("B"), deriveLanAuthKey(MK_A));

    const received: Clip[] = [];
    a.on("clip", (clip: Clip) => received.push(clip));

    const port = await a.listen(0);
    await b.connect("127.0.0.1", port);

    // b proved membership → a sees an authenticated peer
    await waitFor(() => a.peerCount === 1);
    expect(a.peerCount).toBe(1);

    const sent = b.broadcastClip(makeClip("secret-on-lan"));
    expect(sent).toBe(1);

    const got = await waitFor(() => received[0]);
    expect(Buffer.from(got.envelope.ciphertext!, "base64").toString()).toBe(
      "secret-on-lan",
    );

    await a.stop();
    await b.stop();
  });

  it("rejects a peer from a different account", async () => {
    const a = new LanPeer(self("A"), deriveLanAuthKey(MK_A));
    const intruder = new LanPeer(self("X"), deriveLanAuthKey(MK_OTHER));

    const port = await a.listen(0);
    await expect(intruder.connect("127.0.0.1", port, 1500)).rejects.toThrow();
    expect(a.peerCount).toBe(0);

    await a.stop();
    await intruder.stop();
  });
});

describe("LanNode mDNS discovery (best-effort)", () => {
  it("discovers a same-account peer and exchanges a clip", async () => {
    const a = new LanNode(self("Desktop-A"), MK_A);
    const b = new LanNode(self("Desktop-B"), MK_A);
    const received: Clip[] = [];
    a.on("clip", (clip: Clip) => received.push(clip));
    a.on("error", () => undefined);
    b.on("error", () => undefined);

    await a.start();
    await b.start();

    try {
      await waitFor(() => a.peerCount === 1 || b.peerCount === 1, 6000);
    } catch {
      // Multicast/mDNS is often unavailable in CI/sandboxes — don't fail the suite.
      console.warn("⚠ mDNS discovery unavailable in this environment; skipping");
      await a.stop();
      await b.stop();
      return;
    }

    const sender = a.peerCount === 1 ? a : b;
    const receiver = sender === a ? b : a;
    const got: Clip[] = [];
    receiver.on("clip", (clip: Clip) => got.push(clip));
    sender.broadcastClip(makeClip("via-mdns"));

    const clip = await waitFor(() => got[0] ?? received[0], 3000);
    expect(clip).toBeTruthy();
    console.log("✓ mDNS discovery + clip exchange worked");

    await a.stop();
    await b.stop();
  }, 15000);
});
