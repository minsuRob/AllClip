import { fromB64, getSodium, toB64 } from "./sodium";

/** Standard base64 encode of raw bytes (e.g. the Master Key for secure storage). */
export async function encodeBase64(bytes: Uint8Array): Promise<string> {
  const sodium = await getSodium();
  return toB64(sodium, bytes);
}

export async function decodeBase64(b64: string): Promise<Uint8Array> {
  const sodium = await getSodium();
  return fromB64(sodium, b64);
}
