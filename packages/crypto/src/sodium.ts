import _sodium from "libsodium-wrappers-sumo";

export type Sodium = typeof _sodium;

let ready: Promise<Sodium> | null = null;

/**
 * Resolve the libsodium instance, initializing the WASM runtime once.
 * On React Native, `libsodium-wrappers-sumo` is aliased (package "react-native"
 * field of consumers) to `react-native-libsodium`, which exposes the same API.
 */
export async function getSodium(): Promise<Sodium> {
  if (!ready) {
    ready = _sodium.ready.then(() => _sodium);
  }
  return ready;
}

/** Standard (padded) base64 — matches the @allclip/core wire contracts. */
export function toB64(sodium: Sodium, bytes: Uint8Array): string {
  return sodium.to_base64(bytes, sodium.base64_variants.ORIGINAL);
}

export function fromB64(sodium: Sodium, b64: string): Uint8Array {
  return sodium.from_base64(b64, sodium.base64_variants.ORIGINAL);
}
