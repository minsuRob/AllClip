import { EventEmitter } from "node:events";
import pkg from "electron-updater";
import type { UpdateStatus } from "../shared/ipc";

const { autoUpdater } = pkg;

/**
 * Wraps electron-updater. Publishing target is configured in electron-builder.yml
 * (GitHub Releases by default). Emits "status" (UpdateStatus) for the UI/tray.
 *
 * macOS auto-update requires a signed + notarized build; Windows uses the NSIS
 * differential updater. Both read the same update feed.
 */
export class AppUpdater extends EventEmitter {
  private status: UpdateStatus = "idle";

  constructor() {
    super();
    autoUpdater.autoDownload = true;
    autoUpdater.autoInstallOnAppQuit = true;

    autoUpdater.on("checking-for-update", () => this.set("checking"));
    autoUpdater.on("update-available", () => this.set("available"));
    autoUpdater.on("update-not-available", () => this.set("not-available"));
    autoUpdater.on("download-progress", () => this.set("downloading"));
    autoUpdater.on("update-downloaded", () => this.set("downloaded"));
    autoUpdater.on("error", () => this.set("error"));
  }

  get currentStatus(): UpdateStatus {
    return this.status;
  }

  private set(status: UpdateStatus): void {
    this.status = status;
    this.emit("status", status);
  }

  async checkForUpdates(): Promise<void> {
    try {
      await autoUpdater.checkForUpdates();
    } catch {
      this.set("error");
    }
  }

  /** Quit and install a downloaded update. */
  quitAndInstall(): void {
    if (this.status === "downloaded") autoUpdater.quitAndInstall();
  }
}
