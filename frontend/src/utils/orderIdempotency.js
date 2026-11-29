const STORAGE_KEY = "arisha_pending_checkout_v1";

let memoryAttempt = null;

async function fingerprint(payload) {
  const bytes = new TextEncoder().encode(
    JSON.stringify(payload)
  );

  const hash = await crypto.subtle.digest(
    "SHA-256", bytes
  );

  return Array.from(new Uint8Array(hash))
    .map(byte => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function getCheckoutAttempt(payload) {

  const hash = await fingerprint(payload);

  let previous = memoryAttempt;

  try {
    const saved = sessionStorage.getItem(STORAGE_KEY);

    if (saved) {
      previous = JSON.parse(saved);
    }
  } catch {}

  if (
    previous?.hash === hash &&
    /^[a-zA-Z0-9_-]{32,100}$/.test(previous?.key || "")
  ) {
    memoryAttempt = previous;
    return previous.key;
  }

  const attempt = {
    key: crypto.randomUUID(),
    hash,
  };

  memoryAttempt = attempt;

  try {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(attempt)
    );
  } catch {}

  return attempt.key;
}

export function clearCheckoutAttempt(key) {
  if (memoryAttempt?.key === key) {
    memoryAttempt = null;
  }

  try {
    const stored = JSON.parse(
      sessionStorage.getItem(STORAGE_KEY) || "null"
    );

    if (stored?.key === key) {
      sessionStorage.removeItem(STORAGE_KEY);
    }
  } catch {}
}
