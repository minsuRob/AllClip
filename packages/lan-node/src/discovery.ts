import { EventEmitter } from "node:events";
import { Bonjour, type Browser, type Service } from "bonjour-service";

/** mDNS service type (advertised as _allclip._tcp on the LAN). */
export const LAN_MDNS_TYPE = "allclip";

export interface DiscoveredPeer {
  deviceId: string;
  host: string;
  port: number;
  name: string;
}

/**
 * Advertises this device and browses for other AllClip devices on the LAN via
 * mDNS/Bonjour. Emits "up" (DiscoveredPeer) and "down" (deviceId).
 */
export class LanDiscovery extends EventEmitter {
  private readonly bonjour = new Bonjour();
  private published?: ReturnType<Bonjour["publish"]>;
  private browser?: Browser;

  constructor(private readonly selfDeviceId: string) {
    super();
  }

  advertise(name: string, port: number): void {
    this.published = this.bonjour.publish({
      name,
      type: LAN_MDNS_TYPE,
      port,
      txt: { deviceId: this.selfDeviceId },
    });
  }

  browse(): void {
    this.browser = this.bonjour.find({ type: LAN_MDNS_TYPE }, (service) =>
      this.onUp(service),
    );
    this.browser.on("down", (service: Service) => {
      const deviceId = service.txt?.deviceId;
      if (deviceId) this.emit("down", deviceId);
    });
  }

  private onUp(service: Service): void {
    const deviceId = service.txt?.deviceId;
    if (!deviceId || deviceId === this.selfDeviceId) return; // ignore self
    const host =
      service.referer?.address ??
      service.addresses?.find((a) => a.includes(".")) ??
      service.host;
    this.emit("up", {
      deviceId,
      host,
      port: service.port,
      name: service.name,
    } satisfies DiscoveredPeer);
  }

  async stop(): Promise<void> {
    this.browser?.stop();
    await new Promise<void>((resolve) => {
      if (this.published) this.published.stop?.(() => resolve());
      else resolve();
    });
    this.bonjour.destroy();
  }
}
