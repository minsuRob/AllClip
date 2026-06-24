import { EventEmitter } from "node:events";
import net from "node:net";
import type { Clip, DevicePlatform } from "@allclip/core";
import {
  decodeFrame,
  encodeFrame,
  LAN_PROTOCOL_VERSION,
  type LanFrame,
} from "@allclip/sync-protocol";
import { computeMac, makeNonce, verifyMac } from "./auth";

export interface SelfInfo {
  deviceId: string;
  displayName: string;
  platform: DevicePlatform;
}

export interface PeerInfo {
  deviceId: string;
  displayName: string;
  platform: DevicePlatform;
}

/** One authenticated (or in-handshake) TCP connection to another device. */
class PeerConnection extends EventEmitter {
  private buffer = "";
  private readonly myNonce = makeNonce();
  private closed = false;
  authenticated = false;
  peer?: PeerInfo;

  constructor(
    private readonly socket: net.Socket,
    private readonly self: SelfInfo,
    private readonly authKey: Buffer,
  ) {
    super();
    socket.setEncoding("utf8");
    socket.on("data", (chunk: string) => this.onData(chunk));
    socket.on("close", () => this.teardown());
    // Swallow low-level socket errors (ECONNRESET on peer teardown is expected).
    socket.on("error", () => this.teardown());

    // Both ends greet immediately with a fresh challenge nonce.
    this.send({
      type: "hello",
      protocolVersion: LAN_PROTOCOL_VERSION,
      deviceId: self.deviceId,
      displayName: self.displayName,
      platform: self.platform,
      nonce: this.myNonce,
    });
  }

  private send(frame: LanFrame): void {
    this.socket.write(encodeFrame(frame));
  }

  private onData(chunk: string): void {
    if (this.closed) return;
    this.buffer += chunk;
    let idx: number;
    while (!this.closed && (idx = this.buffer.indexOf("\n")) >= 0) {
      const line = this.buffer.slice(0, idx).trim();
      this.buffer = this.buffer.slice(idx + 1);
      if (!line) continue;
      try {
        this.handle(decodeFrame(line));
      } catch (err) {
        this.send({ type: "error", message: "bad frame" });
        this.fail(err as Error);
        return;
      }
    }
  }

  /** Emit an error once and tear the connection down. */
  private fail(err: Error): void {
    if (this.closed) return;
    this.emit("error", err);
    this.teardown();
  }

  private teardown(): void {
    if (this.closed) return;
    this.closed = true;
    this.socket.destroy();
    this.emit("close");
  }

  private handle(frame: LanFrame): void {
    switch (frame.type) {
      case "hello": {
        if (frame.protocolVersion !== LAN_PROTOCOL_VERSION) {
          this.send({ type: "error", message: "version mismatch" });
          this.fail(new Error("version mismatch"));
          return;
        }
        this.peer = {
          deviceId: frame.deviceId,
          displayName: frame.displayName,
          platform: frame.platform,
        };
        // Prove we share the account auth key by HMAC-ing the peer's nonce.
        this.send({ type: "auth", mac: computeMac(this.authKey, frame.nonce) });
        break;
      }
      case "auth": {
        if (verifyMac(this.authKey, this.myNonce, frame.mac)) {
          this.authenticated = true;
          this.emit("authenticated");
        } else {
          this.send({ type: "error", message: "auth failed" });
          this.fail(new Error("peer auth failed"));
        }
        break;
      }
      case "clip": {
        if (this.authenticated) this.emit("clip", frame.clip);
        break;
      }
      case "ack": {
        this.emit("ack", frame.clipId);
        break;
      }
      case "error": {
        this.fail(new Error(`peer: ${frame.message}`));
        break;
      }
    }
  }

  sendClip(clip: Clip): void {
    if (this.authenticated) this.send({ type: "clip", clip });
  }

  ack(clipId: string): void {
    if (this.authenticated) this.send({ type: "ack", clipId });
  }

  close(): void {
    this.teardown();
  }
}

/**
 * A LAN peer: listens for inbound connections, dials discovered peers, performs
 * mutual account-membership auth, and exchanges E2E-encrypted clips directly —
 * no server involved. Since peers share the Master Key, each decrypts locally.
 *
 * Events: "peer" (PeerInfo), "clip" (Clip, fromDeviceId), "peerLeft" (deviceId),
 * "error" (Error).
 */
export class LanPeer extends EventEmitter {
  private server?: net.Server;
  private readonly conns = new Set<PeerConnection>();
  port = 0;

  constructor(
    private readonly self: SelfInfo,
    private readonly authKey: Buffer,
  ) {
    super();
  }

  /** Start the TCP server. Returns the bound port (use 0 for an ephemeral one). */
  listen(port = 0): Promise<number> {
    return new Promise((resolve, reject) => {
      const server = net.createServer((socket) => this.addConnection(socket));
      server.on("error", reject);
      server.listen(port, () => {
        const addr = server.address();
        this.port = typeof addr === "object" && addr ? addr.port : port;
        this.server = server;
        resolve(this.port);
      });
    });
  }

  /** Dial a peer; resolves once mutual auth succeeds, rejects otherwise. */
  connect(host: string, port: number, timeoutMs = 5000): Promise<PeerInfo> {
    return new Promise((resolve, reject) => {
      const socket = net.connect({ host, port });
      let settled = false;
      const finish = (fn: (v: never) => void, arg: unknown) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        fn(arg as never);
      };
      const timer = setTimeout(() => {
        socket.destroy();
        finish(reject, new Error("connect timeout"));
      }, timeoutMs);

      socket.once("error", (err) => finish(reject, err));
      socket.once("connect", () => {
        const conn = this.addConnection(socket);
        conn.once("authenticated", () => finish(resolve, conn.peer));
        conn.once("error", (err) => finish(reject, err));
        conn.once("close", () =>
          finish(reject, new Error("closed before auth")),
        );
      });
    });
  }

  /** Re-emit only when a consumer is listening, so errors never crash the node. */
  private safeEmit(event: string, ...args: unknown[]): void {
    if (this.listenerCount(event) > 0) this.emit(event, ...args);
  }

  private addConnection(socket: net.Socket): PeerConnection {
    const conn = new PeerConnection(socket, this.self, this.authKey);
    this.conns.add(conn);
    conn.on("authenticated", () => this.safeEmit("peer", conn.peer));
    conn.on("clip", (clip: Clip) => {
      this.safeEmit("clip", clip, conn.peer?.deviceId);
      if (clip.id) conn.ack(clip.id);
    });
    conn.on("error", (err: Error) => this.safeEmit("error", err));
    conn.on("close", () => {
      this.conns.delete(conn);
      if (conn.peer) this.safeEmit("peerLeft", conn.peer.deviceId);
    });
    return conn;
  }

  /** Send a clip to every authenticated peer. */
  broadcastClip(clip: Clip): number {
    let sent = 0;
    for (const conn of this.conns) {
      if (conn.authenticated) {
        conn.sendClip(clip);
        sent++;
      }
    }
    return sent;
  }

  get peerCount(): number {
    return [...this.conns].filter((c) => c.authenticated).length;
  }

  async stop(): Promise<void> {
    for (const conn of this.conns) conn.close();
    this.conns.clear();
    if (this.server) {
      await new Promise<void>((resolve) => this.server!.close(() => resolve()));
      this.server = undefined;
    }
  }
}
