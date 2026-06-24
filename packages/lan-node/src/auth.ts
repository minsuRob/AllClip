import { createHmac, hkdfSync, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Derive a LAN auth key from the account Master Key. All of a user's devices
 * share the MK, so they derive the same auth key — letting them prove account
 * membership to each other via HMAC, without ever sending the MK on the wire.
 */
export function deriveLanAuthKey(masterKey: Uint8Array): Buffer {
  const salt = Buffer.from("allclip-lan-v1");
  const info = Buffer.from("lan-auth");
  return Buffer.from(hkdfSync("sha256", masterKey, salt, info, 32));
}

/** A random challenge nonce (base64). */
export function makeNonce(): string {
  return randomBytes(24).toString("base64");
}

/** HMAC tag (base64) proving knowledge of the auth key for a given nonce. */
export function computeMac(authKey: Buffer, nonceB64: string): string {
  return createHmac("sha256", authKey)
    .update(Buffer.from(nonceB64, "base64"))
    .digest("base64");
}

/** Constant-time verification of a peer's MAC against our nonce. */
export function verifyMac(
  authKey: Buffer,
  nonceB64: string,
  macB64: string,
): boolean {
  const expected = Buffer.from(computeMac(authKey, nonceB64), "base64");
  let actual: Buffer;
  try {
    actual = Buffer.from(macB64, "base64");
  } catch {
    return false;
  }
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
