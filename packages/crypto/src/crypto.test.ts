import { describe, expect, it } from "vitest";
import { CipherEnvelopeSchema, KeyEnvelopeSchema } from "@allclip/core";
import {
  createKeyEnvelope,
  decryptContent,
  decryptText,
  encryptContent,
  encryptText,
  contentHash,
  rewrapWithNewPassword,
  unlockWithPassword,
  unlockWithRecoveryCode,
} from "./index";

const PASSWORD = "Sup3rSecret!pass";

describe("key envelope", () => {
  it("produces a wire-valid envelope and a recovery code", async () => {
    const acc = await createKeyEnvelope(PASSWORD);
    expect(KeyEnvelopeSchema.safeParse(acc.envelope).success).toBe(true);
    expect(acc.recoveryCode).toMatch(/^[A-Z0-9]{5}(-[A-Z0-9]{5}){4}$/);
    expect(acc.masterKey).toHaveLength(32);
  });

  it("recovers the same Master Key via password and recovery code", async () => {
    const acc = await createKeyEnvelope(PASSWORD);

    const viaPw = await unlockWithPassword(acc.envelope, PASSWORD);
    expect(Buffer.from(viaPw)).toEqual(Buffer.from(acc.masterKey));

    // recovery code accepted in spaced/lowercase form too
    const messyCode = acc.recoveryCode.toLowerCase().replace(/-/g, " ");
    const viaRc = await unlockWithRecoveryCode(acc.envelope, messyCode);
    expect(Buffer.from(viaRc)).toEqual(Buffer.from(acc.masterKey));
  });

  it("rejects the wrong password", async () => {
    const acc = await createKeyEnvelope(PASSWORD);
    await expect(unlockWithPassword(acc.envelope, "wrong-password")).rejects.toThrow();
  });
});

describe("password change keeps clips decryptable (MK unchanged)", () => {
  it("re-wraps without re-encrypting content", async () => {
    const acc = await createKeyEnvelope(PASSWORD);
    const envelope = await encryptText("hello clipboard", acc.masterKey);

    const newEnv = await rewrapWithNewPassword(
      acc.masterKey,
      "BrandNewPass!99",
      acc.envelope,
    );
    expect(KeyEnvelopeSchema.safeParse(newEnv).success).toBe(true);

    // Old password no longer unlocks the new envelope.
    await expect(unlockWithPassword(newEnv, PASSWORD)).rejects.toThrow();

    // New password recovers the SAME master key...
    const mk2 = await unlockWithPassword(newEnv, "BrandNewPass!99");
    expect(Buffer.from(mk2)).toEqual(Buffer.from(acc.masterKey));

    // ...so the clip encrypted before the change still decrypts.
    expect(await decryptText(envelope, mk2)).toBe("hello clipboard");

    // Recovery code still works (preserved through the re-wrap).
    const mk3 = await unlockWithRecoveryCode(newEnv, acc.recoveryCode);
    expect(Buffer.from(mk3)).toEqual(Buffer.from(acc.masterKey));
  });
});

describe("clip encryption", () => {
  it("round-trips inline text and yields a wire-valid envelope", async () => {
    const acc = await createKeyEnvelope(PASSWORD);
    const envelope = await encryptText("https://example.com/secret", acc.masterKey);
    expect(CipherEnvelopeSchema.safeParse(envelope).success).toBe(true);
    expect(envelope.ciphertext).toBeDefined();
    expect(await decryptText(envelope, acc.masterKey)).toBe(
      "https://example.com/secret",
    );
  });

  it("round-trips a blob (out-of-band ciphertext)", async () => {
    const acc = await createKeyEnvelope(PASSWORD);
    const data = new Uint8Array(4096).map((_, i) => i % 256);

    const { envelope, blobCiphertext } = await encryptContent(data, acc.masterKey, {
      asBlob: true,
    });
    expect(envelope.ciphertext).toBeUndefined();
    expect(blobCiphertext).toBeInstanceOf(Uint8Array);

    envelope.blobRef = "clips/u1/abc"; // caller sets after upload
    expect(CipherEnvelopeSchema.safeParse(envelope).success).toBe(true);

    const decrypted = await decryptContent(envelope, acc.masterKey, blobCiphertext);
    expect(Buffer.from(decrypted)).toEqual(Buffer.from(data));
  });

  it("fails to decrypt with a different master key", async () => {
    const a = await createKeyEnvelope(PASSWORD);
    const b = await createKeyEnvelope(PASSWORD);
    const envelope = await encryptText("secret", a.masterKey);
    await expect(decryptText(envelope, b.masterKey)).rejects.toThrow();
  });

  it("contentHash is deterministic", async () => {
    const data = new TextEncoder().encode("same content");
    expect(await contentHash(data)).toBe(await contentHash(data));
    expect(await contentHash(data)).toHaveLength(64);
  });
});
