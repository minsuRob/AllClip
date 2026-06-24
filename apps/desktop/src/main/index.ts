import { join } from "node:path";
import {
  app,
  BrowserWindow,
  clipboard,
  ipcMain,
  Menu,
  nativeImage,
  Tray,
} from "electron";
import type { Clip } from "@allclip/core";
import { LanNode } from "@allclip/lan-node";
import {
  IpcChannels,
  type DesktopAuth,
  type LocalClipboardChange,
  type UpdateStatus,
} from "../shared/ipc";
import { ClipboardWatcher, type ClipboardReader } from "./clipboard-watcher";
import { AppUpdater } from "./updater";

const RENDERER_DEV_URL =
  process.env.ALLCLIP_RENDERER_URL ?? "http://localhost:8081";

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let lan: LanNode | null = null;
let updateStatus: UpdateStatus = "idle";

const reader: ClipboardReader = {
  readText: () => clipboard.readText(),
  readImageDataUrl: () => {
    const img = clipboard.readImage();
    return img.isEmpty() ? null : img.toDataURL();
  },
};
const watcher = new ClipboardWatcher(reader);
const updater = new AppUpdater();

function send(channel: string, payload?: unknown): void {
  mainWindow?.webContents.send(channel, payload);
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 420,
    height: 640,
    show: false,
    webPreferences: {
      preload: join(__dirname, "../preload/index.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (app.isPackaged) {
    void mainWindow.loadFile(join(__dirname, "../renderer/index.html"));
  } else {
    void mainWindow.loadURL(RENDERER_DEV_URL);
  }
  mainWindow.on("ready-to-show", () => mainWindow?.show());
  mainWindow.on("closed", () => (mainWindow = null));
}

function createTray(): void {
  const icon = nativeImage.createEmpty();
  tray = new Tray(icon);
  tray.setToolTip("AllClip");
  const refresh = () =>
    tray?.setContextMenu(
      Menu.buildFromTemplate([
        { label: `Peers: ${lan?.peerCount ?? 0}`, enabled: false },
        { label: `Update: ${updateStatus}`, enabled: false },
        { type: "separator" },
        { label: "Show", click: () => mainWindow?.show() },
        {
          label: "Check for updates",
          click: () => void updater.checkForUpdates(),
        },
        { label: "Quit", click: () => app.quit() },
      ]),
    );
  refresh();
  updater.on("status", refresh);
}

/** (Re)build the LAN node when the renderer provides auth + master key. */
async function setAuth(auth: DesktopAuth): Promise<void> {
  await lan?.stop();
  const masterKey = Uint8Array.from(Buffer.from(auth.masterKeyB64, "base64"));
  lan = new LanNode(
    {
      deviceId: auth.deviceId,
      displayName: auth.displayName,
      platform: process.platform === "win32" ? "windows" : "macos",
    },
    masterKey,
  );
  lan.on("clip", (clip: Clip) => send(IpcChannels.PEER_CLIP, clip));
  lan.on("peer", () => send(IpcChannels.PEERS_CHANGED, lan?.peerCount ?? 0));
  lan.on("peerLeft", () => send(IpcChannels.PEERS_CHANGED, lan?.peerCount ?? 0));
  lan.on("error", () => undefined);
  await lan.start();
}

function registerIpc(): void {
  ipcMain.handle(IpcChannels.SET_AUTH, (_e, auth: DesktopAuth) => setAuth(auth));
  ipcMain.handle(IpcChannels.CLEAR_AUTH, async () => {
    await lan?.stop();
    lan = null;
  });
  ipcMain.handle(IpcChannels.CLIP_BROADCAST, (_e, clip: Clip) => {
    lan?.broadcastClip(clip);
  });
  ipcMain.handle(
    IpcChannels.WRITE_CLIPBOARD,
    (_e, change: LocalClipboardChange) => {
      if (change.type === "text" && change.text) {
        watcher.suppressNext(change.text);
        clipboard.writeText(change.text);
      } else if (change.type === "image" && change.dataUrl) {
        watcher.suppressNext(change.dataUrl);
        clipboard.writeImage(nativeImage.createFromDataURL(change.dataUrl));
      }
    },
  );
  ipcMain.handle(IpcChannels.GET_STATE, () => ({
    peerCount: lan?.peerCount ?? 0,
    updateStatus,
    version: app.getVersion(),
  }));
  ipcMain.handle(IpcChannels.CHECK_UPDATE, () => updater.checkForUpdates());
  ipcMain.handle(IpcChannels.QUIT_AND_INSTALL, () => updater.quitAndInstall());
}

function bootstrap(): void {
  if (!app.requestSingleInstanceLock()) {
    app.quit();
    return;
  }

  app.whenReady().then(() => {
    registerIpc();
    createWindow();
    createTray();

    watcher.on("change", (c: LocalClipboardChange) =>
      send(IpcChannels.CLIPBOARD_CHANGED, c),
    );
    watcher.start();

    updater.on("status", (s: UpdateStatus) => {
      updateStatus = s;
      send(IpcChannels.UPDATE_STATUS, s);
    });
    if (app.isPackaged) void updater.checkForUpdates();

    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on("window-all-closed", () => {
    // Stay resident in the tray (background clipboard capture) except on quit.
  });

  app.on("before-quit", () => {
    watcher.stop();
    void lan?.stop();
  });
}

bootstrap();
