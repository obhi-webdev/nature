import {
  randomBytes,
  createCipheriv,
  createDecipheriv
} from "node:crypto";

function getKey() {
  const raw = process.env.TRACKING_ENCRYPTION_KEY || "";

  if (!/^[a-f0-9]{64}$/i.test(raw)) {
    throw new Error("Tracking encryption key missing");
  }

  return Buffer.from(raw, "hex");
}

export function encryptToken(token) {
  const iv = randomBytes(12);

  const cipher = createCipheriv(
    "aes-256-gcm", getKey(), iv
  );

  const encrypted = Buffer.concat([
    cipher.update(token, "utf8"),
    cipher.final()
  ]);

  return [
    iv.toString("hex"),
    cipher.getAuthTag().toString("hex"),
    encrypted.toString("hex")
  ].join(":");
}

export function decryptToken(value) {
  const [iv, tag, encrypted] = value.split(":");

  const decipher = createDecipheriv(
    "aes-256-gcm",
    getKey(),
    Buffer.from(iv, "hex")
  );

  decipher.setAuthTag(Buffer.from(tag, "hex"));

  return Buffer.concat([
    decipher.update(Buffer.from(encrypted, "hex")),
    decipher.final()
  ]).toString("utf8");
}
