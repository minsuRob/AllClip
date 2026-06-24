import { contextBridge, ipcRenderer } from "electron";
import type { Clip } from "@allclip/core";
import {
  IpcChannels,
  type AllClipBridge,
  type DesktopAuth,
  type DesktopState,
  type LocalClipboardChange,
  type UpdateStatus,
} from "../shared/ipc";

function subscribe<T>(channel: string, cb: (payload: T) => void): () => void {
  const listener = (_e: unknown, payload: T) => cb(payload);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

const bridge: AllClipBridge = {
  broadcastClip: (clip: Clip) =>
    ipcRenderer.invoke(IpcChannels.CLIP_BROADCAST, clip),
  writeClipboard: (change: LocalClipboardChange) =>
    ipcRenderer.invoke(IpcChannels.WRITE_CLIPBOARD, change),
  getState: () =>
    ipcRenderer.invoke(IpcChannels.GET_STATE) as Promise<DesktopState>,
  setAuth: (auth: DesktopAuth) =>
    ipcRenderer.invoke(IpcChannels.SET_AUTH, auth),
  clearAuth: () => ipcRenderer.invoke(IpcChannels.CLEAR_AUTH),
  checkForUpdates: () => ipcRenderer.invoke(IpcChannels.CHECK_UPDATE),
  quitAndInstall: () => ipcRenderer.invoke(IpcChannels.QUIT_AND_INSTALL),
  onClipboardChanged: (cb) =>
    subscribe<LocalClipboardChange>(IpcChannels.CLIPBOARD_CHANGED, cb),
  onPeerClip: (cb) => subscribe<Clip>(IpcChannels.PEER_CLIP, cb),
  onPeersChanged: (cb) => subscribe<number>(IpcChannels.PEERS_CHANGED, cb),
  onUpdateStatus: (cb) =>
    subscribe<UpdateStatus>(IpcChannels.UPDATE_STATUS, cb),
};

contextBridge.exposeInMainWorld("allclip", bridge);
