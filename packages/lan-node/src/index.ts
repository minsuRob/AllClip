import { EventEmitter } from "node:events";
import type { Clip } from "@allclip/core";
import { deriveLanAuthKey } from "./auth";
import { LanDiscovery, type DiscoveredPeer } from "./discovery";
import { LanPeer, type PeerInfo, type SelfInfo } from "./peer";

export { deriveLanAuthKey, computeMac, verifyMac, makeNonce } from "./auth";
export { LanPeer, type PeerInfo, type SelfInfo } from "./peer";
export { LanDiscovery, type DiscoveredPeer, LAN_MDNS_TYPE } from "./discovery";

/**
 * High-level LAN node: combines the TCP peer transport with mDNS discovery and
 * auto-connects to discovered devices that belong to the same account.
 *
 * Events: "peer" (PeerInfo), "clip" (Clip, fromDeviceId), "peerLeft" (deviceId),
 * "error" (Error).
 */
export class LanNode extends EventEmitter {
  private readonly peer: LanPeer;
  private readonly discovery: LanDiscovery;
  private readonly connecting = new Set<string>();
  private started = false;

  constructor(
    private readonly self: SelfInfo,
    masterKey: Uint8Array,
  ) {
    super();
    const authKey = deriveLanAuthKey(masterKey);
    this.peer = new LanPeer(self, authKey);
    this.discovery = new LanDiscovery(self.deviceId);

    this.peer.on("peer", (p: PeerInfo) => this.emit("peer", p));
    this.peer.on("clip", (clip: Clip, from?: string) =>
      this.emit("clip", clip, from),
    );
    this.peer.on("peerLeft", (id: string) => this.emit("peerLeft", id));
    this.peer.on("error", (err: Error) => this.emit("error", err));
  }

  async start(): Promise<number> {
    if (this.started) return this.peer.port;
    const port = await this.peer.listen(0);
    this.discovery.advertise(this.self.displayName, port);
    this.discovery.on("up", (d: DiscoveredPeer) => void this.dial(d));
    this.discovery.browse();
    this.started = true;
    return port;
  }

  private async dial(d: DiscoveredPeer): Promise<void> {
    // Deterministic tie-break so only one side dials: lower deviceId connects.
    if (this.self.deviceId >= d.deviceId) return;
    if (this.connecting.has(d.deviceId)) return;
    this.connecting.add(d.deviceId);
    try {
      await this.peer.connect(d.host, d.port);
    } catch (err) {
      this.emit("error", err as Error);
    } finally {
      this.connecting.delete(d.deviceId);
    }
  }

  /** Broadcast an E2E-encrypted clip to all authenticated LAN peers. */
  broadcastClip(clip: Clip): number {
    return this.peer.broadcastClip(clip);
  }

  get peerCount(): number {
    return this.peer.peerCount;
  }

  async stop(): Promise<void> {
    await this.discovery.stop();
    await this.peer.stop();
    this.started = false;
  }
}
